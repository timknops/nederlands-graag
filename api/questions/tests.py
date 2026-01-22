# python manage.py test questions.tests.QuestionsApiWritingTests

from curriculum.factories import LessonFactory
from django.test import TestCase
from ninja.testing import TestClient
from users.factories import LearnerFactory

from .api import questions_router
from .factories import QuestionFactory
from .models import Question, UserQuestionAttempt

"""
Tests for the questions API.

QuestionsApiWritingTests: tests for writing question endpoints

Notes:
- Tests use Ninja's `TestClient` to simulate router-level behavior.
- Auth is simulated by passing `user` and `session` to TestClient methods.
"""


class QuestionsApiWritingTests(TestCase):
    """
    API tests for writing questions (via Ninja TestClient).

    These tests verify that:
    - Writing questions are correctly identified and structured
    - Writing questions do not expose MCQ options
    - Submitting a written answer creates an attempt
    - Writing submissions return spelling feedback and reference text
    - Invalid submissions (missing text) are rejected
    """

    def setUp(self) -> None:
        self.api_client = TestClient(questions_router)
        self.learner = LearnerFactory()
        self.user = self.learner.user

        # Default session simulating an authenticated learner
        self.default_session = {"active_role": "learner"}

    def test_writing_question_has_writing_prompt(self) -> None:
        """
        Ensures that a writing question is created with a
        writing prompt.
        """
        q = QuestionFactory(kind=Question.Kind.WRITING)

        self.assertEqual(q.kind, Question.Kind.WRITING)
        self.assertTrue(hasattr(q, "writing_prompt"))

    def test_list_writing_question_has_no_options(self) -> None:
        """
        GET /lesson/{id}

        - Writing questions should be returned with kind=WRITING
        - Writing questions must not include MCQ options
        """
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
        """
        POST /{question_id}/submit

        - Submitting a written answer should create a UserQuestionAttempt
        - No selected_option should be stored for writing questions
        """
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
        """
        POST /{question_id}/submit

        - Submitting a written answer returns spelling feedback
        - Feedback items include offset, length, message and replacements
        - The reference text for the writing prompt is included in the response
        """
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
        """
        POST /{question_id}/submit

        - Submitting without a written_answer should fail
        - API should respond with HTTP 400 (bad request)
        """
        q = QuestionFactory(kind=Question.Kind.WRITING)

        response = self.api_client.post(
            f"/{q.id}/submit",
            json={},
            user=self.user,
            session=self.default_session,
        )

        self.assertEqual(response.status_code, 400)
