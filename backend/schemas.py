from enum import Enum
from typing import Optional, List
from pydantic import BaseModel, EmailStr
from models import UserRole, JobStatus, ThumbnailStatus


class UserCreate(BaseModel):
    username: str
    email: EmailStr
    password: str
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    gender: Optional[str] = None
    age: Optional[int] = None


class UserResponse(BaseModel):
    id: str
    username: str
    email: str
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    gender: Optional[str] = None
    age: Optional[int] = None
    role: UserRole
    credits: int

    class Config:
        from_attributes = True


class UserRegistrationResponse(BaseModel):
    message: str
    user: UserResponse


class Token(BaseModel):
    access_token: str
    token_type: str


class LoginRequest(BaseModel):
    email: str
    password: str


class LoginResponse(Token):
    message: str


class CreateJobRequest(BaseModel):
    prompt: str
    num_thumbnails: int
    headshot_url: str


class CreateJobResponse(BaseModel):
    job_id: str


class ThumbnailResponse(BaseModel):
    id: str
    style_name: str
    status: ThumbnailStatus
    url: Optional[str] = None
    error_message: Optional[str] = None
    variants: Optional[dict] = None

    class Config:
        from_attributes = True


class JobResponse(BaseModel):
    id: str
    prompt: str
    num_thumbnails: int
    headshot_url: str
    status: JobStatus
    thumbnails: List[ThumbnailResponse]

    class Config:
        from_attributes = True
