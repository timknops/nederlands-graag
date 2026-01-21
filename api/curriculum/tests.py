from django.test import TestCase
from ninja.testing import TestClient
from users.factories import LearnerFactory
from users.models import LanguageLevel

from .api import curriculum_router
from .factories import (
    LessonFactory,
    LessonProgressFactory,
    ThemeFactory,
)
from .models import Lesson, LessonProgress, Theme


class ThemeModelTests(TestCase):
    def test_str_returns_title(self) -> None:
        theme = ThemeFactory(title="Dutch Basics")
        self.assertEqual(str(theme), "Dutch Basics")

    def test_ordering_by_order_field(self) -> None:
        theme3 = ThemeFactory(order=3)
        theme1 = ThemeFactory(order=1)
        theme2 = ThemeFactory(order=2)

        themes = list(Theme.objects.all())
        self.assertEqual(themes, [theme1, theme2, theme3])

    def test_get_progress_without_prefetch_returns_zero(self) -> None:
        theme = ThemeFactory()
        self.assertEqual(theme.get_progress(), 0)

    def test_get_completed_without_prefetch_returns_false(self) -> None:
        theme = ThemeFactory()
        self.assertFalse(theme.get_completed())


class LessonModelTests(TestCase):
    def test_str_format(self) -> None:
        theme = ThemeFactory(title="Travel")
        lesson = LessonFactory(
            title="At the Airport",
            theme=theme,
            language_level=LanguageLevel.A1,
        )
        self.assertEqual(str(lesson), "At the Airport (Travel) - A1")

    def test_ordering_by_theme_and_order(self) -> None:
        theme1 = ThemeFactory(order=1)
        theme2 = ThemeFactory(order=2)

        lesson3 = LessonFactory(theme=theme2, order=1)
        lesson1 = LessonFactory(theme=theme1, order=1)
        lesson2 = LessonFactory(theme=theme1, order=2)

        lessons = list(Lesson.objects.all())
        self.assertEqual(lessons, [lesson1, lesson2, lesson3])

    def test_get_progress_without_prefetch_returns_zero(self) -> None:
        lesson = LessonFactory()
        self.assertEqual(lesson.get_progress(), 0)

    def test_get_completed_without_prefetch_returns_false(self) -> None:
        lesson = LessonFactory()
        self.assertFalse(lesson.get_completed())


class LessonProgressModelTests(TestCase):
    def test_str_format(self) -> None:
        lesson = LessonFactory(title="Greetings")
        progress = LessonProgressFactory(lesson=lesson)
        self.assertEqual(str(progress), "Progress for lesson: Greetings")

    def test_unique_together_constraint(self) -> None:
        learner = LearnerFactory()
        lesson = LessonFactory()
        LessonProgressFactory(learner=learner, lesson=lesson)

        with self.assertRaises(Exception):
            LessonProgressFactory(learner=learner, lesson=lesson)


