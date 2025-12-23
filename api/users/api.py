from typing import Any, Dict

from django.contrib.auth import get_user_model
from django.http import HttpRequest
from ninja import Router

from .schemas import OnboardingIn

User = get_user_model()
users_router = Router(tags=["users"])


# defines the actual API endpoints.
@users_router.post("/onboarding")
def onboarding(
    request: HttpRequest,
    data: OnboardingIn,
) -> Dict[str, Any]:
    # Hardcoded the test user for now
    user = User.objects.get(username="user2")

    # Update existing learner
    learner = user.learner
    learner.language_level = data.level
    learner.learning_goals = data.goals
    learner.save()

    # Update permission
    if hasattr(learner, "permission"):
        learner.permission.permission_granted = data.teacher_permission
        learner.permission.save()

    return {
        "success": True,
        "learner_id": learner.id,
        "username": user.username,
    }
