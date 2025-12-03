from typing import List

from curriculum.models import Lesson, Theme
from ninja import ModelSchema, Schema


class LessonOut(ModelSchema):
    class Meta:
        model = Lesson
        fields = ["id", "title", "description", "language_level"]


class ThemeOut(ModelSchema):
    class Meta:
        model = Theme
        fields = ["id", "title", "description"]


class ThemeWithLessonsOut(Schema):
    id: int
    title: str
    description: str
    lessons: List[LessonOut]
