from django.contrib import admin

from .models import AnswerOption, Question, UserQuestionAttempt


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
        "target_level",
        "is_active",
    )
    list_filter = ("target_level", "is_active")
    search_fields = ("text",)
    ordering = ("lesson", "order")
    inlines = (AnswerOptionInline,)
    raw_id_fields = ("lesson",)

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