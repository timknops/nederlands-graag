from __future__ import annotations

from django.db import models
from users.models import LanguageLevel, Learner


class Theme(models.Model):
    title = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    order = models.PositiveIntegerField(unique=True)
    is_published = models.BooleanField(default=False)
    learners: models.ManyToManyField[Learner, "ThemeProgress"] = (
        models.ManyToManyField(
            Learner, through="ThemeProgress", related_name="enrolled_themes"
        )
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["order"]

    def __str__(self) -> str:
        return self.title

    def get_progress(self) -> int:
        """Requires prefetch with to_attr='user_progress'."""
        p = getattr(self, "user_progress", None)
        return p[0].progress if p else 0

    def get_completed(self) -> bool:
        """Requires prefetch with to_attr='user_progress'."""
        p = getattr(self, "user_progress", None)
        return p[0].completed if p else False


class Lesson(models.Model):
    title = models.CharField(max_length=255)
    theme = models.ForeignKey(
        Theme, on_delete=models.CASCADE, related_name="lessons"
    )
    description = models.TextField()
    language_level = models.CharField(
        max_length=2, choices=LanguageLevel.choices, default=LanguageLevel.A0
    )
    order = models.PositiveIntegerField()
    is_published = models.BooleanField(default=False)
    learners: models.ManyToManyField[Learner, "LessonProgress"] = (
        models.ManyToManyField(
            Learner, through="LessonProgress", related_name="enrolled_lessons"
        )
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["theme", "order"]
        unique_together = [["theme", "order"]]

    def __str__(self) -> str:
        return f"{self.title} ({self.theme.title}) - {self.language_level}"

    def get_progress(self) -> int:
        """Requires prefetch with to_attr='user_progress'."""
        p = getattr(self, "user_progress", None)
        return p[0].progress if p else 0

    def get_completed(self) -> bool:
        """Requires prefetch with to_attr='user_progress'."""
        p = getattr(self, "user_progress", None)
        return p[0].completed if p else False


class ThemeProgress(models.Model):
    learner = models.ForeignKey(
        Learner, on_delete=models.CASCADE, related_name="theme_progress"
    )
    theme = models.ForeignKey(
        Theme, on_delete=models.CASCADE, related_name="progress"
    )
    progress = models.PositiveSmallIntegerField(default=0)
    completed = models.BooleanField(default=False)
    completed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = [["learner", "theme"]]

    def __str__(self) -> str:
        return f"Progress for theme: {self.theme.title}"


class LessonProgress(models.Model):
    learner = models.ForeignKey(
        Learner, on_delete=models.CASCADE, related_name="lesson_progress"
    )
    lesson = models.ForeignKey(
        Lesson, on_delete=models.CASCADE, related_name="progress"
    )
    progress = models.PositiveSmallIntegerField(default=0)
    completed = models.BooleanField(default=False)
    completed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = [["learner", "lesson"]]

    def __str__(self) -> str:
        return f"Progress for lesson: {self.lesson.title}"


class ThemeProgressSnapshot(models.Model):
    """
    A snapshot of the progress of a theme at a specific date.

    Used to track the progress of a theme over time.
    Gives the ability to chart/visualize the progress of a theme over time.
    """

    learner = models.ForeignKey(
        Learner,
        on_delete=models.CASCADE,
        related_name="theme_progress_snapshots",
    )
    theme = models.ForeignKey(
        Theme, on_delete=models.CASCADE, related_name="progress_snapshots"
    )
    progress = models.PositiveSmallIntegerField()
    date = models.DateTimeField()

    class Meta:
        unique_together = [["learner", "theme", "date"]]

    def __str__(self) -> str:
        return f"Snapshot for theme: {self.theme.title}"


class LessonProgressSnapshot(models.Model):
    """
    A snapshot of the progress of a lesson at a specific date.

    Used to track the progress of a lesson over time.
    Gives the ability to chart/visualize the progress of a lesson over time.
    """

    learner = models.ForeignKey(
        Learner,
        on_delete=models.CASCADE,
        related_name="lesson_progress_snapshots",
    )
    lesson = models.ForeignKey(
        Lesson, on_delete=models.CASCADE, related_name="progress_snapshots"
    )
    progress = models.PositiveSmallIntegerField()
    date = models.DateTimeField()

    class Meta:
        unique_together = [["learner", "lesson", "date"]]

    def __str__(self) -> str:
        return f"Snapshot for lesson: {self.lesson.title}"


class Question(models.Model):
    class Difficulty(models.TextChoices):
        EASY = "easy", "Easy"
        MEDIUM = "medium", "Medium"
        HARD = "hard", "Hard"

    lesson = models.ForeignKey(
        Lesson,
        on_delete=models.CASCADE,
        related_name="questions"
    )
    text = models.TextField()
    difficulty = models.CharField(
        max_length=10,
        choices=Difficulty.choices,
        default=Difficulty.EASY
    )
    order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["lesson", "order"]
        unique_together = [["lesson", "order"]]

    def __str__(self):
        return f"Q{self.order}: {self.text[:50]}"


class AnswerOption(models.Model):
    question = models.ForeignKey(
        Question,
        on_delete=models.CASCADE,
        related_name="options"
    )
    text = models.CharField(max_length=255)
    is_correct = models.BooleanField(default=False)
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["order"]

    def __str__(self):
        return f"Option for Q{self.question.id}: {self.text[:50]}"


class UserQuestionAttempt(models.Model):
    learner = models.ForeignKey(
        Learner,
        on_delete=models.CASCADE,
        related_name="question_attempts"
    )
    question = models.ForeignKey(
        Question,
        on_delete=models.CASCADE,
        related_name="attempts"
    )
    selected_option = models.ForeignKey(
        AnswerOption,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="+"
    )
    is_correct = models.BooleanField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = [["learner", "question"]]

    def __str__(self):
        return f"{self.learner} answered Q{self.question.id}"
