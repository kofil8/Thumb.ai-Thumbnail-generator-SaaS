import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .database import create_tables
from .routes import router

@asynccontextmanager
async def lifespan(app: FastAPI):
    logging.info("Starting up...")
    create_tables()
    yield
    logging.info("Shutting down...")

app = FastAPI(
    title="Thumbnail Generator API",
    description="API for generating thumbnails from images.",
    version="1.0.0",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

app.include_router(router)
