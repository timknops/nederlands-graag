from django.conf import settings
from django.db import models


class Teacher(models.Model):
    """
    Teacher profile. Can exist as a stub (user=None) when a learner grants
    permission to a teacher email that hasn't signed up yet.
    """

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="teacher",
    )
    email = models.EmailField(unique=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self) -> str:
        if self.user:
            return f"Teacher: {self.user.username}"
        return f"Teacher stub: {self.email}"


class PermissionStatus(models.TextChoices):
    PENDING = "pending", "Pending"
    GRANTED = "granted", "Granted"
    REVOKED = "revoked", "Revoked"


class TeacherPermission(models.Model):
    """
    Explicit many-to-many relationship between teachers and learners.
    Created when a learner grants permission to a teacher.
    """

    teacher = models.ForeignKey(
        Teacher,
        on_delete=models.CASCADE,
        related_name="permissions",
    )
    learner = models.ForeignKey(
        "users.Learner",
        on_delete=models.CASCADE,
        related_name="teacher_permissions",
    )
    status = models.CharField(
        max_length=10,
        choices=PermissionStatus.choices,
        default=PermissionStatus.PENDING,
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = [["teacher", "learner"]]

    def __str__(self) -> str:
        return f"{self.teacher} -> {self.learner} ({self.status})"


class TeacherFeedback(models.Model):
    """
    Feedback from a teacher on a learner's question attempt.
    Works for any question type since it links to the attempt, not the answer.
    """

    teacher = models.ForeignKey(
        Teacher,
        on_delete=models.CASCADE,
        related_name="feedback_given",
    )
    attempt = models.OneToOneField(
        "questions.UserQuestionAttempt",
        on_delete=models.CASCADE,
        related_name="teacher_feedback",
    )
    feedback_text = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self) -> str:
        return f"Feedback on {self.attempt} by {self.teacher}"
