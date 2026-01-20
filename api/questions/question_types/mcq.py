from typing import Any, Dict

from django.shortcuts import get_object_or_404
from ninja.errors import HttpError

from ..models import AnswerOption, Question
from ..schemas import SubmitAnswerIn
from .base import QuestionHandler


class MCQHandler(QuestionHandler):
    def validate(self, *, question: Question, payload: SubmitAnswerIn) -> None:
        if payload.selected_option_id is None:
            raise HttpError(400, "selected_option_id is required")

    def handle(
        self, *, question: Question, payload: SubmitAnswerIn
    ) -> Dict[str, Any]:
        selected_option = get_object_or_404(
            AnswerOption, id=payload.selected_option_id
        )

        if selected_option.question_id != question.id:
            raise HttpError(400, "Selected option does not belong to question")

        correct_option = question.options.filter(is_correct=True).first()

        return {
            "selected_option": selected_option,
            "written_answer": None,
            "is_correct": bool(selected_option.is_correct),
            "correct_option_id": correct_option.id if correct_option else None,
            "spelling_feedback": None,
            "reference_text": None,
        }
