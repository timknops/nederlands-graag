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
from django.http import HttpRequest, HttpResponse, JsonResponse
from django.middleware.csrf import get_token
from django.views.decorators.csrf import ensure_csrf_cookie
from ninja import Router
from ninja.errors import HttpError
from teaching.models import PermissionStatus, Teacher, TeacherPermission
from users.emails import send_teacher_invitation_email

from .auth import SessionAuthLearner
from .models import Learner, ReminderEmailLog, User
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

users_router = Router(tags=["users"], auth=SessionAuthLearner())
auth_router = Router(tags=["auth"])
profile_router = Router(tags=["profile"], auth=SessionAuthLearner())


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
    user: User = request.auth  # type: ignore[attr-defined]
    learner = _get_learner_with_progress_by_user(user)
    return _to_profile_schema(learner)


@profile_router.put("/me", response=UserProfileOut)
def update_my_profile(
    request: HttpRequest,
    payload: UserProfileIn,
) -> UserProfileOut:
    auth_user: User = request.auth  # type: ignore[attr-defined]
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
# Convert Learner model to LearnerOut schema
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
    user: User = request.auth  # type: ignore[attr-defined]
    learner: Learner = user.learner
    user = learner.user
    teacher_emails = data.teacher_emails or []  # default to empty list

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

        for email in teacher_emails:
            # Get existing Teacher or create a new one
            teacher, _ = Teacher.objects.get_or_create(
                email__iexact=email,
                defaults={"email": email},
            )

            # Create or get a Teacher permission
            _, created = (
                TeacherPermission.objects.get_or_create(  # dont need object
                    teacher=teacher,
                    learner=learner,
                    defaults={
                        "status": PermissionStatus.PENDING,
                    },
                )
            )

            if teacher.user is None and created:
                send_teacher_invitation_email(
                    to_email=str(teacher.email),
                    inviter_username=learner.user.get_username(),
                )

    # return updated learner info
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

    requested_role = data.role.value
    has_role = (
        Teacher.objects.filter(user=user).exists()
        if requested_role == "teacher"
        else Learner.objects.filter(user=user).exists()
    )
    if not has_role:
        raise HttpError(403, f"User does not have a {requested_role} account")

    auth_login(request, user)

    request.session["active_role"] = requested_role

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

    available_roles = []
    if Learner.objects.filter(user=request.user).exists():
        available_roles.append("learner")
    if Teacher.objects.filter(user=request.user).exists():
        available_roles.append("teacher")

    active_role = request.session.get("active_role", "learner")

    return UserOut(
        id=request.user.id,
        username=request.user.get_username(),
        email=str(email),
        active_role=active_role,
        available_roles=available_roles,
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
            email = str(payload.email)
            role = payload.role.value

            user = User.objects.create_user(
                username=payload.username,
                email=email,
                password=pw1,
                role=role,
            )

            if role == "learner":
                Learner.objects.create(
                    user=user,
                    language_level="A1",
                )
            else:
                teacher_stub = Teacher.objects.filter(
                    email__iexact=email, user__isnull=True
                ).first()

                if teacher_stub:
                    teacher_stub.user = user
                    teacher_stub.save()
                else:
                    Teacher.objects.create(user=user, email=email)

    except IntegrityError:
        raise HttpError(
            400, "Username already exists (or email must be unique)."
        )

    auth_login(request, user, backend=settings.AUTHENTICATION_BACKENDS[0])
    request.session["active_role"] = role
    return {"detail": "ok", "username": user.get_username()}


@auth_router.get("/onboarding/status")
def onboarding_status(request: HttpRequest) -> dict[str, bool]:
    return {
        "completed": bool(getattr(request.user, "onboarding_completed", False))
    }


@profile_router.get("/me/reminders")
def get_my_reminder_settings(request: HttpRequest) -> Dict[str, bool]:
    user: User = request.auth  # type: ignore[attr-defined]
    learner: Learner = user.learner
    return {"enabled": learner.reminders_enabled}


@profile_router.put("/me/reminders")
def update_my_reminder_settings(
    request: HttpRequest, payload: ReminderSettingsIn
) -> Dict[str, bool]:
    user: User = request.auth  # type: ignore[attr-defined]
    learner: Learner = user.learner
    learner.reminders_enabled = payload.enabled
    learner.save()
    return {"enabled": learner.reminders_enabled}


@profile_router.get(
    "/me/reminders/history", response=List[ReminderHistoryItemOut]
)
def my_reminder_history(
    request: HttpRequest,
) -> List[ReminderHistoryItemOut]:
    user: User = request.auth  # type: ignore[attr-defined]
    learner: Learner = user.learner

    logs = ReminderEmailLog.objects.filter(learner=learner).order_by(
        "-sent_at"
    )[:50]

    return [
        ReminderHistoryItemOut(
            id=log.id, subject=log.subject, sent_at=log.sent_at
        )
        for log in logs
    ]


@auth_router.get("/social/google", auth=None)
def google_oauth_redirect(request: HttpRequest) -> HttpResponse:
    """Store role in session, then redirect to Google OAuth."""
    from django.shortcuts import redirect

    role = request.GET.get("role", "learner")
    process = request.GET.get("process", "login")

    request.session["oauth_role"] = role

    return redirect(f"/api/v1/accounts/google/login/?process={process}")
