from typing import List, Optional
from datetime import datetime

from ninja import Schema
from ninja.orm import ModelSchema

from .models import Question, AnswerOption


class AnswerOptionOut(ModelSchema):
    class Meta:
        model = AnswerOption
        fields = ["id", "text", "order"]


class QuestionOut(ModelSchema):
    options: List[AnswerOptionOut] = []

    class Meta:
        model = Question
        fields = ["id", "text", "kind", "target_level", "order", "is_active"]

    @staticmethod
    def resolve_options(obj: Question) -> List[AnswerOption]:
        return list(obj.options.all().order_by("order"))


class SubmitAnswerIn(Schema):
    selected_option_id: Optional[int] = None


class SubmitAnswerOut(Schema):
    is_correct: bool
    correct_option_id: Optional[int] = None
    attempt_id: int


# Use a plain Schema for attempts so the response contains FK ids
class UserQuestionAttemptOut(Schema):
    id: int
    learner_id: int
    question_id: int
    selected_option_id: Optional[int]
    is_correct: bool
    created_at: datetime
