from django.contrib import admin
from django.http.request import HttpRequest
from django.urls import reverse
from django.utils.html import format_html

from .models import (
    Lesson,
    LessonProgress,
    LessonProgressSnapshot,
    Theme,
)


class LessonInline(admin.TabularInline):  # type: ignore[type-arg]
    model = Lesson
    fields = ("order", "title", "language_level", "is_published")
    readonly_fields = ("order", "title", "language_level", "is_published")
    ordering = ("order",)
    extra = 0
    show_change_link = True
    can_delete = False

    def has_add_permission(
        self, request: HttpRequest, obj: Theme | None = None
    ) -> bool:
        return False


@admin.register(Theme)
class ThemeAdmin(admin.ModelAdmin):  # type: ignore[type-arg]
    list_display = (
        "id",
        "title",
        "order",
        "is_published",
        "lesson_count",
        "view_lessons_link",
    )
    list_filter = ("is_published", "created_at", "updated_at")
    date_hierarchy = "created_at"
    inlines = [LessonInline]

    @admin.display(description="Lessons")
    def lesson_count(self, obj: Theme) -> int:
        return obj.lessons.count()

    @admin.display(description="View Lessons")
    def view_lessons_link(self, obj: Theme) -> str:
        url = (
            reverse("admin:curriculum_lesson_changelist")
            + f"?theme__id__exact={obj.id}"
        )
        return format_html('<a href="{}">View all lessons →</a>', url)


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


@admin.register(LessonProgressSnapshot)
class LessonProgressSnapshotAdmin(admin.ModelAdmin):  # type: ignore[type-arg]
    list_display = ("id", "learner", "lesson", "progress", "date")
    list_filter = ("learner", "lesson", "date")
