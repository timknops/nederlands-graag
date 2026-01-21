from django.conf import settings
from django.contrib.auth.models import AbstractUser
from django.db import models


class LanguageLevel(models.TextChoices):
    A0 = "A0", "Elementary (A0)"
    A1 = "A1", "Beginner (A1)"
    A2 = "A2", "Pre-Intermediate (A2)"
    B1 = "B1", "Intermediate (B1)"
    B2 = "B2", "Upper-Intermediate (B2)"
    C1 = "C1", "Advanced (C1)"
    C2 = "C2", "Proficient (C2)"


class LanguageChoice(models.TextChoices):
    EN = "en", "English"
    NL = "nl", "Dutch"
    UA = "ua", "Ukrainian"


class User(AbstractUser):
    class UserRole(models.TextChoices):
        LEARNER = "learner", "Learner"
        TEACHER = "teacher", "Teacher"

    role = models.CharField(
        max_length=10, choices=UserRole.choices, default=UserRole.LEARNER
    )
    interface_language = models.CharField(
        max_length=5, choices=LanguageChoice.choices, default=LanguageChoice.EN
    )
    native_language = models.CharField(
        max_length=5, choices=LanguageChoice.choices, default=LanguageChoice.EN
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    onboarding_completed = models.BooleanField(default=False)

    def __str__(self) -> str:
        return self.username


class Learner(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="learner",
    )
    language_level = models.CharField(
        max_length=10, choices=LanguageLevel.choices, default=LanguageLevel.A0
    )
    learning_goals = models.JSONField(default=list)
    level = models.FloatField(default=0.0)
    reminders_enabled = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self) -> str:
        return self.user.username


class Permission(models.Model):
    learner = models.OneToOneField(Learner, on_delete=models.CASCADE)
    permission_granted = models.BooleanField(default=False)
    teacher_emails = models.JSONField(default=list)

    def __str__(self) -> str:
        return self.learner.user.username


class ReminderEmailLog(models.Model):
    learner = models.ForeignKey(
        "Learner",
        on_delete=models.CASCADE,
        related_name="reminder_logs",
    )
    subject = models.CharField(max_length=255)
    sent_at = models.DateTimeField(auto_now_add=True)

    def __str__(self) -> str:
        return (
            f"{self.learner.user.username} - {self.subject} @ {self.sent_at}"
        )
