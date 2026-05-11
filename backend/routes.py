import os
import logging
import asyncio
import json
from datetime import timedelta
from typing import List

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, status
from fastapi.responses import StreamingResponse
from fastapi.security import OAuth2PasswordRequestForm
from sqlmodel import Session, select
from sqlalchemy import desc
from database import engine, get_session
from models import Job, Thumbnail, User, UserRole, JobStatus, ThumbnailStatus
from auth import (
    get_password_hash,
    verify_password,
    create_access_token,
    get_current_user,
    RoleChecker,
    ACCESS_TOKEN_EXPIRE_MINUTES
)

from schemas import (
    UserCreate, UserResponse, UserRegistrationResponse, Token, LoginRequest, LoginResponse,
    CreateJobRequest, CreateJobResponse,
    ThumbnailResponse, JobResponse
)

from services.generator import process_job, STYLE_ORDER
from services.imagekit_service import upload_file, get_variants

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api")

# Auth Routes

@router.post("/auth/register", response_model=UserRegistrationResponse, status_code=status.HTTP_201_CREATED)
async def register(user_data: UserCreate, session: Session = Depends(get_session)):
    # Check if user exists
    existing_user = session.exec(
        select(User).where((User.username == user_data.username) | (User.email == user_data.email))
    ).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username or email already registered"
        )

    new_user = User(
        username=user_data.username,
        email=user_data.email,
        hashed_password=get_password_hash(user_data.password),
        first_name=user_data.first_name,
        last_name=user_data.last_name,
        gender=user_data.gender,
        age=user_data.age
    )
    session.add(new_user)
    session.commit()
    session.refresh(new_user)
    return {"message": "User registered successfully", "user": new_user}

@router.post("/auth/login", response_model=LoginResponse)
async def login(
    login_data: LoginRequest,
    session: Session = Depends(get_session)
):
    user = session.exec(
        select(User).where(User.email == login_data.email)
    ).first()
    if not user or not verify_password(login_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )

    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user.id, "role": user.role},
        expires_delta=access_token_expires
    )
    return {
        "message": "Login successful",
        "access_token": access_token,
        "token_type": "bearer"
    }

@router.get("/auth/me", response_model=UserResponse)
async def get_me(current_user: User = Depends(get_current_user)):
    return current_user

# Image Routes

@router.post("/upload-headshot")
async def upload_headshot(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user)
):
    # Basic file validation
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="File must be an image")

    contents = await file.read()
    # Limit size to 5MB
    if len(contents) > 5 * 1024 * 1024:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Image size must be less than 5MB")

    try:
        url = upload_file(
            files_bytes=contents,
            file_name=f"{current_user.id}_{file.filename or 'headshot.jpg'}",
            folder="headshots",
            content_type=file.content_type or "image/png",
        )
    except Exception as e:
        logger.error(f"Failed to upload headshot for user {current_user.id}: {e}")
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Failed to upload image")

    return {
        "url": url,
        "message": "Headshot uploaded successfully"
    }


# Job Routes

@router.post("/jobs", response_model=CreateJobResponse, status_code=status.HTTP_201_CREATED)
async def create_job(
    request: CreateJobRequest,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_user)
):
    if current_user.credits < 1:
        raise HTTPException(
            status_code=status.HTTP_402_PAYMENT_REQUIRED,
            detail="Insufficient credits. Please upgrade your plan."
        )

    if request.num_thumbnails < 1 or request.num_thumbnails > len(STYLE_ORDER):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, 
            detail=f"num_thumbnails must be between 1 and {len(STYLE_ORDER)}"
        )

    job = Job(
        user_id=current_user.id,
        prompt=request.prompt,
        num_thumbnails=request.num_thumbnails,
        headshot_url=request.headshot_url,
    )
    session.add(job)
    
    # Deduct credit
    current_user.credits -= 1
    session.add(current_user)
    
    session.commit()
    session.refresh(job)

    styles = STYLE_ORDER[:request.num_thumbnails]
    for style in styles:
        thumb = Thumbnail(
            job_id=job.id,
            style_name=style
        )
        session.add(thumb)
    session.commit()

    # Fire and forget style generation
    asyncio.create_task(process_job(job.id))

    return CreateJobResponse(job_id=job.id)

