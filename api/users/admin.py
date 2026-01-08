from django.contrib import admin

from .models import Learner, Permission, User


@admin.register(User)
class UserAdmin(admin.ModelAdmin):  # type: ignore[type-arg]
    list_display = (
        "id",
        "username",
        "email",
        "role",
        "interface_language",
        "native_language",
        "created_at",
        "updated_at",
    )
    list_filter = (
        "role",
        "interface_language",
        "native_language",
        "last_login",
        "is_superuser",
        "is_staff",
        "is_active",
        "date_joined",
        "created_at",
        "updated_at",
    )
    raw_id_fields = ("groups", "user_permissions")
    date_hierarchy = "created_at"


@admin.register(Learner)
class LearnerAdmin(admin.ModelAdmin):  # type: ignore[type-arg]
    list_display = (
        "id",
        "user",
        "language_level",
        "learning_goals",
        "created_at",
        "updated_at",
    )
    list_filter = ("user", "created_at", "updated_at")
    date_hierarchy = "created_at"


@admin.register(Permission)
class PermissionAdmin(admin.ModelAdmin):  # type: ignore[type-arg]
    list_display = (
        "id",
        "learner",
        "permission_granted",
        "teacher_emails",
    )
    list_filter = ("permission_granted",)
