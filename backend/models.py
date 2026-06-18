from enum import Enum
from datetime import datetime, timezone
from typing import Optional, List
from uuid import uuid4


from sqlmodel import Field, SQLModel, Relationship
from sqlalchemy import Column, JSON


class UserRole(str, Enum):
    ADMIN = "admin"
    USER = "user"

class JobStatus(str, Enum):
    PENDING = "pending"
    PROCESSING = "processing"
    COMPLETED = "completed"
    FAILED = "failed"

class ThumbnailStatus(str, Enum):
    PENDING = "pending"
    GENERATING = "generating"
    UPLOADED = "uploaded"
    FAILED = "failed"

def _uuid():
    return str(uuid4())

def _now():
    return datetime.now(timezone.utc)


class User(SQLModel, table=True):
    id: str = Field(default_factory=_uuid, primary_key=True)
    username: str = Field(index=True, unique=True)
    email: str = Field(index=True, unique=True)
    hashed_password: str
    first_name: Optional[str] = Field(default=None)
    last_name: Optional[str] = Field(default=None)
    gender: Optional[str] = Field(default=None)
    age: Optional[int] = Field(default=None, ge=0)
    role: UserRole = Field(default=UserRole.USER)
    credits: int = Field(default=2, ge=0)
    stripe_customer_id: Optional[str] = Field(default=None, index=True)
    subscription_status: Optional[str] = Field(default=None)
    plan_name: str = Field(default="free")
    credit_entitlement: int = Field(default=2, ge=0)
    created_at: datetime = Field(default_factory=_now)

    jobs: List["Job"] = Relationship(back_populates="user")


class Thumbnail(SQLModel, table=True):
    id: str = Field(default_factory= _uuid, primary_key=True)
    job_id: str = Field(foreign_key="job.id")
    style_name: str = Field(default="")
    status: ThumbnailStatus = Field(default=ThumbnailStatus.PENDING)
    url: Optional[str] = Field(default=None)
    error_message: Optional[str] = Field(default=None)
    created_at: datetime = Field(default_factory= _now)

    job: Optional["Job"] = Relationship(back_populates="thumbnails")



class Job(SQLModel, table=True):
    id: str = Field(default_factory= _uuid, primary_key=True)
    user_id: str = Field(foreign_key="user.id", index=True)
    prompt: str = Field(default="")
    topic: str = Field(default="")
    title_text: Optional[str] = Field(default=None)
    audience: Optional[str] = Field(default=None)
    emotion: Optional[str] = Field(default=None)
    color_mood: Optional[str] = Field(default=None)
    platform: str = Field(default="youtube")
    selected_styles: List[str] = Field(default_factory=list, sa_column=Column(JSON))
    num_thumbnails: int = Field(default=1, ge=1, le=10)
    headshot_url: str = Field(default="")
    status: JobStatus = Field(default=JobStatus.PENDING)
    created_at: datetime = Field(default_factory= _now)

    user: Optional[User] = Relationship(back_populates="jobs")
    thumbnails: List[Thumbnail] = Relationship(back_populates="job")

