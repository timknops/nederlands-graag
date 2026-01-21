from typing import List

from curriculum.models import LessonProgress
from django.http import HttpRequest
from ninja import Router
from ninja.errors import HttpError
from questions.models import Question, UserQuestionAttempt
from users.auth import SessionAuthTeacher
from users.models import User

from .models import (
    PermissionStatus,
    Teacher,
    TeacherFeedback,
    TeacherPermission,
)
from .permissions import get_permitted_learner
from .schemas import (
    AttemptFeedbackOut,
    AttemptReviewOut,
    FeedbackBatchIn,
    FeedbackBatchOut,
    FeedbackOut,
    LearnerSummaryOut,
    LessonProgressOut,
    LessonReviewOut,
)

teaching_router = Router(tags=["teaching"], auth=SessionAuthTeacher())


@teaching_router.get("/learners", response=List[LearnerSummaryOut])
def list_learners(request: HttpRequest) -> List[LearnerSummaryOut]:
    """List all learners the teacher has permission to view."""
    user: User = request.auth  # type: ignore[attr-defined]
    teacher: Teacher = user.teacher

    permissions = (
        TeacherPermission.objects.filter(
            teacher=teacher,
            status=PermissionStatus.GRANTED,
        )
        .select_related("learner", "learner__user")
        .order_by("learner__user__username")
    )

    return [
        LearnerSummaryOut(
            id=p.learner.user.id,
            username=p.learner.user.username,
            first_name=p.learner.user.first_name,
            last_name=p.learner.user.last_name,
            email=p.learner.user.email,
            language_level=p.learner.language_level,
            permission_status=p.status,
        )
        for p in permissions
    ]


@teaching_router.get(
    "/learners/{learner_id}/lessons", response=List[LessonProgressOut]
)
def list_learner_lessons(
    request: HttpRequest, learner_id: int
) -> List[LessonProgressOut]:
    """List all lesson progress for a specific learner."""
    user: User = request.auth  # type: ignore[attr-defined]
    teacher: Teacher = user.teacher

    learner = get_permitted_learner(teacher, learner_id)

    progress_records = (
        LessonProgress.objects.filter(learner=learner, completed=True)
        .select_related("lesson", "lesson__theme")
        .order_by("-completed_at")
    )

    lessons_with_feedback = set(
        TeacherFeedback.objects.filter(
            teacher=teacher,
            attempt__learner=learner,
        ).values_list("attempt__question__lesson_id", flat=True)
    )

    return [
        LessonProgressOut(
            lesson_id=p.lesson.id,
            lesson_title=p.lesson.title,
            theme_title=p.lesson.theme.title,
            language_level=p.lesson.language_level,
            progress=p.progress,
            completed=p.completed,
            completed_at=p.completed_at,
            has_feedback=p.lesson.id in lessons_with_feedback,
        )
        for p in progress_records
    ]


def _get_answer_display(attempt: UserQuestionAttempt) -> str:
    """Get a generic string representation of the learner's answer."""
    if attempt.question.kind == Question.Kind.MCQ:
        return (
            attempt.selected_option.text
            if attempt.selected_option
            else "No answer"
        )
    if attempt.question.kind == Question.Kind.WRITING:
        return attempt.written_answer or "No answer"
    return "Unknown answer type"


def _get_correct_answer_display(question: Question) -> str:
    """Get a generic string representation of the correct answer."""
    if question.kind == Question.Kind.MCQ:
        correct_option = question.options.filter(is_correct=True).first()
        return correct_option.text if correct_option else "No correct answer"
    if question.kind == Question.Kind.WRITING:
        if hasattr(question, "writing_prompt") and question.writing_prompt:
            return (
                question.writing_prompt.reference_text or "No reference text"
            )
        return "No reference text"
    return "Unknown answer type"


