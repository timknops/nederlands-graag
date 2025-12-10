from typing import List, Optional

from ninja import ModelSchema, Schema

from curriculum.models import (
    Lesson,
    Theme,
    Question,
    AnswerOption,
    UserQuestionAttempt,
)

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


# Schema for question and answer options
class AnswerOptionOut(ModelSchema):
    class Meta:
        model = AnswerOption
        fields = ["id", "text", "order"]


class QuestionOut(ModelSchema):
    options: List[AnswerOptionOut]

    class Meta:
        model = Question
        fields = ["id", "text", "difficulty", "order"]

    @staticmethod
    def resolve_options(obj: Question):
        return list(obj.options.all())


# Schema for checking an answer
class CheckAnswerIn(Schema):
    selected_option_id: int


class CheckAnswerOut(Schema):
    correct: bool
    correct_option_id: Optional[int]


# User attempt output
class UserQuestionAttemptOut(ModelSchema):
    class Meta:
        model = UserQuestionAttempt
        fields = [
            "id", "question", "selected_option", "is_correct", "created_at"
        ]
