from django.http import HttpRequest
from ninja import Router

# TODO: Idk what to name this exactly yet.
themes_router = Router(tags=["themes"])
lessons_router = Router(tags=["lessons"])


@themes_router.get("")
def list_themes(request: HttpRequest) -> list[dict[str, object]]:
    return [{"id": 1, "title": "First Theme"}]


@lessons_router.get("")
def list_lessons(request: HttpRequest) -> list[dict[str, object]]:
    return [{"id": 1, "title": "First Lesson"}]
