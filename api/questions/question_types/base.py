from abc import ABC, abstractmethod
from typing import Any, Dict

from ..models import Question
from ..schemas import SubmitAnswerIn


class QuestionHandler(ABC):
    """
    Base class for all question-type question_types.
    Each handler is responsible for:
    - validating payload
    - grading and processing the answer
    - returning a dictionary of values for attempt creation & response
    """

    @abstractmethod
    def validate(
        self, *, question: Question, payload: SubmitAnswerIn
    ) -> None: ...

    @abstractmethod
    def handle(
        self, *, question: Question, payload: SubmitAnswerIn
    ) -> Dict[str, Any]:
        """
        Returns a dict with any of:
        - selected_option
        - written_answer
        - is_correct
        - correct_option_id
        - spelling_feedback
        - reference_text
        """
        ...
