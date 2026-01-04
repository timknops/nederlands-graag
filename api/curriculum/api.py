from typing import List, Optional, TypeVar

from django.db import models
from django.db.models import (
    Case,
    IntegerField,
    Prefetch,
    QuerySet,
    Value,
    When,
)
from django.http import HttpRequest
from django.shortcuts import get_object_or_404
from ninja import Router
from ninja.pagination import paginate
from users.models import LanguageLevel, Learner

from .models import (
    Lesson,
    LessonProgress,
    Theme,
    ThemeProgress,
    Question,
    AnswerOption,
    UserQuestionAttempt
    )

from .schemas import (
    LessonOut,
    LessonSearchOut,
    ThemeOut,
    ThemeWithLessonsOut,
    ThemeWithProgressOut,
    QuestionOut,
    CheckAnswerIn,
    CheckAnswerOut,
)

curriculum_router = Router(tags=["curriculum"])

# Needed for type inference in filter_by_language_level and
# exclude_completed_lessons
_LessonQS = TypeVar("_LessonQS", bound=QuerySet[Lesson])


def filter_by_language_level(
    qs: _LessonQS, language_level: LanguageLevel
) -> _LessonQS:
    return qs.filter(language_level=language_level)


def exclude_completed_lessons(qs: _LessonQS, learner: Learner) -> _LessonQS:
    completed_lesson_ids = LessonProgress.objects.filter(
        learner=learner, completed=True
    ).values_list("lesson_id", flat=True)
    return qs.exclude(pk__in=completed_lesson_ids)


@curriculum_router.get(
    "",
    response=List[ThemeWithLessonsOut],
    summary="Get curriculum overview",
)
@paginate()
def get_curriculum(request: HttpRequest) -> List[ThemeWithLessonsOut]:
    themes = Theme.objects.filter(is_published=True).prefetch_related(
        Prefetch("lessons", queryset=Lesson.objects.filter(is_published=True))
    )
    return list(themes)


@curriculum_router.get(
    "with-progress",
    response=List[ThemeWithProgressOut],
    summary="Get curriculum overview with user progress",
)
@paginate()
def get_curriculum_with_progress(
    request: HttpRequest,
    language_level: Optional[LanguageLevel] = None,
    hide_completed: bool = False,
) -> List[ThemeWithProgressOut]:
    # TODO: Should come from auth
    learner = Learner.objects.first()

    lessons_qs = Lesson.objects.filter(is_published=True)
    if language_level:
        lessons_qs = filter_by_language_level(lessons_qs, language_level)
    if hide_completed:
        lessons_qs = exclude_completed_lessons(lessons_qs, learner)

    lessons_qs = (
        lessons_qs.prefetch_related(
            Prefetch(
                "progress",
                queryset=LessonProgress.objects.filter(learner=learner),
                to_attr="user_progress",
            )
        )
        .annotate(
            sort_order=Case(
                When(
                    pk__in=LessonProgress.objects.filter(
                        learner=learner, completed=True
                    ).values("lesson_id"),
                    then=Value(0),
                ),
                When(
                    pk__in=LessonProgress.objects.filter(
                        learner=learner, progress__gt=0
                    ).values("lesson_id"),
                    then=Value(1),
                ),
                default=Value(2),
                output_field=IntegerField(),
            )
        )
        .order_by("sort_order", "order")
    )

    themes = Theme.objects.filter(is_published=True).prefetch_related(
        Prefetch(
            "progress",
            queryset=ThemeProgress.objects.filter(learner=learner),
            to_attr="user_progress",
        ),
        Prefetch("lessons", queryset=lessons_qs),
    )

    return list(themes)


@curriculum_router.get(
    "themes",
    response=List[ThemeOut],
    summary="Get all themes",
)
@paginate()
def get_themes(request: HttpRequest) -> QuerySet[Theme]:
    return Theme.objects.filter(is_published=True)


