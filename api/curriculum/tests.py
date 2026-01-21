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


class GetCurriculumAPITests(TestCase):
    """Tests for GET / endpoint (themes with counts)."""

    def setUp(self) -> None:
        self.api_client = TestClient(curriculum_router)
        self.learner = LearnerFactory()
        self.session = {"active_role": "learner"}

    def test_returns_published_themes(self) -> None:
        published = ThemeFactory(is_published=True)
        ThemeFactory(is_published=False)  # unpublished

        response = self.api_client.get(
            "", user=self.learner.user, session=self.session
        )
        self.assertEqual(response.status_code, 200)

        data = response.json()["items"]
        self.assertEqual(len(data), 1)
        self.assertEqual(data[0]["id"], published.id)

    def test_includes_lesson_counts(self) -> None:
        theme = ThemeFactory(is_published=True)
        LessonFactory(theme=theme, is_published=True)
        LessonFactory(theme=theme, is_published=True)
        LessonFactory(theme=theme, is_published=False)  # unpublished

        response = self.api_client.get(
            "", user=self.learner.user, session=self.session
        )
        self.assertEqual(response.status_code, 200)

        data = response.json()["items"]
        self.assertEqual(data[0]["lessons_count"], 2)
        self.assertEqual(data[0]["completed_lessons_count"], 0)

    def test_includes_completed_count(self) -> None:
        theme = ThemeFactory(is_published=True)
        lesson1 = LessonFactory(theme=theme, is_published=True)
        LessonFactory(theme=theme, is_published=True)

        LessonProgress.objects.create(
            learner=self.learner,
            lesson=lesson1,
            progress=100,
            completed=True,
        )

        response = self.api_client.get(
            "", user=self.learner.user, session=self.session
        )
        data = response.json()["items"]
        self.assertEqual(data[0]["completed_lessons_count"], 1)
        self.assertEqual(data[0]["lessons_count"], 2)

    def test_hide_completed_filters_themes(self) -> None:
        incomplete_theme = ThemeFactory(is_published=True)
        completed_theme = ThemeFactory(is_published=True)

        LessonFactory(theme=incomplete_theme, is_published=True)
        completed_lesson = LessonFactory(
            theme=completed_theme, is_published=True
        )

        LessonProgress.objects.create(
            learner=self.learner,
            lesson=completed_lesson,
            progress=100,
            completed=True,
        )

        response = self.api_client.get(
            "?hide_completed=true",
            user=self.learner.user,
            session=self.session,
        )
        data = response.json()["items"]
        self.assertEqual(len(data), 1)
        self.assertEqual(data[0]["id"], incomplete_theme.id)

    def test_sort_by_alphabetical(self) -> None:
        theme_b = ThemeFactory(title="Basics", is_published=True, order=2)
        theme_a = ThemeFactory(title="Advanced", is_published=True, order=1)

        response = self.api_client.get(
            "?sort=alphabetical",
            user=self.learner.user,
            session=self.session,
        )
        data = response.json()["items"]
        self.assertEqual(data[0]["id"], theme_a.id)
        self.assertEqual(data[1]["id"], theme_b.id)

    def test_sort_by_most_lessons(self) -> None:
        theme_few = ThemeFactory(is_published=True, order=1)
        theme_many = ThemeFactory(is_published=True, order=2)

        LessonFactory(theme=theme_few, is_published=True)
        LessonFactory(theme=theme_many, is_published=True)
        LessonFactory(theme=theme_many, is_published=True)

        response = self.api_client.get(
            "?sort=most_lessons",
            user=self.learner.user,
            session=self.session,
        )
        data = response.json()["items"]
        self.assertEqual(data[0]["id"], theme_many.id)


class GetThemeLessonsAPITests(TestCase):
    """Tests for GET /themes/{theme_id}/lessons endpoint."""

    def setUp(self) -> None:
        self.api_client = TestClient(curriculum_router)
        self.learner = LearnerFactory()
        self.session = {"active_role": "learner"}

    def test_returns_lessons_for_theme(self) -> None:
        theme = ThemeFactory(is_published=True)
        lesson1 = LessonFactory(
            theme=theme,
            is_published=True,
            order=1,
            language_level=LanguageLevel.A1,
        )
        lesson2 = LessonFactory(
            theme=theme,
            is_published=True,
            order=2,
            language_level=LanguageLevel.A1,
        )
        LessonFactory(is_published=True)  # different theme

        response = self.api_client.get(
            f"themes/{theme.id}/lessons",
            user=self.learner.user,
            session=self.session,
        )
        self.assertEqual(response.status_code, 200)

        data = response.json()
        self.assertEqual(data["id"], theme.id)
        self.assertEqual(len(data["lessons"]), 2)
        self.assertEqual(data["lessons"][0]["id"], lesson1.id)
        self.assertEqual(data["lessons"][1]["id"], lesson2.id)

    def test_returns_404_for_unpublished_theme(self) -> None:
        theme = ThemeFactory(is_published=False)
        response = self.api_client.get(
            f"themes/{theme.id}/lessons",
            user=self.learner.user,
            session=self.session,
        )
        self.assertEqual(response.status_code, 404)

    def test_returns_404_for_nonexistent_theme(self) -> None:
        response = self.api_client.get(
            "themes/99999/lessons",
            user=self.learner.user,
            session=self.session,
        )
        self.assertEqual(response.status_code, 404)

    def test_excludes_unpublished_lessons(self) -> None:
        theme = ThemeFactory(is_published=True)
        LessonFactory(theme=theme, is_published=True)
        LessonFactory(theme=theme, is_published=False)

        response = self.api_client.get(
            f"themes/{theme.id}/lessons",
            user=self.learner.user,
            session=self.session,
        )
        data = response.json()
        self.assertEqual(len(data["lessons"]), 1)

    def test_includes_progress_for_lessons(self) -> None:
        theme = ThemeFactory(is_published=True)
        lesson = LessonFactory(theme=theme, is_published=True)

        LessonProgress.objects.create(
            learner=self.learner,
            lesson=lesson,
            progress=75,
            completed=False,
        )

        response = self.api_client.get(
            f"themes/{theme.id}/lessons",
            user=self.learner.user,
            session=self.session,
        )
        data = response.json()
        self.assertEqual(data["lessons"][0]["progress"], 75)
        self.assertFalse(data["lessons"][0]["completed"])


