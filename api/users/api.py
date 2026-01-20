from __future__ import annotations

from typing import Dict, List

from curriculum.models import LessonProgress
from django.conf import settings
from django.contrib.auth import authenticate
from django.contrib.auth import login as auth_login
from django.contrib.auth import logout as auth_logout
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.db import IntegrityError, transaction
from django.db.models import Prefetch
from django.http import HttpRequest, JsonResponse
from django.middleware.csrf import get_token
from django.views.decorators.csrf import ensure_csrf_cookie
from ninja import Router
from ninja.errors import HttpError

from .models import Learner, Permission, ReminderEmailLog, User
from .schemas import (
    LearnerOut,
    LessonProgressOut,
    LoginIn,
    OnboardingIn,
    ReminderHistoryItemOut,
    ReminderSettingsIn,
    SignupIn,
    UserOut,
    UserProfileIn,
    UserProfileOut,
)

users_router = Router(tags=["users"])
auth_router = Router(tags=["auth"])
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


def _require_learner_user(request: HttpRequest) -> User:
    if not request.user.is_authenticated:
        raise HttpError(401, "Not authenticated")

    if request.user.is_staff or request.user.is_superuser:
        raise HttpError(403, "Admins cannot use the learner app.")

    return request.user


def _get_learner_with_progress_by_user(user: User) -> Learner:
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
            .get(user=user)
        )
    except Learner.DoesNotExist:
        raise HttpError(
            404, f"Learner for user {user.get_username()} not found"
        )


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
        learning_goals=learner.learning_goals,
        lesson_progress=progress_items,
    )


@profile_router.get("/me", response=UserProfileOut)
def get_my_profile(request: HttpRequest) -> UserProfileOut:
    user = _require_learner_user(request)
    learner = _get_learner_with_progress_by_user(user)
    return _to_profile_schema(learner)


@profile_router.put("/me", response=UserProfileOut)
def update_my_profile(
    request: HttpRequest,
    payload: UserProfileIn,
) -> UserProfileOut:
    auth_user = _require_learner_user(request)
    learner = _get_learner_with_progress_by_user(auth_user)

    user: User = learner.user

    user.username = payload.username
    user.email = payload.email
    user.first_name = payload.first_name
    user.last_name = payload.last_name
    user.native_language = payload.native_language

    learner.language_level = payload.language_level
    learner.learning_goals = payload.learning_goals

    with transaction.atomic():
        user.save()
        learner.save()
    return _to_profile_schema(learner)


# ONBOARDING
def _get_learner_for_onboarding(request: HttpRequest) -> Learner:
    if not request.user.is_authenticated:
        raise HttpError(401, "Not authenticated")

    try:
        return request.user.learner
    except Learner.DoesNotExist:
        raise HttpError(404, "Learner profile not found")


def _to_learner_out(learner: Learner) -> LearnerOut:
    return LearnerOut(
        id=learner.id,
        language_level=learner.language_level,
        learning_goals=learner.learning_goals,
    )


@users_router.patch("/onboarding")
def onboarding(
    request: HttpRequest,
    data: OnboardingIn,
) -> LearnerOut:
    learner = _get_learner_for_onboarding(request)
    user = learner.user

    with transaction.atomic():
        # Update user fields
        user.native_language = data.native_language
        user.interface_language = data.interface_language
        user.onboarding_completed = True
        user.save()

        # Update learner fields
        learner.language_level = data.language_level
        learner.learning_goals = data.learning_goals
        learner.save()

        # Update or create permission
        Permission.objects.update_or_create(
            learner=learner,
            defaults={
                "permission_granted": data.teacher_permission,
                "teacher_emails": data.teacher_emails or [],
            },
        )

    return _to_learner_out(learner)


@auth_router.get("/csrf", auth=None)
@ensure_csrf_cookie
def csrf(request: HttpRequest) -> JsonResponse:
    return JsonResponse({"csrfToken": get_token(request)})


@auth_router.post("/login", auth=None)
def login_user(
    request: HttpRequest, data: LoginIn
) -> tuple[int, dict[str, str]]:
    user = authenticate(
        request,
        username=data.username,
        password=data.password.get_secret_value(),
    )
    if user is None:
        raise HttpError(401, "Invalid credentials")
    auth_login(request, user)
    return 200, {"detail": "ok"}


@auth_router.post("/logout")
def logout_user(request: HttpRequest) -> dict[str, str]:
    auth_logout(request)
    return {"detail": "ok"}


@auth_router.get("/me", response=UserOut)
def me(request: HttpRequest) -> UserOut:
    if not request.user.is_authenticated:
        raise HttpError(401, "Not authenticated")

    if request.user.is_staff or request.user.is_superuser:
        raise HttpError(403, "Admins cannot use the learner app.")

    email = getattr(request.user, "email", "")
    learner = Learner.objects.filter(user=request.user).first()
    return UserOut(
        id=request.user.id,
        username=request.user.get_username(),
        email=str(email),
        language_level=learner.language_level if learner else None,
    )


@auth_router.post("/signup", auth=None)
def signup_user(request: HttpRequest, payload: SignupIn) -> dict[str, object]:
    pw1 = payload.password1.get_secret_value()
    pw2 = payload.password2.get_secret_value()

    if pw1 != pw2:
        raise HttpError(400, "Passwords do not match.")

    try:
        validate_password(pw1)
    except ValidationError as e:
        raise HttpError(400, ", ".join(e.messages))

    try:
        with transaction.atomic():
            user = User.objects.create_user(
                username=payload.username,
                email=str(payload.email),
                password=pw1,
            )

            Learner.objects.create(
                user=user,
                language_level="A1",
            )

    except IntegrityError:
        raise HttpError(
            400, "Username already exists (or email must be unique)."
        )

    auth_login(request, user, backend=settings.AUTHENTICATION_BACKENDS[0])
    return {"detail": "ok", "username": user.get_username()}


@auth_router.get("/onboarding/status")
def onboarding_status(request: HttpRequest) -> dict[str, bool]:
    return {
        "completed": bool(getattr(request.user, "onboarding_completed", False))
    }


@profile_router.get("/me/reminders")
def get_my_reminder_settings(request: HttpRequest) -> Dict[str, bool]:
    user = _require_learner_user(request)
    learner = Learner.objects.get(user=user)
    return {"enabled": learner.reminders_enabled}


@profile_router.put("/me/reminders")
def update_my_reminder_settings(
    request: HttpRequest, payload: ReminderSettingsIn
) -> Dict[str, bool]:
    user = _require_learner_user(request)
    learner = Learner.objects.get(user=user)
    learner.reminders_enabled = payload.enabled
    learner.save()
    return {"enabled": learner.reminders_enabled}


@profile_router.get(
    "/me/reminders/history", response=List[ReminderHistoryItemOut]
)
def my_reminder_history(
    request: HttpRequest,
) -> List[ReminderHistoryItemOut]:
    user = _require_learner_user(request)
    learner = Learner.objects.get(user=user)

    logs = ReminderEmailLog.objects.filter(learner=learner).order_by(
        "-sent_at"
    )[:50]

    return [
        ReminderHistoryItemOut(
            id=log.id, subject=log.subject, sent_at=log.sent_at
        )
        for log in logs
    ]
