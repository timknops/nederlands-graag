from typing import List

from ninja import Schema

from .models import LanguageChoice, LanguageLevel


class OnboardingIn(Schema):
    native_language: LanguageChoice
    interface_language: LanguageChoice
    language_level: LanguageLevel
    learning_goals: List[str]
    teacher_permission: bool


class LearnerOut(Schema):
    id: int
    language_level: LanguageLevel
    learning_goals: List[str]
