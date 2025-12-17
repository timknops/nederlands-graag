from __future__ import annotations

from django.db import models
from users.models import LanguageLevel, Learner


class Theme(models.Model):
    title = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    order = models.PositiveIntegerField(unique=True)
    is_published = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["order"]

    def __str__(self) -> str:
        return self.title

    def get_completed_lessons_count(self, learner: Learner) -> int:
        return LessonProgress.objects.filter(
            learner=learner, lesson__theme=self, completed=True
        ).count()

    def get_lessons_count(self) -> int:
        return self.lessons.filter(is_published=True).count()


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
