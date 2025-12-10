from django.contrib import admin

from .models import (
    Lesson,
    LessonProgress,
    LessonProgressSnapshot,
    Theme,
    ThemeProgress,
    ThemeProgressSnapshot,
    Question,
    AnswerOption,
    UserQuestionAttempt,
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


class AnswerOptionInline(admin.TabularInline):
    model = AnswerOption
    extra = 2
    ordering = ("order",)


@admin.register(Question)
class QuestionAdmin(admin.ModelAdmin):  # type: ignore[type-arg]
    list_display = ("id", "lesson", "text", "difficulty", "order", "is_active")
    list_filter = ("lesson", "difficulty", "is_active")
    search_fields = ("text",)
    inlines = [AnswerOptionInline]
    ordering = ("lesson", "order")


@admin.register(UserQuestionAttempt)
class UserQuestionAttemptAdmin(admin.ModelAdmin):   # type: ignore[type-arg]
    list_display = (
        "id",
        "learner",
        "question",
        "selected_option",
        "is_correct",
        "created_at",
    )

    list_filter = ("is_correct", "created_at")
    search_fields = ("learner__username", "question__text")
    date_hierarchy = "created_at"