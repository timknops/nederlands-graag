from typing import Any, Dict, List

from django.db import transaction
from django.shortcuts import get_object_or_404
from ninja import Router
from ninja.errors import HttpError
from django.http import HttpRequest

from curriculum.models import Lesson
from users.models import Learner

from .models import (
    Question,
    AnswerOption,
    UserQuestionAttempt,
)
from .schemas import QuestionOut, SubmitAnswerIn, SubmitAnswerOut

questions_router = Router(tags=["questions"])


def _get_learner(request: HttpRequest) -> Learner:
    """Resolve a learner from the authenticated request user."""
    user = getattr(request, "user", None)
    if not user or not getattr(user, "is_authenticated", False):
        raise HttpError(401, "Authentication required")

    try:
        learner = user.learner
    except AttributeError:
        raise HttpError(401, "Authentication required")
    except Learner.DoesNotExist:
        raise HttpError(404, "Learner not found")

    return learner


def _serialize_question(
    q: Question, include_options: bool = True
) -> Dict[str, Any]:
    """Return a JSON-serializable dict for a Question instance."""
    data: Dict[str, Any] = {
        "id": q.id,
        "text": q.text,
        "kind": q.kind,
        "target_level": q.target_level,
        "order": q.order,
        "is_active": q.is_active,
    }
    if include_options:
        opts = q.options.all().order_by("order")
        data["options"] = [
            {"id": o.id, "text": o.text, "order": o.order} for o in opts
        ]
    return data


@questions_router.get(
    "lesson/{lesson_id}/next",
    response=QuestionOut,
    summary="Next question learner hasn't answered (any attempt excluded)",
)
def get_next_unanswered(request: HttpRequest, lesson_id: int):
    """Return the next question that has not been answered yet."""
    learner = _get_learner(request)
    lesson = get_object_or_404(Lesson, id=lesson_id)

    attempted_ids = (
        UserQuestionAttempt.objects.filter(learner=learner)
        .values_list("question_id", flat=True)
    )

    q = (
        Question.objects.filter(lesson=lesson, is_active=True)
        .exclude(pk__in=attempted_ids)
        .order_by("order")
        .prefetch_related("options")
        .first()
    )
    if not q:
        raise HttpError(404, "No available questions for this learner/lesson")
    return _serialize_question(q)


@questions_router.get(
    "lesson/{lesson_id}",
    response=List[QuestionOut],
    summary="List all questions for a lesson",
)
def list_lesson_questions(request: HttpRequest, lesson_id: int):
    """List all questions in a lesson, ordered, with options included."""
    _get_learner(request)  # Replace later with auth
    lesson = get_object_or_404(Lesson, id=lesson_id)

    qs = (
        Question.objects.filter(lesson=lesson)
        .order_by("order")
        .prefetch_related("options")
    )
    return [_serialize_question(q) for q in qs]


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

    selected_option = None
    if payload.selected_option_id is not None:
        selected_option = get_object_or_404(
            AnswerOption, id=payload.selected_option_id
        )
        if selected_option.question_id != question.id:
            raise HttpError(400, "Selected option does not belong to question")

    correct_opt = question.options.filter(is_correct=True).first()
    correct_option_id = correct_opt.id if correct_opt else None
    is_correct = bool(selected_option and selected_option.is_correct)

    with transaction.atomic():
        attempt = UserQuestionAttempt.objects.create(
            learner=learner,
            question=question,
            selected_option=selected_option,
            is_correct=is_correct,
        )

    return {
        "is_correct": is_correct,
        "correct_option_id": correct_option_id,
        "attempt_id": attempt.id,
    }