class GetLessonDetailAPITests(TestCase):
    """Tests for GET /lessons/{lesson_id} endpoint."""

    def setUp(self) -> None:
        self.api_client = TestClient(curriculum_router)
        self.learner = LearnerFactory()
        self.session = {"active_role": "learner"}

    def test_returns_lesson_with_theme(self) -> None:
        theme = ThemeFactory(title="Travel", is_published=True)
        lesson = LessonFactory(
            theme=theme,
            title="At the Airport",
            description="Airport basics",
            is_published=True,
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

    def test_includes_progress(self) -> None:
        lesson = LessonFactory(is_published=True)
        LessonProgress.objects.create(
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
        data = response.json()
        self.assertEqual(data["progress"], 40)
        self.assertFalse(data["completed"])

    def test_returns_zero_progress_when_none(self) -> None:
        lesson = LessonFactory(is_published=True)

        response = self.api_client.get(
            f"lessons/{lesson.id}",
            user=self.learner.user,
            session=self.session,
        )
        data = response.json()
        self.assertEqual(data["progress"], 0)
        self.assertFalse(data["completed"])

    def test_returns_404_for_unpublished_lesson(self) -> None:
        lesson = LessonFactory(is_published=False)
        response = self.api_client.get(
            f"lessons/{lesson.id}",
            user=self.learner.user,
            session=self.session,
        )
        self.assertEqual(response.status_code, 404)

    def test_returns_404_for_nonexistent_lesson(self) -> None:
        response = self.api_client.get(
            "lessons/99999",
            user=self.learner.user,
            session=self.session,
        )
        self.assertEqual(response.status_code, 404)


class SearchThemesAPITests(TestCase):
    """Tests for GET /themes/search endpoint."""

    def setUp(self) -> None:
        self.api_client = TestClient(curriculum_router)
        self.learner = LearnerFactory()
        self.session = {"active_role": "learner"}

    def test_search_by_title(self) -> None:
        travel = ThemeFactory(title="Travel Dutch", is_published=True)
        ThemeFactory(title="Food Dutch", is_published=True)

        response = self.api_client.get(
            "themes/search?q=travel",
            user=self.learner.user,
            session=self.session,
        )
        self.assertEqual(response.status_code, 200)

        data = response.json()["items"]
        self.assertEqual(len(data), 1)
        self.assertEqual(data[0]["id"], travel.id)

    def test_search_by_description(self) -> None:
        theme = ThemeFactory(
            title="Theme 1",
            description="Learn about stroopwafels",
            is_published=True,
        )
        ThemeFactory(
            title="Theme 2",
            description="Basic greetings",
            is_published=True,
        )

        response = self.api_client.get(
            "themes/search?q=stroopwafels",
            user=self.learner.user,
            session=self.session,
        )
        data = response.json()["items"]
        self.assertEqual(len(data), 1)
        self.assertEqual(data[0]["id"], theme.id)

    def test_search_is_case_insensitive(self) -> None:
        theme = ThemeFactory(title="Dutch Basics", is_published=True)

        response = self.api_client.get(
            "themes/search?q=DUTCH",
            user=self.learner.user,
            session=self.session,
        )
        data = response.json()["items"]
        self.assertEqual(len(data), 1)
        self.assertEqual(data[0]["id"], theme.id)

    def test_search_excludes_unpublished(self) -> None:
        ThemeFactory(title="Hidden Theme", is_published=False)
        visible = ThemeFactory(title="Visible Theme", is_published=True)

        response = self.api_client.get(
            "themes/search?q=theme",
            user=self.learner.user,
            session=self.session,
        )
        data = response.json()["items"]
        self.assertEqual(len(data), 1)
        self.assertEqual(data[0]["id"], visible.id)

    def test_search_hide_completed(self) -> None:
        incomplete = ThemeFactory(title="Dutch A", is_published=True)
        completed = ThemeFactory(title="Dutch B", is_published=True)

        lesson = LessonFactory(theme=completed, is_published=True)
        LessonProgress.objects.create(
            learner=self.learner,
            lesson=lesson,
            progress=100,
            completed=True,
        )

        # Add incomplete lesson to incomplete theme
        LessonFactory(theme=incomplete, is_published=True)

        response = self.api_client.get(
            "themes/search?q=Dutch&hide_completed=true",
            user=self.learner.user,
            session=self.session,
        )
        data = response.json()["items"]
        self.assertEqual(len(data), 1)
        self.assertEqual(data[0]["id"], incomplete.id)

    def test_search_includes_lesson_counts(self) -> None:
        theme = ThemeFactory(title="Test Theme", is_published=True)
        lesson = LessonFactory(theme=theme, is_published=True)
        LessonFactory(theme=theme, is_published=True)

        LessonProgress.objects.create(
            learner=self.learner,
            lesson=lesson,
            progress=100,
            completed=True,
        )

        response = self.api_client.get(
            "themes/search?q=test",
            user=self.learner.user,
            session=self.session,
        )
        data = response.json()["items"]
        self.assertEqual(data[0]["lessons_count"], 2)
        self.assertEqual(data[0]["completed_lessons_count"], 1)
