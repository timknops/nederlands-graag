from enum import Enum
from typing import List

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
from users.auth import SessionAuthLearner
from users.models import User

from .models import Lesson, LessonProgress, Theme
from .schemas import (
    LessonDetailOut,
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


curriculum_router = Router(tags=["curriculum"], auth=SessionAuthLearner())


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
    user: User = request.auth  # type: ignore[attr-defined]
    qs = Theme.objects.filter(is_published=True).annotate(
        completed_lessons_count=Count(
            "lessons",
            filter=Q(lessons__is_published=True)
            & Q(
                lessons__progress__learner=user.learner,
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
    user: User = request.auth  # type: ignore[attr-defined]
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
                            learner=user.learner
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
    "lessons/{lesson_id}",
    response=LessonDetailOut,
    summary="Get a single lesson and it's details with progress",
)
def get_lesson_detail(request: HttpRequest, lesson_id: int) -> Lesson:
    user: User = request.auth  # type: ignore[attr-defined]
    learner = user.learner if user else None

    lesson_qs = (
        Lesson.objects.filter(is_published=True)
        .select_related("theme")
        .prefetch_related(
            Prefetch(
                "progress",
                queryset=LessonProgress.objects.filter(learner=learner),
                to_attr="user_progress",
            )
        )
    )

    return get_object_or_404(lesson_qs, id=lesson_id)


@curriculum_router.get(
    "themes/search",
    response=List[ThemeWithCountOut],
    summary="Search themes by title or description",
)
@paginate()
def search_themes(
    request: HttpRequest,
    q: str,
    sort: ThemeSortOption = ThemeSortOption.MOST_PROGRESS,
    hide_completed: bool = False,
) -> QuerySet[Theme]:
    user: User = request.auth  # type: ignore[attr-defined]
    q = q.strip()

    qs = (
        Theme.objects.filter(is_published=True)
        .filter(
            models.Q(title__icontains=q) | models.Q(description__icontains=q)
        )
        .annotate(
            completed_lessons_count=Count(
                "lessons",
                filter=Q(lessons__is_published=True)
                & Q(
                    lessons__progress__learner=user.learner,
                    lessons__progress__completed=True,
                ),
                distinct=True,
            ),
            total_lessons_count=Count(
                "lessons", filter=Q(lessons__is_published=True), distinct=True
            ),
        )
    )

    if hide_completed:
        qs = qs.exclude(completed_lessons_count=F("total_lessons_count"))

    return _apply_theme_sort(qs, sort)
