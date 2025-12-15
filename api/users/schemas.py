from typing import List

from ninja import Schema


# define what data my API expects
# Django uses this to validate incoming JSON automatically.
class OnboardingIn(Schema):
    native_language: str
    interface_language: str
    level: str
    goals: List[str]
    teacher_permission: bool
