from typing import Any

from allauth.account.signals import user_logged_in, user_signed_up
from django.apps import apps
from django.dispatch import receiver

"""
Signals for user authentication and profile creation.
Specific handling for OAuth login to set the active role in the session.
"""


@receiver(user_signed_up)
def create_profile_on_signup(request: Any, user: Any, **kwargs: Any) -> None:
    """Create learner or teacher profile based on role stored in session."""
    role = request.session.pop("oauth_role", "learner")
    is_teacher = role == "teacher"

    # (Default): Handle learner
    if not is_teacher:
        Learner = apps.get_model("users", "Learner")
        Learner.objects.get_or_create(
            user=user, defaults={"language_level": "A1"}
        )
        request.session["active_role"] = "learner"
        return

    # Handle teacher
    Teacher = apps.get_model("teaching", "Teacher")
    teacher_stub = Teacher.objects.filter(
        email__iexact=user.email, user__isnull=True
    ).first()

    if teacher_stub:
        teacher_stub.user = user
        teacher_stub.save()
    else:
        Teacher.objects.get_or_create(
            user=user, defaults={"email": user.email}
        )

    request.session["active_role"] = "teacher"


@receiver(user_logged_in)
def set_role_on_login(request: Any, user: Any, **kwargs: Any) -> None:
    """Set active_role in session when existing user logs in."""
    # Skip if already set (e.g., by signup signal)
    if "active_role" in request.session:
        return

    role = request.session.pop("oauth_role", None)
    Learner = apps.get_model("users", "Learner")
    Teacher = apps.get_model("teaching", "Teacher")

    if role == "teacher":
        Teacher.objects.get_or_create(
            user=user, defaults={"email": user.email}
        )
        request.session["active_role"] = "teacher"
        return

    # Default to learner
    Learner.objects.get_or_create(user=user, defaults={"language_level": "A1"})
    request.session["active_role"] = "learner"
