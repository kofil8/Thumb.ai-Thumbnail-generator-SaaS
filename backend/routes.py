import os
import logging
import asyncio
import json
from datetime import timedelta
from typing import List

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Request, status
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
    ThumbnailResponse, JobResponse, StyleResponse,
    CheckoutSessionRequest, BillingPortalRequest, BillingSessionResponse
)

from services.generator import process_job, STYLE_CATALOG
from services.imagekit_service import upload_file, get_variants
from config import (
    FRONTEND_URL,
    STRIPE_MAX_PRICE_ID,
    STRIPE_PRO_PRICE_ID,
    STRIPE_SECRET_KEY,
    STRIPE_WEBHOOK_SECRET,
)

try:
    import stripe
except ImportError:  # pragma: no cover - handled at runtime
    stripe = None

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api")

PLAN_CONFIG = {
    "pro": {"price_id": STRIPE_PRO_PRICE_ID, "credits": 50, "plan_name": "pro"},
    "max": {"price_id": STRIPE_MAX_PRICE_ID, "credits": 999999, "plan_name": "max"},
}

if stripe and STRIPE_SECRET_KEY:
    stripe.api_key = STRIPE_SECRET_KEY


def build_generation_prompt(request: CreateJobRequest) -> str:
    parts = [
        f"Platform: {request.platform or 'youtube'}",
        f"Video topic: {request.topic.strip()}",
    ]
    optional_fields = [
        ("Thumbnail title text", request.title_text),
        ("Target audience", request.audience),
        ("Expression or emotion", request.emotion),
        ("Color mood", request.color_mood),
    ]
    for label, value in optional_fields:
        if value and value.strip():
            parts.append(f"{label}: {value.strip()}")
    parts.append("Create a YouTube-ready thumbnail that is readable on mobile, visually clear, and centered on the reference person's likeness.")
    return "\n".join(parts)


def style_response(style_key: str) -> dict:
    style = STYLE_CATALOG.get(style_key, {})
    return {
        "style_display_name": style.get("display_name", style_key.replace("_", " ").title()),
        "style_description": style.get("description"),
    }


def thumbnail_response(thumb: Thumbnail) -> ThumbnailResponse:
    variants = get_variants(thumb.url) if thumb.url else None
    return ThumbnailResponse(
        id=thumb.id,
        style_name=thumb.style_name,
        **style_response(thumb.style_name),
        status=thumb.status,
        url=thumb.url,
        error_message=thumb.error_message,
        variants=variants,
    )


def job_response(job: Job) -> JobResponse:
    return JobResponse(
        id=job.id,
        prompt=job.prompt,
        topic=job.topic or job.prompt,
        title_text=job.title_text,
        audience=job.audience,
        emotion=job.emotion,
        color_mood=job.color_mood,
        platform=job.platform,
        selected_styles=job.selected_styles or [thumb.style_name for thumb in job.thumbnails],
        num_thumbnails=job.num_thumbnails,
        headshot_url=job.headshot_url,
        status=job.status,
        created_at=job.created_at,
        thumbnails=[thumbnail_response(thumb) for thumb in job.thumbnails],
    )


def require_stripe():
    if not stripe or not STRIPE_SECRET_KEY:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Stripe is not configured.",
        )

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

    invalid_styles = [style for style in request.selected_styles if style not in STYLE_CATALOG]
    if invalid_styles:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unknown style keys: {', '.join(invalid_styles)}"
        )

    full_prompt = build_generation_prompt(request)
    job = Job(
        user_id=current_user.id,
        prompt=full_prompt,
        topic=request.topic.strip(),
        title_text=request.title_text,
        audience=request.audience,
        emotion=request.emotion,
        color_mood=request.color_mood,
        platform=request.platform or "youtube",
        selected_styles=request.selected_styles,
        num_thumbnails=3,
        headshot_url=request.headshot_url,
    )
    session.add(job)
    
    # Deduct credit
    current_user.credits -= 1
    session.add(current_user)
    
    session.commit()
    session.refresh(job)

    for style in request.selected_styles:
        thumb = Thumbnail(
            job_id=job.id,
            style_name=style
        )
        session.add(thumb)
    session.commit()

    # Fire and forget style generation
    asyncio.create_task(process_job(job.id))

    return CreateJobResponse(job_id=job.id)

