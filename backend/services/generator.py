import asyncio
import logging

from sqlmodel import Session, select
from database import engine
from models import Job, Thumbnail, JobStatus, ThumbnailStatus
from services.openai_service import generate_thumbnail
from services.imagekit_service import upload_file

logger = logging.getLogger(__name__)


STYLE_CATALOG = {
    "bold_dramatic": {
        "display_name": "Bold Dramatic",
        "preview_label": "High contrast hook",
        "description": "Striking face crop, heavy contrast, and launch-day visual impact.",
        "prompt": "Create a bold and dramatic thumbnail for YouTube that captures attention with striking visuals and a powerful composition.",
    },
    "minimalistic": {
        "display_name": "Minimalistic",
        "preview_label": "Clean premium read",
        "description": "Simple shapes, restrained color, and strong whitespace for a premium look.",
        "prompt": "Design a minimalistic thumbnail for YouTube that uses clean lines, simple shapes, and a limited color palette to create an elegant and modern look.",
    },
    "vibrant_energetic": {
        "display_name": "Vibrant Energetic",
        "preview_label": "Color punch",
        "description": "Saturated colors, movement, and expressive composition for fast mobile scanning.",
        "prompt": "Craft a vibrant and energetic thumbnail for YouTube that bursts with color and dynamic elements to convey excitement and enthusiasm.",
    },
    "clean_minimal": {
        "display_name": "Clean Minimal",
        "preview_label": "Sharp creator edit",
        "description": "Clear subject focus, minimal clutter, and readable title space.",
        "prompt": "Generate a clean and minimal thumbnail for YouTube that focuses on simplicity and clarity, using ample white space and a straightforward design to effectively communicate the content.",
    },
}

STYLES = {key: value["prompt"] for key, value in STYLE_CATALOG.items()}


STYLE_ORDER = ["bold_dramatic", "minimalistic", "vibrant_energetic", "clean_minimal"]


async def generate_single_thumbnail(thumbnail_id: str, prompt: str, headshot_url: str):
    # DB mark -> generating
    with Session(engine) as session:
        thumb = session.get(Thumbnail, thumbnail_id)
        if not thumb:
            logger.error(f"Thumbnail {thumbnail_id} not found in database.")
            return
        thumb.status = ThumbnailStatus.GENERATING
        style_name = thumb.style_name
        job_id = thumb.job_id
        session.add(thumb)
        session.commit()

    if style_name not in STYLES:
        error_msg = f"Unknown style name: {style_name}"
        logger.error(error_msg)
        with Session(engine) as session:
            thumb = session.get(Thumbnail, thumbnail_id)
            thumb.status = ThumbnailStatus.FAILED
            thumb.error_message = error_msg
            session.add(thumb)
            session.commit()
        return

    style_prompt = STYLES[style_name]

    # AI call
    try: 
        logger.info(f"Generating image for thumbnail {thumbnail_id} with style {style_name}...")
        image_bytes = await generate_thumbnail(prompt, style_prompt, headshot_url)
        
        # upload this imagekit
        logger.info(f"Uploading thumbnail {thumbnail_id} to ImageKit...")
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
            thumb.status = ThumbnailStatus.UPLOADED
            session.add(thumb)
            session.commit()
        logger.info(f"Thumbnail {thumbnail_id} generated and uploaded successfully.")
    except Exception as e:
        logger.error(f"Error occurred while generating thumbnail {thumbnail_id}: {e}")
        with Session(engine) as session:
            thumb = session.get(Thumbnail, thumbnail_id)
            if thumb:
                thumb.status = ThumbnailStatus.FAILED
                thumb.error_message = str(e)[:500]
                session.add(thumb)
                session.commit()


async def process_job(job_id: str):
    logger.info(f"Processing job {job_id}...")
    
    with Session(engine) as session:
        job = session.get(Job, job_id)
        if not job:
            logger.error(f"Job {job_id} not found.")
            return
        
        job.status = JobStatus.PROCESSING
        prompt = job.prompt
        headshot_url = job.headshot_url
        session.add(job)
        session.commit()
        
        # Refresh to get thumbnails
        session.refresh(job)
        thumbnails = job.thumbnails
        thumbnails_ids = [t.id for t in thumbnails]

    if not thumbnails_ids:
        logger.warning(f"No thumbnails found for job {job_id}.")
        with Session(engine) as session:
            job = session.get(Job, job_id)
            job.status = JobStatus.COMPLETED
            session.add(job)
            session.commit()
        return

    tasks = [
        generate_single_thumbnail(tid, prompt, headshot_url)
        for tid in thumbnails_ids
    ]

    await asyncio.gather(*tasks, return_exceptions=True)

    with Session(engine) as session:
        job = session.get(Job, job_id)
        if not job:
            return
            
        # Check all thumbnails status
        thumbnails = session.exec(select(Thumbnail).where(Thumbnail.job_id == job_id)).all()
        all_failed = all(t.status == ThumbnailStatus.FAILED for t in thumbnails)
        some_failed = any(t.status == ThumbnailStatus.FAILED for t in thumbnails)
        
        if all_failed:
            job.status = JobStatus.FAILED
        else:
            job.status = JobStatus.COMPLETED
            
        session.add(job)
        session.commit()
        logger.info(f"Job {job_id} finished with status: {job.status}")
