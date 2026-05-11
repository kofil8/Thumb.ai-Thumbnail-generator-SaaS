import asyncio
import logging

from sqlmodel import Session, select
from ..database import engine
from ..models import Job, Thumbnail
from .openai_service import generate_thumbnail
from .imagekit_service import upload_file

logger = logging.getLogger(__name__)


STYLES = {
    "bold_dramatic": "Create a bold and dramatic thumbnail for YouTube that captures attention with striking visuals and a powerful composition.",
    "minimalistic": "Design a minimalistic thumbnail for YouTube that uses clean lines, simple shapes, and a limited color palette to create an elegant and modern look.",
    "vibrant_energetic": "Craft a vibrant and energetic thumbnail for YouTube that bursts with color and dynamic elements to convey excitement and enthusiasm.",
    "clean_minimal": "Generate a clean and minimal thumbnail for YouTube that focuses on simplicity and clarity, using ample white space and a straightforward design to effectively communicate the content."
}


STYLE_ORDER = ["bold_dramatic", "minimalistic", "vibrant_energetic", "clean_minimal"]


async def generate_single_thumbnail(thumbnail_id: str, prompt: str, headshot_url: str):
    # DB mark -> generating
    with Session(engine) as session:
        thumb = session.get(Thumbnail, thumbnail_id)
        thumb.status = "generating"
        style_name = thumb.style_name
        session.add(thumb)
        session.commit()

    style_prompt = STYLES[style_name]

    # AI call
    try: 
        image_bytes = await generate_thumbnail(prompt, style_prompt, headshot_url)
        with Session(engine) as session:
            thumb = session.get(Thumbnail, thumbnail_id)
            job_id = thumb.job_id
    
    # upload this imagekit
        url = upload_file(
                files_bytes=image_bytes,
                file_name=f"{thumbnail_id}.png",
                folder=f"thumbnails/{job_id}/",
                content_type="image/png"
            )
    # DB call save the url + mark uploaded
        with Session(engine) as session:
            thumb = session.get(Thumbnail, thumbnail_id)
            thumb.url = url
            thumb.status = "uploaded"
            session.add(thumb)
            session.commit()
        logger.info(f"Thumbnail {thumbnail_id} generated and uploaded successfully.")
    except Exception as e:
        logger.error(f"Error occurred while generating thumbnail {thumbnail_id}: {e}")
        with Session(engine) as session:
            thumb = session.get(Thumbnail, thumbnail_id)
            thumb.status = "failed"
            thumb.error_message = str(e)[:500]
            session.add(thumb)
            session.commit()


async def process_job(job_id: str):
    # mark job as processing
    # fetch all thumbnails for this job
    # start one worker for each thumbnail
    # wait for all workers to finish
    # mark job as completed/failed
    with Session(engine) as session:
        job = session.get(Job, job_id)
        job.status = "processing"
        prompt = job.prompt
        headshot_url = job.headshot_url
        session.add(job)
        session.commit()
        thumbnails = session.exec(select(Thumbnail).where(Thumbnail.job_id == job_id)).all()

    thumbnails_ids = [t.id for t in thumbnails]

    tasks = [
        generate_single_thumbnail(tid, prompt, headshot_url)
        for tid in thumbnails_ids
    ]

    await asyncio.gather(*tasks, return_exceptions=True)

    with Session(engine) as session:
        thumbnails = session.exec(select(Thumbnail).where(Thumbnail.job_id == job_id)).all()
        all_failed = all(t.status == "failed" for t in thumbnails)
        job = session.get(Job, job_id)
        job.status = "failed" if all_failed else "completed"
        session.add(job)
        session.commit()
