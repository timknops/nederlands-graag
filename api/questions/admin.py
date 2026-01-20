# type: ignore
from django.contrib import admin

from .models import AnswerOption, Question, UserQuestionAttempt, WritingPrompt


class AnswerOptionInline(admin.TabularInline):
    model = AnswerOption
    extra = 0
    fields = ("text", "is_correct", "order")
    ordering = ("order",)


class WritingPromptInline(admin.StackedInline):
    model = WritingPrompt
    extra = 0
    fields = ("reference_text",)


@admin.register(Question)
class QuestionAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "lesson",
        "order",
        "short_text",
        "kind",
        "is_active",
    )
    list_filter = ("is_active", "kind")
    search_fields = ("text",)
    ordering = ("lesson", "order")
    raw_id_fields = ("lesson",)

    # Return the inlines dynamically based on Question.kind.
    def get_inlines(self, request, obj=None):
        if obj is None:
            # When creating a new question, no inlines yet
            return []

        if obj.kind == Question.Kind.MCQ:
            return [AnswerOptionInline]

        if obj.kind == Question.Kind.WRITING:
            return [WritingPromptInline]

        return []

    def short_text(self, obj):
        return obj.text[:80]

    short_text.short_description = "text"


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
