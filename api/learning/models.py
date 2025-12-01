from django.db import models


class LanguageLevel(models.TextChoices):
    A0 = "A0", "Elementary (A0)"
    A1 = "A1", "Beginner (A1)"
    A2 = "A2", "Pre-Intermediate (A2)"
    B1 = "B1", "Intermediate (B1)"
    B2 = "B2", "Upper-Intermediate (B2)"
    C1 = "C1", "Advanced (C1)"
    C2 = "C2", "Proficient (C2)"


class Theme(models.Model):
    title = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    order = models.PositiveIntegerField(unique=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["order"]

    def __str__(self) -> str:
        return self.title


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
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["theme", "order"]
        unique_together = [["theme", "order"]]

    def __str__(self) -> str:
        return f"{self.title} ({self.theme.title}) - {self.language_level}"
