from typing import Any, Optional

from django.http import HttpRequest
from ninja.security import SessionAuth
from teaching.models import Teacher

from .models import Learner, User


class SessionAuthLearner(SessionAuth):
    """Authenticates users who are logged in as a learner."""

    def authenticate(self, request: HttpRequest, key: Any) -> Optional[User]:
        user = request.user
        if not user.is_authenticated:
            return None

        if user.is_staff or user.is_superuser:
            return None

        if request.session.get("active_role") != "learner":
            return None

        if not Learner.objects.filter(user=user).exists():
            return None

        return user


class SessionAuthTeacher(SessionAuth):
    """Authenticates users who are logged in as a teacher."""

    def authenticate(self, request: HttpRequest, key: Any) -> Optional[User]:
        user = request.user
        if not user.is_authenticated:
            return None

        if request.session.get("active_role") != "teacher":
            return None

        if not Teacher.objects.filter(user=user).exists():
            return None

        return user
