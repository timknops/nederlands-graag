from typing import cast

from curriculum.factories import LessonFactory
from curriculum.models import LessonProgress
from django.test import TestCase
from django.utils import timezone
from ninja.testing import TestClient
from users.factories import LearnerFactory

from .api import questions_router
from .factories import QuestionFactory
from .models import Question, UserQuestionAttempt

"""
Tests for the questions API (MCQ + writing).

Structure:
- QuestionsApiMcqTests: tests for MCQ endpoints (list, next, submit, grade,
- retake).
- QuestionsApiWritingTests: existing tests for writing questions kept intact

Notes:
- Tests use Ninja's `TestClient` to exercise router-level behavior.
- Auth is simulated by passing `user` and `session` to TestClient methods.
- We cast QuerySet.first() results after asserting non-None to satisfy mypy.
"""


class QuestionsApiMcqTests(TestCase):
    """API tests for multiple-choice question endpoints (MCQ)."""

    def setUp(self) -> None:
        self.api_client = TestClient(questions_router)
        self.learner = LearnerFactory()
        self.user = self.learner.user
        self.default_session = {"active_role": "learner"}

    def test_list_mcq_questions_includes_options(self) -> None:
        """
        GET /lesson/{id}
        - returns a list of questions for the lesson
        - each MCQ question includes an `options` list
        """
        lesson = LessonFactory()
        q = QuestionFactory(lesson=lesson, kind=Question.Kind.MCQ)

        response = self.api_client.get(
            f"/lesson/{lesson.id}",
            user=self.user,
            session=self.default_session,
        )
        self.assertEqual(response.status_code, 200)

        items = response.json()
        item = next(it for it in items if it["id"] == q.id)

        self.assertEqual(item["kind"], Question.Kind.MCQ)
        self.assertIsInstance(item["options"], list)
        # Factory should create at least 3 options for MCQ
        self.assertGreaterEqual(len(item["options"]), 3)

    def test_get_next_unanswered_returns_first_unattempted(self) -> None:
        """
        GET /lesson/{id}/next
        - When some questions have been attempted, returns the next
        - unattempted one.
        - We create two questions and an attempt for the first, expect second
        - to be returned.
        """
        lesson = LessonFactory()
        q1 = QuestionFactory(lesson=lesson, kind=Question.Kind.MCQ)
        q2 = QuestionFactory(lesson=lesson, kind=Question.Kind.MCQ)

        correct_opt = q1.options.filter(is_correct=True).first()
        UserQuestionAttempt.objects.create(
            learner=self.learner,
            question=q1,
            selected_option=correct_opt,
            is_correct=True,
        )

        response = self.api_client.get(
            f"/lesson/{lesson.id}/next",
            user=self.user,
            session=self.default_session,
        )
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["id"], q2.id)

    def test_submit_mcq_records_attempt_and_prevents_duplicates(self) -> None:
        """
        POST /{question_id}/submit
        - Submitting an MCQ with a selected option creates an attempt row and
          returns whether the answer was correct.
        - A second submit for the same (learner, question) should return 409.
        """
        lesson = LessonFactory()
        q = QuestionFactory(lesson=lesson, kind=Question.Kind.MCQ)

        correct_opt = q.options.filter(is_correct=True).first()
        wrong_opt = q.options.filter(is_correct=False).first()

        # Submit correct
        resp = self.api_client.post(
            f"/{q.id}/submit",
            json={"selected_option_id": correct_opt.id},
            user=self.user,
            session=self.default_session,
        )
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertIn("is_correct", data)
        self.assertTrue(data["is_correct"])
        attempt = UserQuestionAttempt.objects.get(pk=data["attempt_id"])
        self.assertTrue(attempt.is_correct)
        self.assertEqual(attempt.selected_option_id, correct_opt.id)

        # Second submit should be rejected with 409 (duplicate attempt)
        resp2 = self.api_client.post(
            f"/{q.id}/submit",
            json={"selected_option_id": wrong_opt.id},
            user=self.user,
            session=self.default_session,
        )
        self.assertEqual(resp2.status_code, 409)

    def test_grade_endpoint_reports_counts_and_percent(self) -> None:
        """
        GET /lesson/{id}/grade
        - Verifies the grade summary logic: total, attempted, correct, percent.
        """
        lesson = LessonFactory()
        q1 = QuestionFactory(lesson=lesson, kind=Question.Kind.MCQ)
        q2 = QuestionFactory(lesson=lesson, kind=Question.Kind.MCQ)

        # Create attempts: one correct, one incorrect
        correct_opt = q1.options.filter(is_correct=True).first()
        wrong_opt = q2.options.filter(is_correct=False).first()

        UserQuestionAttempt.objects.create(
            learner=self.learner,
            question=q1,
            selected_option=correct_opt,
            is_correct=True,
        )
        UserQuestionAttempt.objects.create(
            learner=self.learner,
            question=q2,
            selected_option=wrong_opt,
            is_correct=False,
        )

        resp = self.api_client.get(
            f"/lesson/{lesson.id}/grade",
            user=self.user,
            session=self.default_session,
        )
        self.assertEqual(resp.status_code, 200)
        data = resp.json()

        self.assertEqual(data["total_questions"], 2)
        self.assertEqual(data["attempted"], 2)
        self.assertEqual(data["correct"], 1)
        self.assertEqual(data["percent"], 50)

    def test_retake_clears_attempts_and_resets_progress(self) -> None:
        """
        POST /lesson/{id}/retake
        - Verifies that retake deletes attempts and resets LessonProgress.
        - We create an attempt and a LessonProgress marked as completed,
          POST to retake and then assert attempts are gone and progress reset.
        """
        lesson = LessonFactory()
        q = QuestionFactory(lesson=lesson, kind=Question.Kind.MCQ)
        correct_opt = q.options.filter(is_correct=True).first()

        # Create an attempt and a LessonProgress entry
        UserQuestionAttempt.objects.create(
            learner=self.learner,
            question=q,
            selected_option=correct_opt,
            is_correct=True,
        )
        LessonProgress.objects.update_or_create(
            learner=self.learner,
            lesson=lesson,
            defaults={
                "progress": 100,
                "completed": True,
                "completed_at": timezone.now(),
            },
        )

        # Sanity checks before retake
        attempts_before = UserQuestionAttempt.objects.filter(
            learner=self.learner, question__lesson=lesson
        ).count()
        self.assertEqual(attempts_before, 1)

        lp = LessonProgress.objects.filter(
            learner=self.learner, lesson=lesson
        ).first()
        self.assertIsNotNone(lp)
        lp = cast(LessonProgress, lp)
        self.assertTrue(lp.completed)

        # Perform retake
        resp = self.api_client.post(
            f"/lesson/{lesson.id}/retake",
            user=self.user,
            session=self.default_session,
        )
        self.assertEqual(resp.status_code, 200)

        # Attempts should be deleted
        attempts_after = UserQuestionAttempt.objects.filter(
            learner=self.learner, question__lesson=lesson
        ).count()
        self.assertEqual(attempts_after, 0)

        # LessonProgress should be present and reset
        lp2 = LessonProgress.objects.filter(
            learner=self.learner, lesson=lesson
        ).first()
        self.assertIsNotNone(lp2)
        lp2 = cast(LessonProgress, lp2)
        self.assertEqual(lp2.progress, 0)
        self.assertFalse(lp2.completed)


