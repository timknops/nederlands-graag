import re
from datetime import datetime
from enum import Enum
from typing import List, Optional

from ninja import Field, Schema
from pydantic import EmailStr, SecretStr, field_validator

from .models import LanguageChoice, LanguageLevel


class LessonProgressOut(Schema):
    lesson_id: int
    lesson_title: str
    progress: int
    completed: bool
    completed_at: Optional[datetime] = None


class UserProfileOut(Schema):
    id: int
    username: str
    first_name: str
    last_name: str
    email: EmailStr
    role: str
    language_level: str
    interface_language: str
    native_language: str

    learning_goals: List[str] = Field(default_factory=list)

    lesson_progress: List[LessonProgressOut] = Field(default_factory=list)


class UserProfileIn(Schema):
    username: str
    email: EmailStr
    first_name: str
    last_name: str
    native_language: str
    learning_goals: List[str] = Field(default_factory=list)
    language_level: str

    @field_validator("username")
    @classmethod
    def validate_username(cls, v: str) -> str:
        if not re.fullmatch(r"[A-Za-z][A-Za-z0-9_]*", v):
            raise ValueError(
                "Must start with a letter, only letters/numbers/_"
            )
        return v

    @field_validator("first_name", "last_name")
    @classmethod
    def no_digits_in_name(cls, v: str) -> str:
        if any(ch.isdigit() for ch in v):
            raise ValueError("Cannot contain numbers")
        return v


class OnboardingIn(Schema):
    native_language: LanguageChoice
    interface_language: LanguageChoice
    language_level: LanguageLevel
    learning_goals: List[str]
    teacher_permission: bool
    teacher_emails: Optional[List[EmailStr]] = []


class LearnerOut(Schema):
    id: int
    language_level: LanguageLevel
    learning_goals: List[str]


class RoleChoice(str, Enum):
    LEARNER = "learner"
    TEACHER = "teacher"


class LoginIn(Schema):
    username: str
    password: SecretStr
    role: RoleChoice = RoleChoice.LEARNER


class SignupIn(Schema):
    username: str
    email: EmailStr
    password1: SecretStr
    password2: SecretStr
    role: RoleChoice = RoleChoice.LEARNER


class SignupOut(Schema):
    id: int
    detail: str
    username: str | None = None


class UserOut(Schema):
    id: int
    username: str
    email: EmailStr
    active_role: str
    available_roles: List[str]
    language_level: Optional[LanguageLevel] = None


class ReminderSettingsIn(Schema):
    enabled: bool


class ReminderHistoryItemOut(Schema):
    id: int
    subject: str
    sent_at: datetime
