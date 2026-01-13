from typing import Any

from allauth.account.signals import user_signed_up
from django.apps import apps
from django.dispatch import receiver


@receiver(user_signed_up)
def ensure_learner_exists(request: Any, user: Any, **kwargs: Any) -> None:
    Learner = apps.get_model("users", "Learner")
    Learner.objects.get_or_create(
        user=user,
        defaults={"language_level": "A1"},
    )
