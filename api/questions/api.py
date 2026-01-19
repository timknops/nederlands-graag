from typing import List, cast

from curriculum.models import Lesson
from django.db import IntegrityError
from django.db.models import QuerySet
from django.http import HttpRequest
from django.shortcuts import get_object_or_404
from ninja import Router
from ninja.errors import HttpError
from users.models import Learner

from .models import Question, UserQuestionAttempt
from .question_types.registry import QUESTION_TYPES
from .schemas import QuestionOut, SubmitAnswerIn, SubmitAnswerOut

questions_router = Router(tags=["questions"])


def _get_learner(request: HttpRequest) -> Learner:
    """Resolve a learner from the authenticated request user"""
    user = getattr(request, "user", None)
    if not user or not getattr(user, "is_authenticated", False):
        raise HttpError(401, "Authentication required")

    try:
        learner = cast(Learner, user.learner)
    except AttributeError:
        raise HttpError(401, "Authentication required")
    except Learner.DoesNotExist:
        raise HttpError(404, "Learner not found")

    return learner


@questions_router.get(
    "lesson/{lesson_id}/next",
    response=QuestionOut,
    summary="Next question learner hasn't answered (any attempt excluded)",
)
def get_next_unanswered(
    request: HttpRequest,
    lesson_id: int,
) -> Question:
    """Return the next question that has not been answered yet."""
    learner = _get_learner(request)
    lesson = get_object_or_404(Lesson, id=lesson_id)

    attempted_ids = UserQuestionAttempt.objects.filter(
        learner=learner
    ).values_list("question_id", flat=True)

    q = (
        Question.objects.filter(lesson=lesson, is_active=True)
        .exclude(pk__in=attempted_ids)
        .order_by("order")
        .prefetch_related("options")
        .first()
    )

    if not q:
        raise HttpError(404, "No available questions for this learner/lesson")

    return q


@questions_router.get(
    "lesson/{lesson_id}",
    response=List[QuestionOut],
    summary="List all questions for a lesson",
)
def list_lesson_questions(
    request: HttpRequest,
    lesson_id: int,
) -> QuerySet[Question]:
    """List all questions in a lesson, ordered, with options included."""
    _get_learner(request)  # auth check
    lesson = get_object_or_404(Lesson, id=lesson_id)

    return (
        Question.objects.filter(lesson=lesson)
        .order_by("order")
        .prefetch_related("options")
    )


@questions_router.post(
    "{question_id}/submit",
    response=SubmitAnswerOut,
    summary="Submit an answer and record UserQuestionAttempt",
)
def submit_answer(
    request: HttpRequest,
    question_id: int,
    payload: SubmitAnswerIn,
) -> SubmitAnswerOut:
    """Record an attempt and return whether it was correct."""
    learner = _get_learner(request)
    question = get_object_or_404(Question, id=question_id)

    # Find question_types for this question type
    question_types = QUESTION_TYPES.get(cast(Question.Kind, question.kind))
    if not question_types:
        raise HttpError(400, "Unsupported question type")

    # Let question_types validate input
    question_types.validate(question=question, payload=payload)

    # Let question_types process and grade answer
    result = question_types.handle(question=question, payload=payload)

    # Record attempt
    try:
        attempt = UserQuestionAttempt.objects.create(
            learner=learner,
            question=question,
            selected_option=result.get("selected_option"),
            written_answer=result.get("written_answer"),
            is_correct=result.get("is_correct"),
        )
    except IntegrityError:
        # Another attempt for this learner/question already exists
        raise HttpError(409, "Question already attempted")

    return SubmitAnswerOut(
        attempt_id=attempt.id,
        is_correct=result.get("is_correct"),
        correct_option_id=result.get("correct_option_id"),
        spelling_feedback=result.get("spelling_feedback"),
        reference_text=result.get("reference_text"),
    )
