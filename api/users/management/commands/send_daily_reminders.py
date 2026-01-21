from __future__ import annotations

from typing import Any

from django.core.management.base import BaseCommand
from users.emails import send_daily_reminder_email
from users.models import Learner


class Command(BaseCommand):
    help = "Send daily reminder emails to learners who enabled reminders"

    def handle(self, *args: Any, **options: Any) -> None:
        qs = Learner.objects.select_related("user").filter(
            reminders_enabled=True
        )

        sent = 0
        for learner in qs:
            if not learner.user.email:
                continue

            send_daily_reminder_email(learner=learner)
            sent += 1

        self.stdout.write(self.style.SUCCESS(f"Sent {sent} reminder emails"))
