from enum import Enum
from typing import List, Optional, TypeVar

from django.db import models
from django.db.models import (
    Case,
    Count,
    F,
    IntegerField,
    Prefetch,
    Q,
    QuerySet,
    Value,
    When,
)
from django.http import HttpRequest
from django.shortcuts import get_object_or_404
from ninja import Router
from ninja.pagination import paginate
from users.models import LanguageLevel, Learner

from .models import Lesson, LessonProgress, Theme
from .schemas import (
    LessonSearchOut,
    ThemeWithCountOut,
    ThemeWithLessonsOut,
)


class ThemeSortOption(str, Enum):
    """Sorting options for curriculum themes."""

    MOST_PROGRESS = "most_progress"  # default: by percentage completed
    MOST_LESSONS = "most_lessons"
    LEAST_LESSONS = "least_lessons"
    ALPHABETICAL = "alphabetical"
    ALPHABETICAL_DESC = "alphabetical_desc"


curriculum_router = Router(tags=["curriculum"])

# Needed for type inference in filter_by_language_level and
# exclude_completed_lessons
_LessonQS = TypeVar("_LessonQS", bound=QuerySet[Lesson])


def _filter_by_language_level(
    qs: _LessonQS, language_level: LanguageLevel
) -> _LessonQS:
    return qs.filter(language_level=language_level)


def _exclude_completed_lessons(qs: _LessonQS, learner: Learner) -> _LessonQS:
    completed_lesson_ids = LessonProgress.objects.filter(
        learner=learner, completed=True
    ).values_list("lesson_id", flat=True)
    return qs.exclude(pk__in=completed_lesson_ids)


def _apply_theme_sort(
    qs: QuerySet[Theme], sort: ThemeSortOption
) -> QuerySet[Theme]:
    """Apply sorting to themes queryset."""
    if sort == ThemeSortOption.MOST_PROGRESS:
        return qs.annotate(
            progress_percentage=Case(
                When(total_lessons_count=0, then=Value(0)),
                default=(
                    100
                    * F("completed_lessons_count")
                    / F("total_lessons_count")
                ),
                output_field=IntegerField(),
            ),
        ).order_by("-progress_percentage", "order")

    sort_fields = {
        ThemeSortOption.MOST_LESSONS: ("-total_lessons_count", "order"),
        ThemeSortOption.LEAST_LESSONS: ("total_lessons_count", "order"),
        ThemeSortOption.ALPHABETICAL: ("title",),
        ThemeSortOption.ALPHABETICAL_DESC: ("-title",),
    }
    return qs.order_by(*sort_fields[sort])


@curriculum_router.get(
    "",
    response=List[ThemeWithCountOut],
    summary="Get curriculum overview",
)
@paginate()
def get_curriculum(
    request: HttpRequest,
    sort: ThemeSortOption = ThemeSortOption.MOST_PROGRESS,
    hide_completed: bool = False,
) -> QuerySet[Theme]:
    # TODO: Should come from auth
    learner = Learner.objects.first()

    qs = Theme.objects.filter(is_published=True).annotate(
        completed_lessons_count=Count(
            "lessons",
            filter=Q(lessons__is_published=True)
            & Q(
                lessons__progress__learner=learner,
                lessons__progress__completed=True,
            ),
            distinct=True,
        ),
        total_lessons_count=Count(
            "lessons", filter=Q(lessons__is_published=True), distinct=True
        ),
    )

    if hide_completed:
        qs = qs.exclude(completed_lessons_count=F("total_lessons_count"))

    return _apply_theme_sort(qs, sort)


@curriculum_router.get(
    "themes/{theme_id}/lessons",
    response=ThemeWithLessonsOut,
    summary="Get lessons for a specific theme",
)
def get_theme_lessons(request: HttpRequest, theme_id: int) -> Theme:
    # TODO: Should come from auth
    learner = Learner.objects.first()

    theme = get_object_or_404(
        Theme.objects.prefetch_related(
            Prefetch(
                "lessons",
                queryset=Lesson.objects.filter(is_published=True)
                .order_by("language_level", "order")
                .prefetch_related(
                    Prefetch(
                        "progress",
                        queryset=LessonProgress.objects.filter(
                            learner=learner
                        ),
                        to_attr="user_progress",
                    )
                ),
            )
        ),
        id=theme_id,
        is_published=True,
    )
    return theme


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
        lessons = _filter_by_language_level(lessons, language_level)
    if hide_completed:
        lessons = _exclude_completed_lessons(lessons, learner)

    return list(lessons)
