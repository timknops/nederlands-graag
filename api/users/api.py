from typing import List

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
from ninja import Router, Schema
from ninja.errors import HttpError

from .models import Learner, Permission, User
from .schemas import (
    LearnerOut,
    LessonProgressOut,
    OnboardingIn,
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


def _get_learner_for_onboarding() -> Learner:
    try:
        user = User.objects.select_related("learner").get(username="user2")
        return user.learner
    except User.DoesNotExist:
        raise HttpError(404, "User not found")


def _to_learner_out(learner: Learner) -> LearnerOut:
    return LearnerOut(
        id=learner.id,
        language_level=learner.language_level,
        learning_goals=learner.learning_goals,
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


@users_router.patch("/onboarding")
def onboarding(
    request: HttpRequest,
    data: OnboardingIn,
) -> LearnerOut:
    # TODO: replace with request.user once auth is added
    learner = _get_learner_for_onboarding()
    user = learner.user

    with transaction.atomic():
        # Update user fields
        user.native_language = data.native_language
        user.interface_language = data.interface_language
        user.save()

        # Update learner fields
        learner.language_level = data.language_level
        learner.learning_goals = data.learning_goals
        learner.save()

        # Update or create permission
        Permission.objects.update_or_create(
            learner=learner,
            defaults={"permission_granted": data.teacher_permission},
        )

    return _to_learner_out(learner)


class LoginIn(Schema):
    username: str
    password: str


class OkOut(Schema):
    detail: str


class ErrorOut(Schema):
    detail: str


class SignupIn(Schema):
    username: str
    email: str
    password1: str
    password2: str


class SignupOut(Schema):
    detail: str
    username: str | None = None


@auth_router.get("/csrf", auth=None)
@ensure_csrf_cookie
def csrf(request: HttpRequest) -> JsonResponse:
    # Returns a CSRF token so the frontend can include it in requests.
    return JsonResponse({"csrfToken": get_token(request)})


@auth_router.post(
    "/login",
    auth=None,
    response={200: OkOut, 401: ErrorOut},
)
def login_user(
    request: HttpRequest, data: LoginIn
) -> tuple[int, dict[str, str]]:

    user = authenticate(
        request, username=data.username, password=data.password
    )
    if user is None:
        return 401, {"detail": "Invalid credentials"}

    auth_login(request, user)
    return 200, {"detail": "ok"}


@auth_router.post("/logout", response={200: OkOut})
def logout_user(request: HttpRequest) -> dict[str, str]:
    # Clear the current session (logout).
    auth_logout(request)
    return {"detail": "ok"}


@auth_router.get("/me", response={200: dict, 401: ErrorOut})
def me(request: HttpRequest) -> dict[str, str]:
    if not request.user.is_authenticated:
        raise HttpError(401, {"detail": "Not authenticated"})

    # admnins/staff cannot use the learner app
    elif request.user.is_staff or request.user.is_superuser:
        raise HttpError(403, {"detail": "Admins cannot use the learner app."})

    email = getattr(request.user, "email", "")
    return {"username": request.user.get_username(), "email": str(email)}


@auth_router.post(
    "/signup", auth=None, response={200: SignupOut, 400: ErrorOut}
)
def signup_view(request: HttpRequest, payload: SignupIn) -> dict[str, object]:

    if payload.password1 != payload.password2:
        raise HttpError(400, {"detail": "Passwords do not match."})

    try:
        validate_password(payload.password1)
    except ValidationError as e:
        raise HttpError(400, {"detail": ", ".join(e.messages)})

    try:
        user = User.objects.create_user(
            username=payload.username,
            email=payload.email,
            password=payload.password1,
        )
    except IntegrityError:
        raise HttpError(
            400,
            {"detail": "Username already exists (or email must be unique)."},
        )

    auth_login(request, user, backend=settings.AUTHENTICATION_BACKENDS[0])
    return {"detail": "ok", "username": user.get_username()}
