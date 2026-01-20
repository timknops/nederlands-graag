# type: ignore
from django.contrib import admin

from .models import AnswerOption, Explanation, Question, UserQuestionAttempt


class AnswerOptionInline(admin.TabularInline):
    model = AnswerOption
    extra = 0
    fields = ("text", "is_correct", "order")
    ordering = ("order",)


@admin.register(Question)
class QuestionAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "lesson",
        "order",
        "short_text",
        "is_active",
    )
    list_filter = ("is_active",)
    search_fields = ("text",)
    ordering = ("lesson", "order")
    inlines = (AnswerOptionInline,)
    raw_id_fields = ("lesson",)

    def save_model(self, request, obj, form, change):
        obj.full_clean()
        super().save_model(request, obj, form, change)

    def short_text(self, obj):
        return obj.text[:80]

    short_text.short_description = "text"


@admin.register(Explanation)
class ExplanationAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "lesson",
        "order",
        "title",
        "short_text",
        "is_active",
    )
    list_filter = ("is_active",)
    search_fields = ("title", "text")
    ordering = ("lesson", "order")
    raw_id_fields = ("lesson",)

    def short_text(self, obj):
        return obj.text[:80]

    short_text.short_description = "text"

    def save_model(self, request, obj, form, change):
        obj.full_clean()
        super().save_model(request, obj, form, change)


@admin.register(UserQuestionAttempt)
class UserQuestionAttemptAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "learner",
        "question",
        "selected_option",
        "is_correct",
        "created_at",
    )
    list_filter = ("is_correct",)
    search_fields = ("learner__user__username", "question__text")
    raw_id_fields = ("learner", "question", "selected_option")
    readonly_fields = ("created_at",)