class QuestionsApiWritingTests(TestCase):
    """API tests for writing questions (via Ninja TestClient)."""

    def setUp(self) -> None:
        self.api_client = TestClient(questions_router)
        self.learner = LearnerFactory()
        self.user = self.learner.user

        # Default session for authentication
        self.default_session = {"active_role": "learner"}

    def test_writing_question_has_writing_prompt(self) -> None:
        q = QuestionFactory(kind=Question.Kind.WRITING)

        self.assertEqual(q.kind, Question.Kind.WRITING)
        self.assertTrue(hasattr(q, "writing_prompt"))

    def test_list_writing_question_has_no_options(self) -> None:
        lesson = LessonFactory()
        q = QuestionFactory(lesson=lesson, kind=Question.Kind.WRITING)

        response = self.api_client.get(
            f"/lesson/{lesson.id}",
            user=self.user,
            session=self.default_session,
        )

        self.assertEqual(response.status_code, 200)

        item = next(it for it in response.json() if it["id"] == q.id)
        self.assertEqual(item["kind"], Question.Kind.WRITING)
        self.assertEqual(
            item["options"], []
        )  # No options for writing questions

    def test_submit_writing_answer_creates_attempt(self) -> None:
        q = QuestionFactory(kind=Question.Kind.WRITING)

        response = self.api_client.post(
            f"/{q.id}/submit",
            json={"written_answer": "Dit is een testzin"},
            user=self.user,
            session=self.default_session,
        )

        self.assertEqual(response.status_code, 200)
        data = response.json()

        self.assertIn("attempt_id", data)
        self.assertFalse(data["is_correct"])

        attempt = UserQuestionAttempt.objects.get(pk=data["attempt_id"])
        self.assertEqual(attempt.written_answer, "Dit is een testzin")
        self.assertIsNone(attempt.selected_option)

    def test_submit_writing_returns_spelling_feedback_and_reference(
        self,
    ) -> None:
        q = QuestionFactory(kind=Question.Kind.WRITING)
        q.writing_prompt.reference_text = "Dit is een voorbeeldzin"
        q.writing_prompt.save()

        response = self.api_client.post(
            f"/{q.id}/submit",
            json={"written_answer": "Dit is een test zin"},
            user=self.user,
            session=self.default_session,
        )

        self.assertEqual(response.status_code, 200)
        data = response.json()

        self.assertIn("spelling_feedback", data)
        self.assertIsInstance(data["spelling_feedback"], list)

        if data["spelling_feedback"]:
            issue = data["spelling_feedback"][0]

            self.assertIn("offset", issue)
            self.assertIn("length", issue)
            self.assertIn("message", issue)
            self.assertIn("replacements", issue)

            self.assertIsInstance(issue["offset"], int)
            self.assertIsInstance(issue["length"], int)
            self.assertIsInstance(issue["message"], str)
            self.assertIsInstance(issue["replacements"], list)

        self.assertEqual(data["reference_text"], "Dit is een voorbeeldzin")

    def test_submit_writing_without_text_fails(self) -> None:
        q = QuestionFactory(kind=Question.Kind.WRITING)

        response = self.api_client.post(
            f"/{q.id}/submit",
            json={},
            user=self.user,
            session=self.default_session,
        )

        self.assertEqual(response.status_code, 400)
