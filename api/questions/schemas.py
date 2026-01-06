from typing import List, Optional
from datetime import datetime

from ninja import Schema


class AnswerOptionOut(Schema):
    id: int
    text: str
    order: int


class QuestionOut(Schema):
    id: int
    text: str
    kind: str
    target_level: str
    order: int
    is_active: bool
    options: List[AnswerOptionOut] = []


class SubmitAnswerIn(Schema):
    selected_option_id: Optional[int] = None


class SubmitAnswerOut(Schema):
    is_correct: bool
    correct_option_id: Optional[int] = None
    attempt_id: int


class UserQuestionAttemptOut(Schema):
    id: int
    learner_id: int
    question_id: int
    selected_option_id: Optional[int]
    is_correct: bool
    created_at: datetime
