# api/users/api.py
from typing import List

from curriculum.models import LessonProgress
from django.db import transaction
from django.db.models import Prefetch
from django.http import HttpRequest
from ninja import Router
from ninja.errors import HttpError

from .models import Learner, User
from .schemas import LessonProgressOut, UserProfileIn, UserProfileOut

profile_router = Router(tags=["profile"])


def _get_learner_with_progress(user_id: int) -> Learner:
    try:
        return (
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


def _to_profile_schema(learner: Learner) -> UserProfileOut:
    user: User = learner.user

    progress_items: List[LessonProgressOut] = [
        LessonProgressOut(
            lesson_id=lp.lesson_id,
            lesson_title=lp.lesson.title,
            progress=lp.progress,
            completed=lp.completed,
            completed_at=lp.completed_at,
        )
        for lp in getattr(learner, "prefetched_lesson_progress", [])
    ]

    return UserProfileOut(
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


@profile_router.get("/{user_id}", response=UserProfileOut)
def get_profile(request: HttpRequest, user_id: int) -> UserProfileOut:
    learner = _get_learner_with_progress(user_id)
    return _to_profile_schema(learner)


@profile_router.put("/{user_id}", response=UserProfileOut)
def update_profile(
    request: HttpRequest,
    user_id: int,
    payload: UserProfileIn,
) -> UserProfileOut:
    learner = _get_learner_with_progress(user_id)
    user: User = learner.user

    # Payload is already validated by the schema (field validators)
    user.username = payload.username
    user.email = payload.email
    user.first_name = payload.first_name
    user.last_name = payload.last_name
    user.native_language = payload.native_language

    learner.language_level = payload.language_level

    with transaction.atomic():
        user.save()
        learner.save()

    return _to_profile_schema(learner)
