from django.contrib import admin

from .models import Teacher, TeacherPermission


@admin.register(Teacher)
class TeacherAdmin(admin.ModelAdmin):  # type: ignore[type-arg]
    list_display = (
        "id",
        "email",
        "user",
        "created_at",
        "updated_at",
    )
    list_filter = ("created_at", "updated_at")
    search_fields = ("email", "user__username")
    raw_id_fields = ("user",)
    date_hierarchy = "created_at"


@admin.register(TeacherPermission)
class TeacherPermissionAdmin(admin.ModelAdmin):  # type: ignore[type-arg]
    list_display = (
        "id",
        "teacher",
        "learner",
        "status",
        "created_at",
        "updated_at",
    )
    list_filter = ("status", "created_at", "updated_at")
    raw_id_fields = ("teacher", "learner")
    date_hierarchy = "created_at"
