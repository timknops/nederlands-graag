from curriculum.models import Lesson, Theme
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


class ThemeWithCountOut(ThemeOut):
    completed_lessons_count: int
    lessons_count: int

    @staticmethod
    def resolve_lessons_count(obj: Theme) -> int:
        return getattr(obj, "total_lessons_count", 0)

    @staticmethod
    def resolve_completed_lessons_count(obj: Theme) -> int:
        return getattr(obj, "completed_lessons_count", 0)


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


class ThemeWithLessonsOut(ThemeOut):
    lessons: list[LessonWithProgressOut]

    @staticmethod
    def resolve_progress(obj: Theme) -> int:
        return obj.get_progress()

    @staticmethod
    def resolve_completed(obj: Theme) -> bool:
        return obj.get_completed()

    @staticmethod
    def resolve_lessons(obj: Theme) -> list[Lesson]:
        return obj.lessons.all()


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
