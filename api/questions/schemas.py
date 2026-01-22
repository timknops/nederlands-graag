from datetime import datetime
from typing import List, Optional

from ninja import Schema
from ninja.orm import ModelSchema

from .models import AnswerOption, Explanation, Question


class AnswerOptionOut(ModelSchema):
    class Meta:
        model = AnswerOption
        fields = ["id", "text", "order"]


class QuestionOut(ModelSchema):
    options: List[AnswerOptionOut] = []

    class Meta:
        model = Question
        fields = ["id", "text", "kind", "order", "is_active"]

    @staticmethod
    def resolve_options(obj: Question):
        if obj.kind != Question.Kind.MCQ:
            return []
        return list(obj.options.all().order_by("order"))


class ExplanationOut(ModelSchema):
    class Meta:
        model = Explanation
        fields = ["id", "title", "text", "order", "is_active"]


class LessonItemOut(Schema):
    id: int
    kind: str
    order: int
    title: Optional[str] = None
    text: str
    is_active: bool
    options: List[AnswerOptionOut] = []


class SubmitAnswerIn(Schema):
    selected_option_id: Optional[int] = None
    written_answer: Optional[str] = None


# Feedback about spelling issues in written answers
class SpellingIssueOut(Schema):
    offset: int  # where in the text the issue starts
    length: int
    message: str
    replacements: List[str]


class SubmitAnswerOut(Schema):
    is_correct: Optional[bool]
    correct_option_id: Optional[int] = None
    attempt_id: int

    # For writing questions
    spelling_feedback: Optional[List[SpellingIssueOut]] = None
    reference_text: Optional[str] = None


class LessonGradeOut(Schema):
    total_questions: int
    attempted: int
    correct: int
    percent: int


# Use a plain Schema for attempts so the response contains FK ids
class UserQuestionAttemptOut(Schema):
    id: int
    learner_id: int
    question_id: int
    selected_option_id: Optional[int]
    written_answer: Optional[str]
    is_correct: Optional[bool]
    created_at: datetime
