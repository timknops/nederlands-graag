import re
from typing import Any, Dict

import language_tool_python
from ninja.errors import HttpError

from ..models import Question
from ..schemas import SpellingIssueOut, SubmitAnswerIn
from .base import QuestionHandler

spell_tool = language_tool_python.LanguageTool("nl-NL")


def normalize(text: str) -> str:
    """
    Normalize text for comparison:
    - lowercase
    - remove leading/trailing whitespace
    - remove punctuation
    - collapse multiple spaces to a single space
    """
    text = text.lower().strip()
    text = re.sub(r"[^\w\s]", "", text)
    text = re.sub(r"\s+", " ", text)
    return text


class WritingHandler(QuestionHandler):
    """
    Handler for writing questions with spelling feedback and basic grading.

    Responsibilities:
    - Ensure the client submits a written answer
    - Provide spelling & punctuation feedback using LanguageTool
    - Compare the submitted answer to the reference answer (normalized)
    - Return a result dict used by the submit endpoint:
      - selected_option: None (MCQ field placeholder)
      - written_answer: the user's submitted text
      - is_correct: True/False
      - correct_option_id: None (MCQ field placeholder)
      - spelling_feedback: list of detected spelling issues
      - reference_text: the correct answer text
    """

    def validate(self, *, question: Question, payload: SubmitAnswerIn) -> None:
        """
        Ensure the payload contains a written_answer.

        Raises HTTP 400 if no answer is provided.
        """
        if not payload.written_answer:
            raise HttpError(400, "written_answer is required")

    def handle(
        self, *, question: Question, payload: SubmitAnswerIn
    ) -> Dict[str, Any]:
        """
        Grade the writing submission and provide feedback.

        Steps:
        1. Extract the written_answer from the payload.
        2. Use LanguageTool to generate spelling & grammar feedback.
        3. Retrieve reference text from the question.
        4. Compare normalized user answer with reference text.
        5. Return a dictionary with all fields needed by the API endpoint.
        """
        written_answer = payload.written_answer

        # Generate spelling feedback using LanguageTool
        matches = spell_tool.check(written_answer)
        spelling_feedback = [
            SpellingIssueOut(
                offset=m.offset,
                length=m.error_length,
                message=m.message,
                replacements=m.replacements,
            )
            for m in matches
        ]

        # Get reference text from the question
        reference_text = (
            question.writing_prompt.reference_text
            if hasattr(question, "writing_prompt")
            else None
        )

        # Grade by comparing normalized texts with reference text
        is_correct = None
        if reference_text is not None:
            assert written_answer is not None
            is_correct = normalize(written_answer) == normalize(reference_text)

        return {
            "selected_option": None,
            "written_answer": written_answer,
            "is_correct": is_correct,
            "correct_option_id": None,
            "spelling_feedback": spelling_feedback,
            "reference_text": reference_text,
        }
