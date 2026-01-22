from typing import Any, cast

from django.core import mail
from django.core.mail import EmailMultiAlternatives
from django.test import TestCase, override_settings
from users.emails import (
    send_daily_reminder_email,
    send_teacher_invitation_email,
)
from users.models import Learner, ReminderEmailLog, User


def as_text(value: Any) -> str:
    """
    Django email payloads to plain str so mypy and assertIn are happy.
    """
    if isinstance(value, bytes):
        return value.decode("utf-8", errors="replace")
    if isinstance(value, str):
        return value
    return str(value)


@override_settings(
    EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend",
    FRONTEND_URL="http://localhost:5173",
    DEFAULT_FROM_EMAIL="Nederlands Graag <test@example.com>",
)
class EmailTests(TestCase):
    def setUp(self) -> None:
        self.user: User = User.objects.create_user(
            username="john_doe",
            password="StrongPass123!@#",
            email="john@example.com",
            role="learner",
        )
        self.learner: Learner = Learner.objects.create(
            user=self.user,
            language_level="A1",
            learning_goals=["Study", "Daily conversation"],
        )

    def test_daily_reminder_sends_email_and_creates_log(self) -> None:
        send_daily_reminder_email(learner=self.learner)

        self.assertEqual(len(mail.outbox), 1)
        msg = cast(EmailMultiAlternatives, mail.outbox[0])

        self.assertIn("Daily reminder", msg.subject)
        self.assertEqual(msg.to, ["john@example.com"])

        # check html alternative contains login url
        self.assertGreaterEqual(len(msg.alternatives), 1)
        html = as_text(msg.alternatives[0][0])
        self.assertIn("http://localhost:5173/login", html)

        # log created
        self.assertTrue(
            ReminderEmailLog.objects.filter(learner=self.learner).exists()
        )

    def test_daily_reminder_no_email_address_sends_nothing(self) -> None:
        self.user.email = ""
        self.user.save()

        send_daily_reminder_email(learner=self.learner)

        self.assertEqual(len(mail.outbox), 0)
        self.assertFalse(
            ReminderEmailLog.objects.filter(learner=self.learner).exists()
        )

    def test_teacher_invite_sends_email_with_signup_link(self) -> None:
        send_teacher_invitation_email(
            to_email="teacher@example.com",
            inviter_username="john_doe",
        )

        self.assertEqual(len(mail.outbox), 1)
        msg = cast(EmailMultiAlternatives, mail.outbox[0])

        self.assertIn("invited", msg.subject.lower())
        self.assertEqual(msg.to, ["teacher@example.com"])

        self.assertGreaterEqual(len(msg.alternatives), 1)
        html = as_text(msg.alternatives[0][0])

        self.assertIn("http://localhost:5173/register", html)
        self.assertIn("john_doe", html)
