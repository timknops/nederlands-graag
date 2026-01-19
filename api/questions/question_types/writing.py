import re
from typing import Any, Dict

import language_tool_python
from ninja.errors import HttpError

from ..models import Question
from ..schemas import SpellingIssueOut, SubmitAnswerIn
from .base import QuestionHandler

spell_tool = language_tool_python.LanguageTool("nl-NL")


def normalize(text: str) -> str:
    text = text.lower().strip()
    text = re.sub(r"[^\w\s]", "", text)
    text = re.sub(r"\s+", " ", text)
    return text


class WritingHandler(QuestionHandler):
    """
    Writing question with simple grading with LanguageTool.

    - Requires written_answer
    - Uses LanguageTool for spelling & punctuation feedback
    - Compares written answer to correct answer after normalization
    """

    def validate(self, *, question: Question, payload: SubmitAnswerIn) -> None:
        if not payload.written_answer:
            raise HttpError(400, "written_answer is required")

    def handle(
        self, *, question: Question, payload: SubmitAnswerIn
    ) -> Dict[str, Any]:
        written_answer = payload.written_answer

        # spelling feedback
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
