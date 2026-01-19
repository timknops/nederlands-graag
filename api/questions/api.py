from typing import List, cast

from curriculum.models import Lesson
from django.db import IntegrityError
from django.db.models import QuerySet
from django.http import HttpRequest
from django.shortcuts import get_object_or_404
from ninja import Router
from ninja.errors import HttpError
from users.models import Learner

from .models import AnswerOption, Question, UserQuestionAttempt
from .schemas import (
    LessonGradeOut,
    QuestionOut,
    SubmitAnswerIn,
    SubmitAnswerOut,
)

questions_router = Router(tags=["questions"])


def _get_learner(request: HttpRequest) -> Learner:
    """Resolve a learner from the authenticated request user."""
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


@questions_router.get(
    "lesson/{lesson_id}/grade",
    response=LessonGradeOut,
    summary="Get learner grade for a lesson",
)
def lesson_grade(request: HttpRequest, lesson_id: int) -> LessonGradeOut:
    learner = _get_learner(request)
    lesson = get_object_or_404(Lesson, id=lesson_id)

    total_questions = Question.objects.filter(
        lesson=lesson, is_active=True
    ).count()

    # Learner's attempts for questions in this lesson
    attempts_qs = UserQuestionAttempt.objects.filter(
        learner=learner, question__lesson=lesson
    )

    attempted = attempts_qs.count()
    correct = attempts_qs.filter(is_correct=True).count()

    percent = (
        round((correct / total_questions) * 100) if total_questions else 0
    )

    return LessonGradeOut(
        total_questions=total_questions,
        attempted=attempted,
        correct=correct,
        percent=percent,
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

    try:
        attempt = UserQuestionAttempt.objects.create(
            learner=learner,
            question=question,
            selected_option=selected_option,
            is_correct=is_correct,
        )
    except IntegrityError:
        # Another attempt for this learner/question already exists
        raise HttpError(409, "Question already attempted")

    return SubmitAnswerOut(
        is_correct=is_correct,
        correct_option_id=correct_option_id,
        attempt_id=attempt.id,
    )
