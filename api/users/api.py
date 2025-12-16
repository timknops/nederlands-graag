# api/users/api.py
import re
from typing import List

from curriculum.models import LessonProgress
from django.db.models import Prefetch
from django.http import HttpRequest
from ninja import Router
from ninja.errors import HttpError

from .models import Learner, User
from .schemas import (
    LessonProgressSchema,
    UserProfileSchema,
    UserProfileUpdateSchema,
)

profile_router = Router(tags=["profile"])


@profile_router.get("/{user_id}", response=UserProfileSchema)
def get_profile(request: HttpRequest, user_id: int) -> UserProfileSchema:
    # learner + gerelateerde user + lesson_progress
    try:
        learner = (
            Learner.objects
            # join with user table
            .select_related("user")
            .prefetch_related(
                Prefetch(
                    "lesson_progress",
                    # related_name op LessonProgress.learner
                    queryset=LessonProgress.objects.select_related(
                        "lesson"
                    ),  # join with lessosn
                    to_attr="prefetched_lesson_progress",
                    # prevent attributeError
                )
            )
            .get(user__id=user_id)
        )
    except Learner.DoesNotExist:
        raise HttpError(404, f"Learner for user {user_id} not found")

    user: User = learner.user

    progress_items: List[LessonProgressSchema] = [
        LessonProgressSchema(
            lesson_id=lp.lesson_id,
            lesson_title=lp.lesson.title,
            progress=lp.progress,
            completed=lp.completed,
            completed_at=lp.completed_at,
        )
        for lp in getattr(learner, "prefetched_lesson_progress", [])
    ]

    return UserProfileSchema(
        id=user.id,
        username=user.username,
        first_name=user.first_name,
        last_name=user.last_name,
        email=user.email,
        role=user.role,
        language_level=learner.language_level,
        interface_language=user.interface_language,
        native_language=user.native_language,
        lesson_progress=progress_items,
    )


@profile_router.put("/{user_id}", response=UserProfileSchema)
def update_profile(
    request: HttpRequest,
    user_id: int,
    payload: UserProfileUpdateSchema,
) -> UserProfileSchema:
    try:
        learner = (
            Learner.objects.select_related("user")
            .prefetch_related(
                Prefetch(
                    "lesson_progress",
                    queryset=LessonProgress.objects.select_related("lesson"),
                    to_attr="prefetched_lesson_progress",
                )
            )
            .get(user__id=user_id)
        )
    except Learner.DoesNotExist:
        raise HttpError(404, f"Learner for user {user_id} not found")

    user: User = learner.user
    # checks
    if not re.fullmatch(r"[A-Za-z][A-Za-z0-9_]*", payload.username):
        raise HttpError(
            422,
            "Username must start with a letter and contain only letters,"
            " numbers or _.",
        )
    if any(ch.isdigit() for ch in payload.first_name):
        raise HttpError(422, "First name cannot contain numbers.")

    if any(ch.isdigit() for ch in payload.last_name):
        raise HttpError(422, "Last name cannot contain numbers.")

    # values
    user.username = payload.username
    user.email = payload.email
    user.first_name = payload.first_name
    user.last_name = payload.last_name
    user.native_language = payload.native_language

    learner.language_level = payload.language_level

    user.save()
    learner.save()

    progress_items: List[LessonProgressSchema] = [
        LessonProgressSchema(
            lesson_id=lp.lesson_id,
            lesson_title=lp.lesson.title,
            progress=lp.progress,
            completed=lp.completed,
            completed_at=lp.completed_at,
        )
        for lp in getattr(learner, "prefetched_lesson_progress", [])
    ]

    return UserProfileSchema(
        id=user.id,
        username=user.username,
        first_name=user.first_name,
        last_name=user.last_name,
        email=user.email,
        role=user.role,
        language_level=learner.language_level,
        interface_language=user.interface_language,
        native_language=user.native_language,
        lesson_progress=progress_items,
    )