@router.get("/styles", response_model=List[StyleResponse])
async def list_styles():
    return [
        StyleResponse(
            key=key,
            display_name=value["display_name"],
            description=value["description"],
            preview_label=value["preview_label"],
        )
        for key, value in STYLE_CATALOG.items()
    ]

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

    return [job_response(job) for job in jobs]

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

    return job_response(job)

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

# Billing Routes

@router.post("/billing/checkout-session", response_model=BillingSessionResponse)
async def create_checkout_session(
    request: CheckoutSessionRequest,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    require_stripe()
    plan = PLAN_CONFIG.get(request.plan)
    if not plan or not plan["price_id"]:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Unknown or unconfigured plan.")

    customer_id = current_user.stripe_customer_id
    if not customer_id:
        customer = stripe.Customer.create(
            email=current_user.email,
            name=current_user.username,
            metadata={"user_id": current_user.id},
        )
        customer_id = customer["id"]
        current_user.stripe_customer_id = customer_id
        session.add(current_user)
        session.commit()

    checkout = stripe.checkout.Session.create(
        mode="subscription",
        customer=customer_id,
        line_items=[{"price": plan["price_id"], "quantity": 1}],
        success_url=request.success_url or f"{FRONTEND_URL}/dashboard?checkout=success",
        cancel_url=request.cancel_url or f"{FRONTEND_URL}/pricing?checkout=cancelled",
        metadata={"user_id": current_user.id, "plan": request.plan},
        subscription_data={"metadata": {"user_id": current_user.id, "plan": request.plan}},
        allow_promotion_codes=True,
    )
    return BillingSessionResponse(url=checkout["url"])


@router.post("/billing/portal-session", response_model=BillingSessionResponse)
async def create_portal_session(
    request: BillingPortalRequest,
    current_user: User = Depends(get_current_user),
):
    require_stripe()
    if not current_user.stripe_customer_id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No billing customer found.")

    portal = stripe.billing_portal.Session.create(
        customer=current_user.stripe_customer_id,
        return_url=request.return_url or f"{FRONTEND_URL}/dashboard",
    )
    return BillingSessionResponse(url=portal["url"])


@router.post("/billing/webhook")
async def stripe_webhook(request: Request, session: Session = Depends(get_session)):
    require_stripe()
    payload = await request.body()
    signature = request.headers.get("stripe-signature")

    try:
        event = stripe.Webhook.construct_event(payload, signature, STRIPE_WEBHOOK_SECRET)
    except Exception as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid Stripe webhook.") from exc

    event_type = event["type"]
    data = event["data"]["object"]

    if event_type in {"checkout.session.completed", "customer.subscription.updated", "customer.subscription.created"}:
        metadata = data.get("metadata") or {}
        user_id = metadata.get("user_id")
        plan_key = metadata.get("plan")
        if not user_id and data.get("customer"):
            user = session.exec(select(User).where(User.stripe_customer_id == data["customer"])).first()
        else:
            user = session.get(User, user_id) if user_id else None

        if user:
            plan = PLAN_CONFIG.get(plan_key or "pro", PLAN_CONFIG["pro"])
            user.subscription_status = data.get("status") or "active"
            user.plan_name = plan["plan_name"]
            user.credit_entitlement = plan["credits"]
            user.credits = max(user.credits, plan["credits"])
            if data.get("customer"):
                user.stripe_customer_id = data["customer"]
            session.add(user)
            session.commit()

    if event_type in {"customer.subscription.deleted", "customer.subscription.paused"}:
        customer_id = data.get("customer")
        user = session.exec(select(User).where(User.stripe_customer_id == customer_id)).first()
        if user:
            user.subscription_status = data.get("status") or "canceled"
            user.plan_name = "free"
            user.credit_entitlement = 2
            session.add(user)
            session.commit()

    if event_type == "invoice.payment_succeeded":
        customer_id = data.get("customer")
        user = session.exec(select(User).where(User.stripe_customer_id == customer_id)).first()
        if user and user.plan_name in PLAN_CONFIG:
            user.subscription_status = "active"
            user.credits = PLAN_CONFIG[user.plan_name]["credits"]
            user.credit_entitlement = PLAN_CONFIG[user.plan_name]["credits"]
            session.add(user)
            session.commit()

    return {"received": True}

# Admin Routes

@router.get("/admin/users", response_model=List[UserResponse])
async def list_users(
    session: Session = Depends(get_session),
    admin_user: User = Depends(RoleChecker([UserRole.ADMIN]))
):
    users = session.exec(select(User)).all()
    return users
