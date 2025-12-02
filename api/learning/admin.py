from django.contrib import admin

from .models import Lesson, LessonProgress, Theme, ThemeProgress

admin.site.register(Theme)
admin.site.register(Lesson)
admin.site.register(ThemeProgress)
admin.site.register(LessonProgress)
