from django.core.exceptions import ValidationError
from django.db import models


class Question(models.Model):
    """Parent model for different question kinds."""

    class Kind(models.TextChoices):
        MCQ = "mcq", "Multiple choice"
        WRITING = "writing", "Writing"

    lesson = models.ForeignKey(
        "curriculum.Lesson",
        on_delete=models.CASCADE,
        related_name="questions",
    )
    text = models.TextField()
    kind = models.CharField(
        max_length=10, choices=Kind.choices, default=Kind.MCQ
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

    def clean(self) -> None:
        super().clean()
        if self.lesson_id:
            explanations = Explanation.objects.filter(
                lesson_id=self.lesson_id, order=self.order
            )
            if self.pk is not None:
                explanations = explanations.exclude(pk=self.pk)
            if explanations.exists():
                error_message: str = (
                    "Order already used by an explanation in this lesson."
                )
                raise ValidationError({"order": (error_message)})


class Explanation(models.Model):
    """Non-question lesson content shown between questions."""

    lesson = models.ForeignKey(
        "curriculum.Lesson",
        on_delete=models.CASCADE,
        related_name="explanations",
    )
    title = models.CharField(max_length=255, default="")
    text = models.TextField()
    order = models.PositiveIntegerField()
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["lesson", "order"]
        constraints = [
            models.UniqueConstraint(
                fields=["lesson", "order"],
                name="unique_lesson_explanation_order",
            )
        ]

    def __str__(self) -> str:
        return self.title[:80] or self.text[:80]

    def clean(self) -> None:
        super().clean()
        if self.lesson_id:
            questions = Question.objects.filter(
                lesson_id=self.lesson_id, order=self.order
            )
            if self.pk is not None:
                questions = questions.exclude(pk=self.pk)
            if questions.exists():
                raise ValidationError(
                    {
                        "order": (
                            "Order already used by a question in this lesson."
                        )
                    }
                )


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


class WritingPrompt(models.Model):
    """Prompts used by writing questions."""

    question = models.OneToOneField(
        Question, on_delete=models.CASCADE, related_name="writing_prompt"
    )
    reference_text = models.TextField(blank=True)

    # Showing which question this prompt belongs to
    def __str__(self) -> str:
        return f"Writing Prompt for Question {self.question.id}"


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

    written_answer = models.TextField(null=True, blank=True)

    # For MCQ: whether the selected option was correct
    # For Writing: whether the answer was marked correct
    is_correct = models.BooleanField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["learner", "question"],
                name="unique_attempt_per_learner_question",
            ),
        ]