class CurriculumAPITests(TestCase):
    def setUp(self) -> None:
        self.api_client = TestClient(curriculum_router)
        self.learner = LearnerFactory()
        self.session = {"active_role": "learner"}

    def test_get_curriculum_returns_published_themes(self) -> None:
        published = ThemeFactory(is_published=True)
        ThemeFactory(is_published=False)  # unpublished

        response = self.api_client.get("")
        self.assertEqual(response.status_code, 200)

        data = response.json()["items"]
        self.assertEqual(len(data), 1)
        self.assertEqual(data[0]["id"], published.id)

    def test_get_curriculum_includes_lessons(self) -> None:
        theme = ThemeFactory(is_published=True)
        lesson = LessonFactory(theme=theme, is_published=True)
        LessonFactory(theme=theme, is_published=False)  # unpublished

        response = self.api_client.get("")
        self.assertEqual(response.status_code, 200)

        data = response.json()["items"]
        self.assertEqual(len(data[0]["lessons"]), 1)
        self.assertEqual(data[0]["lessons"][0]["id"], lesson.id)

    def test_get_themes_returns_published_only(self) -> None:
        ThemeFactory(is_published=True)
        ThemeFactory(is_published=True)
        ThemeFactory(is_published=False)

        response = self.api_client.get("themes")
        self.assertEqual(response.status_code, 200)

        data = response.json()["items"]
        self.assertEqual(len(data), 2)

    def test_get_theme_lessons_returns_lessons_for_theme(self) -> None:
        theme = ThemeFactory(is_published=True)
        lesson1 = LessonFactory(theme=theme, is_published=True, order=1)
        lesson2 = LessonFactory(theme=theme, is_published=True, order=2)
        LessonFactory(is_published=True)  # different theme

        response = self.api_client.get(f"themes/{theme.id}/lessons")
        self.assertEqual(response.status_code, 200)

        data = response.json()["items"]
        self.assertEqual(len(data), 2)
        self.assertEqual(data[0]["id"], lesson1.id)
        self.assertEqual(data[1]["id"], lesson2.id)

    def test_get_theme_lessons_404_for_unpublished_theme(self) -> None:
        theme = ThemeFactory(is_published=False)
        response = self.api_client.get(f"themes/{theme.id}/lessons")
        self.assertEqual(response.status_code, 404)

    def test_search_lessons_by_title(self) -> None:
        theme = ThemeFactory(is_published=True)
        lesson = LessonFactory(
            theme=theme, title="Airport vocabulary", is_published=True
        )
        LessonFactory(theme=theme, title="Hotel booking", is_published=True)

        response = self.api_client.get(
            "lessons/search", query_params={"q": "airport"}
        )
        self.assertEqual(response.status_code, 200)

        data = response.json()["items"]
        self.assertEqual(len(data), 1)
        self.assertEqual(data[0]["id"], lesson.id)

    def test_search_lessons_by_description(self) -> None:
        theme = ThemeFactory(is_published=True)
        lesson = LessonFactory(
            theme=theme,
            title="Lesson 1",
            description="Learn to order stroopwafels",
            is_published=True,
        )
        LessonFactory(
            theme=theme,
            title="Lesson 2",
            description="Basic greetings",
            is_published=True,
        )

        response = self.api_client.get(
            "lessons/search", query_params={"q": "stroopwafels"}
        )
        self.assertEqual(response.status_code, 200)

        data = response.json()["items"]
        self.assertEqual(len(data), 1)
        self.assertEqual(data[0]["id"], lesson.id)

    def test_search_lessons_with_language_level_filter(self) -> None:
        theme = ThemeFactory(is_published=True)
        LessonFactory(
            theme=theme,
            title="Dutch basics",
            language_level=LanguageLevel.A1,
            is_published=True,
        )
        lesson_b1 = LessonFactory(
            theme=theme,
            title="Dutch advanced",
            language_level=LanguageLevel.B1,
            is_published=True,
        )

        response = self.api_client.get(
            "lessons/search",
            query_params={"q": "Dutch", "language_level": "B1"},
        )
        self.assertEqual(response.status_code, 200)

        data = response.json()["items"]
        self.assertEqual(len(data), 1)
        self.assertEqual(data[0]["id"], lesson_b1.id)

    def test_search_lessons_includes_theme_info(self) -> None:
        theme = ThemeFactory(title="Travel", is_published=True)
        LessonFactory(theme=theme, title="Train travel", is_published=True)

        response = self.api_client.get(
            "lessons/search", query_params={"q": "train"}
        )
        data = response.json()["items"]

        self.assertEqual(data[0]["theme"]["title"], "Travel")

    def test_search_lessons_hide_completed(self) -> None:
        theme = ThemeFactory(is_published=True)
        lesson = LessonFactory(
            theme=theme, title="Dutch greetings", is_published=True
        )
        completed_lesson = LessonFactory(
            theme=theme, title="Dutch farewells", is_published=True
        )
        LessonProgress.objects.create(
            learner=self.learner,
            lesson=completed_lesson,
            progress=100,
            completed=True,
        )

        response = self.api_client.get(
            "lessons/search",
            query_params={"q": "Dutch", "hide_completed": "true"},
        )
        self.assertEqual(response.status_code, 200)

        data = response.json()["items"]
        self.assertEqual(len(data), 1)
        self.assertEqual(data[0]["id"], lesson.id)

    def test_get_lesson_detail_includes_theme_and_progress(self) -> None:
        theme = ThemeFactory(title="Travel", is_published=True)
        lesson = LessonFactory(
            theme=theme,
            title="At the Airport",
            description="Airport basics",
            is_published=True,
        )
        LessonProgressFactory(
            learner=self.learner,
            lesson=lesson,
            progress=40,
            completed=False,
        )

        response = self.api_client.get(
            f"lessons/{lesson.id}",
            user=self.learner.user,
            session=self.session,
        )

        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["id"], lesson.id)
        self.assertEqual(data["title"], "At the Airport")
        self.assertEqual(data["description"], "Airport basics")
        self.assertEqual(data["theme"]["id"], theme.id)
        self.assertEqual(data["theme"]["title"], "Travel")
        self.assertEqual(data["progress"], 40)
        self.assertEqual(data["completed"], False)


class CurriculumWithProgressAPITests(TestCase):
    def setUp(self) -> None:
        self.api_client = TestClient(curriculum_router)
        self.learner = LearnerFactory()

    def test_get_curriculum_with_progress_returns_themes(self) -> None:
        theme = ThemeFactory(is_published=True)
        LessonFactory(theme=theme, is_published=True)

        response = self.api_client.get("with-progress")
        self.assertEqual(response.status_code, 200)

        data = response.json()["items"]
        self.assertEqual(len(data), 1)
        self.assertEqual(data[0]["id"], theme.id)

    def test_get_curriculum_with_progress_includes_progress_fields(
        self,
    ) -> None:
        theme = ThemeFactory(is_published=True)
        lesson = LessonFactory(theme=theme, is_published=True)
        LessonProgress.objects.create(
            learner=self.learner, lesson=lesson, progress=50, completed=False
        )

        response = self.api_client.get("with-progress")
        data = response.json()["items"]

        self.assertIn("progress", data[0])
        self.assertIn("completed", data[0])

    def test_filter_by_language_level(self) -> None:
        theme = ThemeFactory(is_published=True)
        LessonFactory(
            theme=theme, language_level=LanguageLevel.A1, is_published=True
        )
        LessonFactory(
            theme=theme, language_level=LanguageLevel.B2, is_published=True
        )

        response = self.api_client.get(
            "with-progress", query_params={"language_level": "A1"}
        )
        self.assertEqual(response.status_code, 200)

        data = response.json()["items"]
        lessons = data[0]["lessons"]
        self.assertEqual(len(lessons), 1)
        self.assertEqual(lessons[0]["language_level"], "A1")

    def test_hide_completed_filters_completed_lessons(self) -> None:
        theme = ThemeFactory(is_published=True)
        incomplete = LessonFactory(theme=theme, is_published=True, order=1)
        completed_lesson = LessonFactory(
            theme=theme, is_published=True, order=2
        )

        LessonProgress.objects.create(
            learner=self.learner,
            lesson=completed_lesson,
            progress=100,
            completed=True,
        )

        response = self.api_client.get(
            "with-progress", query_params={"hide_completed": "true"}
        )
        data = response.json()["items"]

        lessons = data[0]["lessons"]
        self.assertEqual(len(lessons), 1)
        self.assertEqual(lessons[0]["id"], incomplete.id)
