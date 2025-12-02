from django.contrib import admin

from .models import (
    Lesson,
    LessonProgress,
    LessonProgressSnapshot,
    Theme,
    ThemeProgress,
    ThemeProgressSnapshot,
)


@admin.register(Theme)
class ThemeAdmin(admin.ModelAdmin):  # type: ignore[type-arg]
    list_display = (
        "id",
        "title",
        "description",
        "order",
        "is_published",
        "created_at",
        "updated_at",
    )
    list_filter = ("is_published", "created_at", "updated_at")
    raw_id_fields = ("learners",)
    date_hierarchy = "created_at"


@admin.register(Lesson)
class LessonAdmin(admin.ModelAdmin):  # type: ignore[type-arg]
    list_display = (
        "id",
        "title",
        "theme",
        "description",
        "language_level",
        "order",
        "is_published",
        "created_at",
        "updated_at",
    )
    list_filter = ("theme", "is_published", "created_at", "updated_at")
    raw_id_fields = ("learners",)
    date_hierarchy = "created_at"


@admin.register(ThemeProgress)
class ThemeProgressAdmin(admin.ModelAdmin):  # type: ignore[type-arg]
    list_display = (
        "id",
        "learner",
        "theme",
        "progress",
        "completed",
        "completed_at",
        "created_at",
        "updated_at",
    )
    list_filter = (
        "learner",
        "theme",
        "completed",
        "completed_at",
        "created_at",
        "updated_at",
    )
    date_hierarchy = "created_at"


@admin.register(LessonProgress)
class LessonProgressAdmin(admin.ModelAdmin):  # type: ignore[type-arg]
    list_display = (
        "id",
        "learner",
        "lesson",
        "progress",
        "completed",
        "completed_at",
        "created_at",
        "updated_at",
    )
    list_filter = (
        "learner",
        "lesson",
        "completed",
        "completed_at",
        "created_at",
        "updated_at",
    )
    date_hierarchy = "created_at"


@admin.register(ThemeProgressSnapshot)
class ThemeProgressSnapshotAdmin(admin.ModelAdmin):  # type: ignore[type-arg]
    list_display = ("id", "learner", "theme", "progress", "date")
    list_filter = ("learner", "theme", "date")


@admin.register(LessonProgressSnapshot)
class LessonProgressSnapshotAdmin(admin.ModelAdmin):  # type: ignore[type-arg]
    list_display = ("id", "learner", "lesson", "progress", "date")
    list_filter = ("learner", "lesson", "date")
