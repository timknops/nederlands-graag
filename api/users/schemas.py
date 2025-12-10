# api/users/schemas.py
from datetime import datetime
from typing import List, Optional

from ninja import Field, Schema
from pydantic import EmailStr


class LessonProgressSchema(Schema):
    lesson_id: int
    lesson_title: str
    progress: int
    completed: bool
    completed_at: Optional[datetime] = None


class UserProfileSchema(Schema):
    id: int
    username: str
    first_name: str
    last_name: str
    email: str
    role: str
    language_level: str
    interface_language: str
    native_language: str

    # list of progress per user
    lesson_progress: List[LessonProgressSchema] = Field(default_factory=list)


class UserProfileUpdateSchema(Schema):
    username: str
    email: EmailStr
    first_name: str
    last_name: str
    native_language: str
    language_level: str
