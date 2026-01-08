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
    Exercise,
    ExerciseProgress,
    Lesson,
    LessonProgress,
    Theme,
    ThemeProgress,
)
from .schemas import (
    LessonDetailOut,
    LessonOut,
    LessonSearchOut,
    ThemeOut,
    ThemeWithLessonsOut,
    ThemeWithProgressOut,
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
    "lessons/{lesson_id}",
    response=LessonDetailOut,
    summary="Get a single lesson with exercises and progress",
)
def get_lesson_detail(request: HttpRequest, lesson_id: int) -> Lesson:
    # TODO: Should come from auth
    # learner = Learner.objects.first()
    learner = request.user.learner if request.user.is_authenticated else None

    lesson_qs = (
        Lesson.objects.filter(is_published=True)
        .select_related("theme")
        .prefetch_related(
            Prefetch(
                "progress",
                queryset=LessonProgress.objects.filter(learner=learner),
                to_attr="user_progress",
            ),
            Prefetch(
                "exercises",
                queryset=Exercise.objects.filter(is_published=True)
                .prefetch_related(
                    Prefetch(
                        "progress",
                        queryset=ExerciseProgress.objects.filter(
                            learner=learner
                        ),
                        to_attr="user_progress",
                    )
                )
                .order_by("order"),
            ),
        )
    )

    return get_object_or_404(lesson_qs, id=lesson_id)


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