@teaching_router.get(
    "/learners/{learner_id}/lessons/{lesson_id}/review",
    response=LessonReviewOut,
)
def get_lesson_review(
    request: HttpRequest, learner_id: int, lesson_id: int
) -> LessonReviewOut:
    """Get full lesson review with all attempts for teacher feedback."""
    user: User = request.auth  # type: ignore[attr-defined]
    teacher: Teacher = user.teacher

    learner = get_permitted_learner(teacher, learner_id)

    progress = LessonProgress.objects.filter(
        learner=learner, lesson_id=lesson_id
    ).first()

    if not progress:
        raise HttpError(404, "No progress found for this lesson")

    attempts = (
        UserQuestionAttempt.objects.filter(
            learner=learner, question__lesson_id=lesson_id
        )
        .select_related(
            "question",
            "selected_option",
            "teacher_feedback",
            "question__writing_prompt",
        )
        .prefetch_related("question__options")
        .order_by("question__order")
    )

    attempt_reviews = []
    for attempt in attempts:
        feedback_out = None
        if hasattr(attempt, "teacher_feedback"):
            try:
                fb = attempt.teacher_feedback
                feedback_out = AttemptFeedbackOut(
                    feedback_text=fb.feedback_text,
                    created_at=fb.created_at,
                    updated_at=fb.updated_at,
                )
            except TeacherFeedback.DoesNotExist:
                pass

        attempt_reviews.append(
            AttemptReviewOut(
                attempt_id=attempt.id,
                question_id=attempt.question.id,
                question_text=attempt.question.text,
                question_kind=attempt.question.kind,
                answer_display=_get_answer_display(attempt),
                correct_answer_display=_get_correct_answer_display(
                    attempt.question
                ),
                is_correct=attempt.is_correct,
                answered_at=attempt.created_at,
                feedback=feedback_out,
            )
        )

    return LessonReviewOut(
        lesson_id=lesson_id,
        lesson_title=progress.lesson.title,
        learner_id=learner.user.id,
        learner_username=learner.user.username,
        progress=progress.progress,
        completed=progress.completed,
        attempts=attempt_reviews,
    )


@teaching_router.post(
    "/learners/{learner_id}/lessons/{lesson_id}/feedback",
    response=FeedbackBatchOut,
)
def submit_lesson_feedback(
    request: HttpRequest,
    learner_id: int,
    lesson_id: int,
    payload: FeedbackBatchIn,
) -> FeedbackBatchOut:
    """Submit feedback for multiple question attempts in a lesson."""
    user: User = request.auth  # type: ignore[attr-defined]
    teacher: Teacher = user.teacher

    learner = get_permitted_learner(teacher, learner_id)

    # Verify all attempts belong to this learner and lesson
    attempt_ids = [item.attempt_id for item in payload.feedback_items]
    valid_attempts = UserQuestionAttempt.objects.filter(
        id__in=attempt_ids,
        learner=learner,
        question__lesson_id=lesson_id,
    ).values_list("id", flat=True)

    valid_attempt_set = set(valid_attempts)
    for item in payload.feedback_items:
        if item.attempt_id not in valid_attempt_set:
            raise HttpError(
                400,
                f"Attempt {item.attempt_id} not found for this "
                "learner/lesson",
            )

    created_count = 0
    updated_count = 0
    feedback_results = []

    for item in payload.feedback_items:
        feedback, created = TeacherFeedback.objects.update_or_create(
            attempt_id=item.attempt_id,
            defaults={
                "teacher": teacher,
                "feedback_text": item.feedback_text,
            },
        )
        if created:
            created_count += 1
        else:
            updated_count += 1

        feedback_results.append(
            FeedbackOut(
                attempt_id=feedback.attempt_id,
                feedback_text=feedback.feedback_text,
                created_at=feedback.created_at,
                updated_at=feedback.updated_at,
            )
        )

    return FeedbackBatchOut(
        created_count=created_count,
        updated_count=updated_count,
        feedback=feedback_results,
    )
