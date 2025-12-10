from __future__ import annotations

from django.db import models
from users.models import LanguageLevel, Learner


class ExerciseType(models.TextChoices):
    MULTIPLE_CHOICE = "multiple_choice", "Multiple Choice"
    DIALOGUE = "dialogue", "Dialogue"
    LISTENING = "listening", "Listening"
    WRITING = "writing", "Writing"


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


class Exercise(models.Model):
    title = models.CharField(max_length=255)
    lesson = models.ForeignKey(
        Lesson, on_delete=models.CASCADE, related_name="exercises"
    )
    exercise_type = models.CharField(
        max_length=32,
        choices=ExerciseType.choices,
        default=ExerciseType.MULTIPLE_CHOICE,
    )
    order = models.PositiveIntegerField()
    is_published = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["lesson", "order"]
        unique_together = [["lesson", "order"]]

    def __str__(self) -> str:
        return f"{self.title} ({self.lesson.title})"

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


class ExerciseProgress(models.Model):
    learner = models.ForeignKey(
        Learner, on_delete=models.CASCADE, related_name="exercise_progress"
    )
    exercise = models.ForeignKey(
        Exercise, on_delete=models.CASCADE, related_name="progress"
    )
    progress = models.PositiveSmallIntegerField(default=0)
    completed = models.BooleanField(default=False)
    completed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = [["learner", "exercise"]]

    def __str__(self) -> str:
        return f"Progress for exercise: {self.exercise.title}"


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
