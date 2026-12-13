from pydantic import BaseModel, EmailStr, ConfigDict
from datetime import datetime

class RegisterIn(BaseModel):
    name: str
    email: EmailStr
    password: str

class LoginIn(BaseModel):
    email: EmailStr
    password: str

class UserOut(BaseModel):
    id: int
    name: str
    email: str
    role: str
    model_config = ConfigDict(from_attributes=True)

class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut

class ReportOut(BaseModel):
    id: int
    title: str
    description: str
    category: str
    location: str
    latitude: float | None
    longitude: float | None
    image_path: str | None
    status: str
    priority: str
    priority_score: int
    duplicate_of: int | None
    assigned_department: str | None
    created_at: datetime
    reporter_id: int
    model_config = ConfigDict(from_attributes=True)

class StatusIn(BaseModel):
    status: str
    assigned_department: str | None = None
