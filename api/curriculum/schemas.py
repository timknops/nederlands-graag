from typing import List

from curriculum.models import (
    Lesson,
    Theme,
)
from ninja import ModelSchema

LESSON_PREVIEW_LIMIT = 30


class LessonOut(ModelSchema):
    class Meta:
        model = Lesson
        fields = ["id", "title", "description", "language_level"]


class ThemeOut(ModelSchema):
    class Meta:
        model = Theme
        fields = ["id", "title", "description"]


class ThemeWithLessonsOut(ThemeOut):
    lessons: List[LessonOut]

    @staticmethod
    def resolve_lessons(obj: Theme) -> List[Lesson]:
        return list(obj.lessons.all()[:LESSON_PREVIEW_LIMIT])


class LessonWithProgressOut(LessonOut):
    progress: int
    completed: bool

    @staticmethod
    def resolve_progress(obj: Lesson) -> int:
        return obj.get_progress()

    @staticmethod
    def resolve_completed(obj: Lesson) -> bool:
        return obj.get_completed()


class LessonSearchOut(LessonOut):
    theme: ThemeOut
    progress: int
    completed: bool

    @staticmethod
    def resolve_progress(obj: Lesson) -> int:
        return obj.get_progress()

    @staticmethod
    def resolve_completed(obj: Lesson) -> bool:
        return obj.get_completed()


class ThemeWithProgressOut(ThemeOut):
    progress: int
    completed: bool
    lessons: List[LessonWithProgressOut]

    @staticmethod
    def resolve_progress(obj: Theme) -> int:
        return obj.get_progress()

    @staticmethod
    def resolve_completed(obj: Theme) -> bool:
        return obj.get_completed()

    @staticmethod
    def resolve_lessons(obj: Theme) -> List[Lesson]:
        return list(obj.lessons.all()[:LESSON_PREVIEW_LIMIT])


class LessonDetailOut(LessonOut):
    theme: ThemeOut
    progress: int
    completed: bool

    @staticmethod
    def resolve_progress(obj: Lesson) -> int:
        return obj.get_progress()

    @staticmethod
    def resolve_completed(obj: Lesson) -> bool:
        return obj.get_completed()
