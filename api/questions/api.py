from typing import Dict, List, cast

from curriculum.models import Lesson, LessonProgress
from django.db import IntegrityError, transaction
from django.db.models import QuerySet
from django.http import HttpRequest
from django.shortcuts import get_object_or_404
from django.utils import timezone
from ninja import Router
from ninja.errors import HttpError
from users.auth import SessionAuthLearner
from users.models import Learner, User

from .models import Question, UserQuestionAttempt
from .question_types.registry import QUESTION_TYPES
from .schemas import (
    LessonGradeOut,
    QuestionOut,
    SubmitAnswerIn,
    SubmitAnswerOut,
)

# Router with session-based learner authentication injected
questions_router = Router(tags=["questions"], auth=SessionAuthLearner())


@questions_router.get(
    "lesson/{lesson_id}/next",
    response=QuestionOut,
    summary="Next question learner hasn't answered (any attempt excluded)",
)
def get_next_unanswered(
    request: HttpRequest,
    lesson_id: int,
) -> Question:
    """
    Return the next unanswered, active question for the learner in a lesson.

    Behavior:
    - Uses the authenticated learner from `request.auth`.
    - Excludes any questions the learner already has attempts for.
    - Returns 404 when no unanswered questions remain (used by the client
      to detect "lesson complete").
    """
    user: User = request.auth  # type: ignore[attr-defined]
    learner: Learner = user.learner
    lesson = get_object_or_404(Lesson, id=lesson_id)

    # Find question ids already attempted by learner. These will be excluded.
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
        # No more unanswered questions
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
    """
    Return all questions for a lesson (ordered) including options.

    This endpoint is primarily used by the frontend to render a progress
    bar / compute the current index.
    """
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
    """
    Compute a simple grade summary for the learner within a lesson.

    Returns:
    - total_questions: number of active questions in the lesson
    - attempted: number of attempts learner made for questions in this lesson
    - correct: number of attempts marked correct
    - percent: integer percent correct (0 if no questions)
    """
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
    """
    Record an attempt for a question and return grading/feedback.

    Flow:
    1. Resolve learner and question.
    2. Use the question-type registry to validate and grade the payload.
    3. Create a UserQuestionAttempt row. If an attempt for (learner,question)
       already exists the DB unique constraint triggers IntegrityError and we
       return HTTP 409 so clients can handle "already attempted".
    4. Recompute lesson progress (counts only active questions) and persist
       it to `LessonProgress` using `update_or_create`.
    """
    user: User = request.auth  # type: ignore[attr-defined]
    learner: Learner = user.learner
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

    return SubmitAnswerOut(
        attempt_id=attempt.id,
        is_correct=result.get("is_correct"),
        correct_option_id=result.get("correct_option_id"),
        spelling_feedback=result.get("spelling_feedback"),
        reference_text=result.get("reference_text"),
    )


@questions_router.post(
    "lesson/{lesson_id}/retake",
    summary=(
        "Allow learner to retake a lesson by clearing attempts and "
        "resetting progress"
    ),
)
def retake_lesson(request: HttpRequest, lesson_id: int) -> Dict[str, str]:
    """
    Allow a learner to retake a lesson.

    Implementation notes:
    - Deletes all UserQuestionAttempt rows for the learner+lesson.
    - Resets or creates a LessonProgress entry with zero progress and
      completed=False.
    - Wrapped in `transaction.atomic()` so the delete + reset are applied
      atomically and the DB cannot observe a partial state.
    - We intentionally delete attempts (rather than versioning) because
      preserving history is not required for the current product behavior.
    """
    user: User = request.auth  # type: ignore[attr-defined]
    learner: Learner = user.learner
    lesson = get_object_or_404(Lesson, id=lesson_id)

    with transaction.atomic():
        # Delete all attempts for learner in this lesson
        UserQuestionAttempt.objects.filter(
            learner=learner, question__lesson=lesson
        ).delete()

        # Reset or create LessonProgress to 0/not completed
        LessonProgress.objects.update_or_create(
            learner=learner,
            lesson=lesson,
            defaults={
                "progress": 0,
                "completed": False,
                "completed_at": None,
            },
        )

    return {"detail": "ok"}