@curriculum_router.get(
    "themes/{theme_id}/lessons",
    response=List[LessonOut],
    summary="Get lessons for a specific theme",
)
@paginate()
def get_theme_lessons(request: HttpRequest, theme_id: int) -> QuerySet[Lesson]:
    theme = get_object_or_404(Theme, id=theme_id, is_published=True)
    return theme.lessons.filter(is_published=True)


@curriculum_router.get(
    "lessons/search",
    response=List[LessonSearchOut],
    summary="Search lessons by title or description",
)
@paginate()
def search_lessons(
    request: HttpRequest,
    q: str,
    language_level: Optional[LanguageLevel] = None,
    hide_completed: bool = False,
) -> List[LessonSearchOut]:
    # TODO: Should come from auth
    learner = Learner.objects.first()

    q = q.strip()

    lessons = (
        Lesson.objects.filter(is_published=True)
        .filter(
            models.Q(title__icontains=q) | models.Q(description__icontains=q)
        )
        .annotate(
            relevance=Case(
                When(title__icontains=q, then=Value(2)),
                When(description__icontains=q, then=Value(1)),
                default=Value(0),
                output_field=IntegerField(),
            )
        )
        .order_by("-relevance", "title")
        .select_related("theme")
        .prefetch_related(
            Prefetch(
                "progress",
                queryset=LessonProgress.objects.filter(learner=learner),
                to_attr="user_progress",
            )
        )
    )

    if language_level:
        lessons = filter_by_language_level(lessons, language_level)
    if hide_completed:
        lessons = exclude_completed_lessons(lessons, learner)

    return list(lessons)


# Get all questions for a lesson
@curriculum_router.get(
    "lessons/{lesson_id}/questions",
    response=List[QuestionOut],
    summary="Get all questions for a lesson (includes all answer options)",
)
def get_lesson_questions(request: HttpRequest, lesson_id: int):
    lesson = get_object_or_404(Lesson, id=lesson_id, is_published=True)

    questions = (
        lesson.questions
        .order_by("order")
        .prefetch_related("options")
    )

    return list(questions)


# Get next unanswered question for a lesson
@curriculum_router.get(
    "lessons/{lesson_id}/questions/next",
    response=Optional[QuestionOut],
    summary="Get the next unanswered question for the user (404 if none left)",
)
def get_next_question(request: HttpRequest, lesson_id: int):
    learner = Learner.objects.first()  # TODO: use auth later

    lesson = get_object_or_404(Lesson, id=lesson_id, is_published=True)

    # All questions for this lesson
    questions = lesson.questions.order_by("order")

    # IDs of questions user already completed
    answered_ids = UserQuestionAttempt.objects.filter(
        learner=learner,
        question__lesson=lesson,
    ).values_list("question_id", flat=True)

    # Find first unanswered question
    next_question = questions.exclude(id__in=answered_ids).first()

    if not next_question:
        raise HttpError(404, "No unanswered questions left")

    return next_question


# Submit, check and record answer for a question and return whether correct
@curriculum_router.post(
    "questions/{question_id}/answer",
    response=CheckAnswerOut,
    summary="Submit an answer to a question and check if it is correct",
)
def answer_question(
    request: HttpRequest,
    question_id: int,
    data: CheckAnswerIn,
):
    learner = Learner.objects.first()  # TODO: use auth later

    question = get_object_or_404(Question, id=question_id)
    selected = get_object_or_404(AnswerOption, id=data.selected_option_id)

    # Check if learner already answered this question
    if UserQuestionAttempt.objects.filter(
        learner=learner,
        question=question
    ).exists():
        raise HttpError(400, "You have already answered this question")

    if selected.question_id != question.id:
        raise HttpError(400, "Answer option does not belong to this question")

    correct_option = question.options.filter(is_correct=True).first()
    is_correct = selected.is_correct

    # Record atttempt
    UserQuestionAttempt.objects.create(
        learner=learner,
        question=question,
        selected_option=selected,
        is_correct=is_correct,
    )

    return CheckAnswerOut(
        correct=is_correct,
        correct_option_id=correct_option.id if correct_option else None,
    )
