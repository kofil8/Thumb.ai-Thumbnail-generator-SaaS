import os
import logging
import asyncio
import json

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from sqlmodel import Session, select

from .database import engine, get_session
from .models import Job, Thumbnail

from .services.generator import process_job, STYLE_ORDER
from .services.imagekit_service import upload_file, get_variants

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api")

# Request and Response schemas

class CreateJobRequest(BaseModel):
    prompt: str
    num_thumbnails: int
    headshot_url: str

class CreateJobResponse(BaseModel):
    job_id: str

class ThumbnailResponse(BaseModel):
    id: str
    style_name: str
    status: str
    url: str | None = None
    error_message: str | None = None
    variants: dict | None = None

class JobResponse(BaseModel):
    id: str
    prompt: str
    num_thumbnails: int
    headshot_url: str
    status: str
    Thumbnails: list[ThumbnailResponse]


@router.post("/upload-headshot")
async def upload_headshot(file: UploadFile = File(...)):
    contents = await file.read()
    url = upload_file(
        files_bytes=contents,
        file_name=file.filename or "headshot.jpg",
        folder="headshots",
        content_type=file.content_type or "image/png",
    )

    return {
        "url": url,
        "message": "Headshot uploaded successfully"
    }


@router.post("/jobs", response_model=CreateJobResponse)
async def create_job(request: CreateJobRequest, session: Session = Depends(get_session)):
    if request.num_thumbnails < 1 or request.num_thumbnails > len(STYLE_ORDER):
        raise HTTPException(status_code=400, detail="num_thumbnails must be between 1 and 10")

    job = Job(
        prompt=request.prompt,
        num_thumbnails=request.num_thumbnails,
        headshot_url=request.headshot_url,
    )
    session.add(job)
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

    # Fire and forgot style generation
    asyncio.create_task(process_job(job.id))

    return CreateJobResponse(job_id=job.id)

@router.get("/jobs/{job_id}", response_model=JobResponse)
def get_job(job_id: int, session: Session = Depends(get_session)):
    job = session.get(Job, job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    thumbnails = session.exec(select(Thumbnail).where(Thumbnail.job_id == job_id)).all()

    thumbnail_responses = []
    for thumb in thumbnails:
        variants = get_variants(thumb.url) if thumb.url else None
        thumbnail_responses.append(ThumbnailResponse(
            id=thumb.id,
            style_name=thumb.style_name,
            status=thumb.status,
            url=thumb.url,
            error_message=thumb.error_message,
            variants=variants
        )
    )
    
    return JobResponse(
        id=job.id,
        prompt=job.prompt,
        num_thumbnails=job.num_thumbnails,
        headshot_url=job.headshot_url,
        status=job.status,
        Thumbnails=thumbnail_responses
    )

@router.get("/jobs/{job_id}/stream")
async def stream_job(job_id: str):
    async def event_generator():
        from .database import engine
        sent_thumbnails = set()

        while True:
            with Session(engine) as session:
                job = session.get(Job, job_id)
                if not job:
                    yield f"event: error\ndata: {json.dumps({'error': 'Job not found'})}"
                    return
                thumbnails = session.exec(
                    select(Thumbnail).where(Thumbnail.job_id == job_id)
                ).all()

                for t in thumbnails:
                    if t.id in sent_thumbnails:
                        continue
                    if t.status == "uploaded":
                        variants = get_variants(t.url) if t.url else None
                        data = json.dumps({
                            "id": t.id,
                            "style_name": t.style_name,
                            "status": t.status,
                            "url": t.url,
                            "variants": variants
                        })
                        yield f"event: thumbnail success\ndata: {data}\n\n"
                        sent_thumbnails.add(t.id)
                    elif t.status == "failed":
                        data = json.dumps({
                            "id": t.id,
                            "style_name": t.style_name,
                            "status": t.status,
                            "error_message": t.error_message
                        })
                        yield f"event: thumbnail failed\ndata: {data}\n\n"
                        sent_thumbnails.add(t.id)

                all_done = all(t.status in ["uploaded", "failed"] for t in thumbnails)
                if all_done and len(sent_thumbnails) == len(thumbnails):
                    data = json.dumps({
                        "job_id": job_id,
                        "status": job.status,
                        "message": "Job complete"
                        })
                    yield f"event: job complete\ndata: {data}\n\n" 
                    return
            await asyncio.sleep(1.5)


    return StreamingResponse(
            event_generator(),
            media_type="text/event-stream",
            headers={"Cache-Control": "no-cache", "Connection": "keep-alive", "X-Accel-Buffering": "no"}   
        )