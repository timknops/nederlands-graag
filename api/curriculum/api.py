from typing import List, cast

from django.db.models import Prefetch, QuerySet
from django.http import HttpRequest
from django.shortcuts import get_object_or_404
from ninja import Router
from ninja.pagination import paginate

from .models import Lesson, Theme
from .schemas import LessonOut, ThemeOut, ThemeWithLessonsOut

curriculum_router = Router(tags=["curriculum"])

LESSON_PREVIEW_LIMIT = 5


@curriculum_router.get(
    "",
    response=List[ThemeWithLessonsOut],
    summary="Get curriculum overview",
    description=(
        "Get an overview of the curriculum with a preview "
        f"({LESSON_PREVIEW_LIMIT} lessons per theme) of each theme"
    ),
)
@paginate()
def get_curriculum(request: HttpRequest) -> List[ThemeWithLessonsOut]:
    themes = Theme.objects.filter(is_published=True).prefetch_related(
        Prefetch("lessons", queryset=Lesson.objects.filter(is_published=True))
    )
    return [
        ThemeWithLessonsOut(
            id=theme.id,
            title=theme.title,
            description=theme.description,
            lessons=cast(list[LessonOut], list(theme.lessons.all()[:5])),
        )
        for theme in themes
    ]


@curriculum_router.get(
    "themes",
    response=List[ThemeOut],
    summary="Get all themes",
)
@paginate()
def list_themes(request: HttpRequest) -> QuerySet[Theme]:
    return Theme.objects.filter(is_published=True)


@curriculum_router.get(
    "themes/{theme_id}/lessons",
    response=List[LessonOut],
    summary="Get lessons for a theme",
)
@paginate()
def get_theme_lessons(request: HttpRequest, theme_id: int) -> QuerySet[Lesson]:
    theme = get_object_or_404(Theme, id=theme_id, is_published=True)
    return theme.lessons.filter(is_published=True)