@router.get("/jobs", response_model=List[JobResponse])
async def list_jobs(
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_user)
):
    # Admins can see all jobs, users only their own
    if current_user.role == UserRole.ADMIN:
        statement = select(Job).order_by(Job.created_at.desc())
    else:
        statement = select(Job).where(Job.user_id == current_user.id).order_by(Job.created_at.desc())

    jobs = session.exec(statement).all()

    responses = []
    for job in jobs:
        thumbnail_responses = []
        for thumb in job.thumbnails:
            variants = get_variants(thumb.url) if thumb.url else None
            thumbnail_responses.append(ThumbnailResponse(
                id=thumb.id,
                style_name=thumb.style_name,
                status=thumb.status,
                url=thumb.url,
                error_message=thumb.error_message,
                variants=variants
            ))

        responses.append(JobResponse(
            id=job.id,
            prompt=job.prompt,
            num_thumbnails=job.num_thumbnails,
            headshot_url=job.headshot_url,
            status=job.status,
            thumbnails=thumbnail_responses
        ))

    return responses

@router.get("/jobs/{job_id}", response_model=JobResponse)
def get_job(
    job_id: str,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_user)
):
    job = session.get(Job, job_id)
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found")

    # Check ownership unless admin
    if current_user.role != UserRole.ADMIN and job.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to view this job")

    thumbnail_responses = []
    for thumb in job.thumbnails:
        variants = get_variants(thumb.url) if thumb.url else None
        thumbnail_responses.append(ThumbnailResponse(
            id=thumb.id,
            style_name=thumb.style_name,
            status=thumb.status,
            url=thumb.url,
            error_message=thumb.error_message,
            variants=variants
        ))

    return JobResponse(
        id=job.id,
        prompt=job.prompt,
        num_thumbnails=job.num_thumbnails,
        headshot_url=job.headshot_url,
        status=job.status,
        thumbnails=thumbnail_responses
    )

@router.delete("/jobs/{job_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_job(
    job_id: str,
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_user)
):
    job = session.get(Job, job_id)
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found")

    if current_user.role != UserRole.ADMIN and job.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to delete this job")

    # Cascading delete is handled by database if configured, but here we do it manually for safety
    # thumbnails will be deleted if Relationship has cascade="all, delete-orphan"
    # SQLModel/SQLAlchemy Relationship usually needs cascade parameter. 
    # Let's just delete thumbnails first to be safe if not configured.
    for thumb in job.thumbnails:
        session.delete(thumb)
    session.delete(job)
    session.commit()
    return

@router.get("/jobs/{job_id}/stream")
async def stream_job(
    job_id: str,
    current_user: User = Depends(get_current_user)
):
    async def event_generator():
        sent_thumbnails = set()

        while True:
            with Session(engine) as session:
                job = session.get(Job, job_id)
                if not job:
                    yield f"event: error\ndata: {json.dumps({'error': 'Job not found'})}\n\n"
                    return

                # Check ownership
                if current_user.role != UserRole.ADMIN and job.user_id != current_user.id:
                    yield f"event: error\ndata: {json.dumps({'error': 'Not authorized'})}\n\n"
                    return

                thumbnails = job.thumbnails

                for t in thumbnails:
                    if t.id in sent_thumbnails:
                        continue
                    if t.status == ThumbnailStatus.UPLOADED:
                        variants = get_variants(t.url) if t.url else None
                        data = json.dumps({
                            "id": t.id,
                            "style_name": t.style_name,
                            "status": t.status,
                            "url": t.url,
                            "variants": variants
                        })
                        yield f"event: thumbnail_success\ndata: {data}\n\n"
                        sent_thumbnails.add(t.id)
                    elif t.status == ThumbnailStatus.FAILED:
                        data = json.dumps({
                            "id": t.id,
                            "style_name": t.style_name,
                            "status": t.status,
                            "error_message": t.error_message
                        })
                        yield f"event: thumbnail_failed\ndata: {data}\n\n"
                        sent_thumbnails.add(t.id)

                all_done = all(t.status in [ThumbnailStatus.UPLOADED, ThumbnailStatus.FAILED] for t in thumbnails)
                if all_done and len(sent_thumbnails) == len(thumbnails):
                    data = json.dumps({
                        "job_id": job_id,
                        "status": job.status,
                        "message": "Job complete"
                        })
                    yield f"event: job_complete\ndata: {data}\n\n" 
                    return
            await asyncio.sleep(2.0)


    return StreamingResponse(
            event_generator(),
            media_type="text/event-stream",
            headers={"Cache-Control": "no-cache", "Connection": "keep-alive", "X-Accel-Buffering": "no"}   
        )

# Admin Routes

@router.get("/admin/users", response_model=List[UserResponse])
async def list_users(
    session: Session = Depends(get_session),
    admin_user: User = Depends(RoleChecker([UserRole.ADMIN]))
):
    users = session.exec(select(User)).all()
    return users
