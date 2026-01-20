from ..models import Question
from .mcq import MCQHandler
from .writing import WritingHandler

QUESTION_TYPES = {
    Question.Kind.MCQ: MCQHandler(),
    Question.Kind.WRITING: WritingHandler(),
}
