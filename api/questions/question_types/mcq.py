from typing import Any, Dict

from django.shortcuts import get_object_or_404
from ninja.errors import HttpError

from ..models import AnswerOption, Question
from ..schemas import SubmitAnswerIn
from .base import QuestionHandler

"""
MCQ question handler

This module implements the validation and grading logic for multiple-choice
questions (MCQ). It follows the QuestionHandler interface defined in
`question_types.base` so the central API code can call `validate()` and
`handle()` polymorphically for different question kinds.

Main responsibilities:
- Ensure a `selected_option_id` is provided by the client.
- Ensure the selected option belongs to the question.
- Return a result mapping that includes:
  - the selected AnswerOption instance (for recording an attempt),
  - whether the answer is correct,
  - the correct option id (if available),
  - placeholders for fields used by other handlers (`written_answer`,
    `spelling_feedback`, `reference_text`).
"""


class MCQHandler(QuestionHandler):
    def validate(self, *, question: Question, payload: SubmitAnswerIn) -> None:
        """
        Ensure the payload contains a selected_option_id.

        We raise HTTP 400 when the client omits the selected option.
        The top-level submit endpoint will map HttpError -> HTTP response code.
        """
        if payload.selected_option_id is None:
            raise HttpError(400, "selected_option_id is required")

    def handle(
        self, *, question: Question, payload: SubmitAnswerIn
    ) -> Dict[str, Any]:
        """
        Grade the MCQ submission and return a consistent result dict.

        Steps:
        - Resolve the AnswerOption instance (404 if not found).
        - Verify option belongs to the question (400 if mismatch).
        - Determine correct option (if present) and whether the selected
          option is correct.
        - Return a dict with keys used by the submit endpoint to create an
          attempt and to provide optional client feedback.
        """
        selected_option = get_object_or_404(
            AnswerOption, id=payload.selected_option_id
        )

        # Verify the selected option belongs to the question
        if selected_option.question_id != question.id:
            raise HttpError(400, "Selected option does not belong to question")

        # Determine the correct option (if any)
        correct_option = question.options.filter(is_correct=True).first()

        return {
            "selected_option": selected_option,
            "written_answer": None,
            "is_correct": bool(selected_option.is_correct),
            "correct_option_id": correct_option.id if correct_option else None,
            "spelling_feedback": None,
            "reference_text": None,
        }
