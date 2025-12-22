from django.contrib.auth import get_user_model
from django.db import transaction
from django.http import HttpRequest
from ninja import Router
from ninja.errors import HttpError

from .models import Learner, Permission
from .schemas import LearnerOut, OnboardingIn

User = get_user_model()
users_router = Router(tags=["users"])


def _get_learner_for_onboarding() -> Learner:
    try:
        user = User.objects.select_related("learner").get(username="user2")
        return user.learner
    except User.DoesNotExist:
        raise HttpError(404, "User not found")


# This function converts the Learner database model
# into an API response object (LearnerOut).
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
