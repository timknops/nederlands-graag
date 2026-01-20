from typing import List

from curriculum.models import Lesson, LessonProgress
from django.db import IntegrityError
from django.db.models import Max, QuerySet
from django.http import HttpRequest
from django.shortcuts import get_object_or_404
from django.utils import timezone
from ninja import Router
from ninja.errors import HttpError
from users.auth import SessionAuthLearner
from users.models import Learner, User

from .models import AnswerOption, Explanation, Question, UserQuestionAttempt
from .schemas import (
    AnswerOptionOut,
    LessonGradeOut,
    LessonItemOut,
    QuestionOut,
    SubmitAnswerIn,
    SubmitAnswerOut,
)

questions_router = Router(tags=["questions"], auth=SessionAuthLearner())


def _serialize_question(question: Question) -> LessonItemOut:
    return LessonItemOut(
        id=question.id,
        kind=question.kind,
        order=question.order,
        title=None,
        text=question.text,
        is_active=question.is_active,
        options=[
            AnswerOptionOut.from_orm(opt)
            for opt in question.options.all().order_by("order")
        ],
    )


def _serialize_explanation(explanation: Explanation) -> LessonItemOut:
    return LessonItemOut(
        id=explanation.id,
        kind="exp",
        order=explanation.order,
        title=explanation.title,
        text=explanation.text,
        is_active=explanation.is_active,
        options=[],
    )


def _get_ordered_items(lesson: Lesson) -> list[LessonItemOut]:
    questions = (
        Question.objects.filter(lesson=lesson, is_active=True)
        .prefetch_related("options")
        .order_by("order")
    )
    explanations = Explanation.objects.filter(
        lesson=lesson, is_active=True
    ).order_by("order")

    items = [_serialize_question(q) for q in questions]
    items += [_serialize_explanation(e) for e in explanations]
    return sorted(items, key=lambda item: item.order)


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
    user: User = request.auth  # type: ignore[attr-defined]
    learner: Learner = user.learner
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
    "lesson/{lesson_id}/items",
    response=List[LessonItemOut],
    summary="List ordered lesson items (questions and explanations)",
)
def list_lesson_items(
    request: HttpRequest,
    lesson_id: int,
) -> list[LessonItemOut]:
    lesson = get_object_or_404(Lesson, id=lesson_id)
    return _get_ordered_items(lesson)


@questions_router.get(
    "lesson/{lesson_id}/next-item",
    response=LessonItemOut,
    summary="Next lesson item after last answered question",
)
def get_next_item_after_last_answer(
    request: HttpRequest,
    lesson_id: int,
) -> LessonItemOut:
    user: User = request.auth  # type: ignore[attr-defined]
    learner: Learner = user.learner
    lesson = get_object_or_404(Lesson, id=lesson_id)

    last_order = (
        UserQuestionAttempt.objects.filter(
            learner=learner, question__lesson=lesson
        )
        .aggregate(max_order=Max("question__order"))
        .get("max_order")
    )

    for item in _get_ordered_items(lesson):
        if last_order is None or item.order > last_order:
            return item

    raise HttpError(404, "No available items for this learner/lesson")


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
    # Auth handled by router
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
    user: User = request.auth  # type: ignore[attr-defined]
    learner: Learner = user.learner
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
    user: User = request.auth  # type: ignore[attr-defined]
    learner: Learner = user.learner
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

    # Count only active questions in the lesson
    lesson = question.lesson
    total_questions = Question.objects.filter(
        lesson=lesson, is_active=True
    ).count()

    # Count learner attempts only for active questions in this lesson
    attempted = UserQuestionAttempt.objects.filter(
        learner=learner, question__lesson=lesson, question__is_active=True
    ).count()

    progress_percent = (
        round((attempted / total_questions) * 100) if total_questions else 0
    )
    completed = bool(total_questions and attempted >= total_questions)

    # Persist or update LessonProgress
    LessonProgress.objects.update_or_create(
        learner=learner,
        lesson=lesson,
        defaults={
            "progress": progress_percent,
            "completed": completed,
            "completed_at": timezone.now() if completed else None,
        },
    )
    # -------------------------------------
    return SubmitAnswerOut(
        is_correct=is_correct,
        correct_option_id=correct_option_id,
        attempt_id=attempt.id,
    )
