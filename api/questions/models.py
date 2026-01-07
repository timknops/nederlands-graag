from django.db import models

from users.models import LanguageLevel


class Question(models.Model):
    """Parent model for different question kinds."""
    class Kind(models.TextChoices):
        MCQ = "mcq", "Multiple choice"

    lesson = models.ForeignKey(
        "curriculum.Lesson",
        on_delete=models.CASCADE,
        related_name="questions",
    )
    text = models.TextField()
    kind = models.CharField(
        max_length=10, choices=Kind.choices, default=Kind.MCQ
    )
    target_level = models.CharField(
        max_length=2,
        choices=LanguageLevel.choices,
        default=LanguageLevel.A0,
    )
    order = models.PositiveIntegerField()
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["lesson", "order"]
        constraints = [
            models.UniqueConstraint(
                fields=["lesson", "order"],
                name="unique_lesson_question_order",
            )
        ]

    def __str__(self) -> str:
        return self.text[:80]


class AnswerOption(models.Model):
    """Options used by MCQ questions."""
    question = models.ForeignKey(
        Question, on_delete=models.CASCADE, related_name="options"
    )
    text = models.CharField(max_length=255)
    is_correct = models.BooleanField(default=False)
    order = models.PositiveIntegerField()

    class Meta:
        ordering = ["order"]
        constraints = [
            models.UniqueConstraint(
                fields=["question"],
                condition=models.Q(is_correct=True),
                name="unique_correct_option_per_question",
            ),
        ]

    def __str__(self) -> str:
        return self.text[:80]


class UserQuestionAttempt(models.Model):
    """Records learner attempts."""
    learner = models.ForeignKey(
        "users.Learner",
        on_delete=models.CASCADE,
        related_name="question_attempts",
    )
    question = models.ForeignKey(
        Question, on_delete=models.CASCADE, related_name="attempts"
    )
    selected_option = models.ForeignKey(
        AnswerOption, null=True, blank=True, on_delete=models.SET_NULL
    )
    is_correct = models.BooleanField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["learner", "question"],
                name="unique_attempt_per_learner_question",
            ),
        ]
