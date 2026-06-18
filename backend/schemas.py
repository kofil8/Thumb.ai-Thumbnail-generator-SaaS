from enum import Enum
from typing import Optional, List
from datetime import datetime
from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator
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
    model_config = ConfigDict(from_attributes=True)

    id: str
    username: str
    email: str
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    gender: Optional[str] = None
    age: Optional[int] = None
    role: UserRole
    credits: int
    stripe_customer_id: Optional[str] = None
    subscription_status: Optional[str] = None
    plan_name: str = "free"
    credit_entitlement: int = 2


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
    topic: str = Field(min_length=3, max_length=500)
    title_text: Optional[str] = Field(default=None, max_length=80)
    audience: Optional[str] = Field(default=None, max_length=160)
    emotion: Optional[str] = Field(default=None, max_length=120)
    color_mood: Optional[str] = Field(default=None, max_length=120)
    platform: str = Field(default="youtube", max_length=40)
    selected_styles: List[str] = Field(min_length=3, max_length=3)
    headshot_url: str

    @field_validator("selected_styles")
    @classmethod
    def selected_styles_must_be_unique(cls, value: List[str]) -> List[str]:
        if len(set(value)) != len(value):
            raise ValueError("selected_styles must contain unique style keys")
        return value


class CreateJobResponse(BaseModel):
    job_id: str


class ThumbnailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    style_name: str
    style_display_name: Optional[str] = None
    style_description: Optional[str] = None
    status: ThumbnailStatus
    url: Optional[str] = None
    error_message: Optional[str] = None
    variants: Optional[dict] = None


class JobResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    prompt: str
    topic: str
    title_text: Optional[str] = None
    audience: Optional[str] = None
    emotion: Optional[str] = None
    color_mood: Optional[str] = None
    platform: str
    selected_styles: List[str]
    num_thumbnails: int
    headshot_url: str
    status: JobStatus
    created_at: datetime
    thumbnails: List[ThumbnailResponse]


class StyleResponse(BaseModel):
    key: str
    display_name: str
    description: str
    preview_label: str


class CheckoutSessionRequest(BaseModel):
    plan: str
    success_url: str
    cancel_url: str


class BillingPortalRequest(BaseModel):
    return_url: str


class BillingSessionResponse(BaseModel):
    url: str
