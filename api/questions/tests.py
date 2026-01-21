from typing import Any, Dict, cast

from curriculum.factories import LessonFactory
from django.core.exceptions import ValidationError
from django.test import RequestFactory, TestCase
from ninja.testing import TestClient
from users.factories import LearnerFactory

from .api import (
    get_next_unanswered,
    list_lesson_questions,
    questions_router,
    submit_answer,
)
from .factories import ExplanationFactory, QuestionFactory
from .models import Explanation, Question, UserQuestionAttempt
from .schemas import SubmitAnswerIn


def _to_mapping(obj: Any) -> Dict[str, Any]:
    """
    Convert a response item (dict, Ninja Schema-like object, or Django model)
    to a plain mapping so tests can assert on keys.
    """
    if isinstance(obj, dict):
        return cast(Dict[str, Any], obj)

    # Ninja Schema/ModelSchema objects typically offer .dict()
    if hasattr(obj, "dict") and callable(getattr(obj, "dict")):
        try:
            return cast(Dict[str, Any], obj.dict())
        except Exception:
            # fall through to attribute access
            pass

    # Django model or other object: collect common attributes
    mapping: Dict[str, Any] = {}
    for attr in ("id", "text", "kind", "order", "is_active", "options"):
        if hasattr(obj, attr):
            mapping[attr] = getattr(obj, attr)
    return mapping


class QuestionsApiTests(TestCase):
    def setUp(self) -> None:
        self.factory = RequestFactory()
        # API helpers resolve a learner with Learner.objects.first()
        # Ensure at least one learner exists.
        self.learner = LearnerFactory()

    def test_question_factory_creates_options_and_one_correct(self) -> None:
        lesson = LessonFactory()
        q: Question = QuestionFactory(lesson=lesson)
        opts = list(q.options.all().order_by("order"))
        # Factory should create 3 or 4 options
        self.assertIn(len(opts), (3, 4))
        # Exactly one option must be marked correct
        correct_count = sum(1 for o in opts if o.is_correct)
        self.assertEqual(correct_count, 1)
        # Orders start at 1 and are increasing
        orders = [o.order for o in opts]
        self.assertEqual(orders, sorted(orders))
        self.assertEqual(min(orders), 1)

    def test_list_questions_in_lesson_includes_options(self) -> None:
        lesson = LessonFactory(language_level="A2")
        q = QuestionFactory(lesson=lesson)
        request = self.factory.get(f"/questions/lesson/{lesson.id}")
        result = list_lesson_questions(request, lesson.id)

        # Normalize items to mappings and find our question
        mapped = [_to_mapping(it) for it in result]
        question_items = [it for it in mapped if it.get("id") == q.id]
        self.assertTrue(question_items)
        item = question_items[0]
        self.assertIn("options", item)
        self.assertEqual(q.lesson.id, lesson.id)

    def test_get_next_unanswered_skips_already_correct(self) -> None:
        lesson = LessonFactory()
        q1 = QuestionFactory(lesson=lesson)
        q2 = QuestionFactory(lesson=lesson)
        correct_opt = q1.options.filter(is_correct=True).first()
        UserQuestionAttempt.objects.create(
            learner=self.learner,
            question=q1,
            selected_option=correct_opt,
            is_correct=True,
        )

        request = self.factory.get(f"/questions/lesson/{lesson.id}/next")
        result = get_next_unanswered(request, lesson.id)
        mapped = _to_mapping(result)
        self.assertEqual(mapped.get("id"), q2.id)

    def test_submit_records_attempt_and_returns_correctness(self) -> None:
        lesson = LessonFactory()
        q = QuestionFactory(lesson=lesson)
        correct_opt = q.options.filter(is_correct=True).first()
        wrong_opt = q.options.filter(is_correct=False).first()

        # Submit correct answer
        request = self.factory.post(
            f"/questions/{q.id}/submit",
            content_type="application/json",
        )
        payload = SubmitAnswerIn(selected_option_id=correct_opt.id)
        resp_obj = submit_answer(request, q.id, payload)
        resp: Dict[str, Any] = _to_mapping(resp_obj)
        self.assertIn("is_correct", resp)
        self.assertTrue(resp["is_correct"])
        attempt = UserQuestionAttempt.objects.get(pk=resp["attempt_id"])
        self.assertTrue(attempt.is_correct)
        self.assertEqual(attempt.selected_option_id, correct_opt.id)

        # Submit incorrect answer
        request2 = self.factory.post(
            f"/questions/{q.id}/submit",
            content_type="application/json",
        )
        payload2 = SubmitAnswerIn(selected_option_id=wrong_opt.id)
        resp2_obj = submit_answer(request2, q.id, payload2)
        resp2: Dict[str, Any] = _to_mapping(resp2_obj)
        self.assertFalse(resp2["is_correct"])
        attempt2 = UserQuestionAttempt.objects.get(pk=resp2["attempt_id"])
        self.assertFalse(attempt2.is_correct)
        self.assertEqual(attempt2.selected_option_id, wrong_opt.id)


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


class QuestionsLessonItemsApiTests(TestCase):
    def setUp(self) -> None:
        self.api_client = TestClient(questions_router)
        self.learner = LearnerFactory()
        self.user = self.learner.user
        self.session = {"active_role": "learner"}

    def test_list_lesson_items_returns_ordered_questions_and_explanations(
        self,
    ) -> None:
        lesson = LessonFactory()
        q1 = QuestionFactory(lesson=lesson, order=1)
        exp = ExplanationFactory(lesson=lesson, order=2, title="Tip")
        q2 = QuestionFactory(lesson=lesson, order=3)

        response = self.api_client.get(
            f"/lesson/{lesson.id}/items",
            user=self.user,
            session=self.session,
        )

        self.assertEqual(response.status_code, 200)
        data = response.json()

        self.assertEqual([item["order"] for item in data], [1, 2, 3])
        self.assertEqual(data[0]["id"], q1.id)
        self.assertEqual(data[1]["id"], exp.id)
        self.assertEqual(data[1]["kind"], "exp")
        self.assertEqual(data[2]["id"], q2.id)

    def test_next_item_returns_first_item_when_no_attempts(self) -> None:
        lesson = LessonFactory()
        q1 = QuestionFactory(lesson=lesson, order=1)
        ExplanationFactory(lesson=lesson, order=2)

        response = self.api_client.get(
            f"/lesson/{lesson.id}/next-item",
            user=self.user,
            session=self.session,
        )

        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["id"], q1.id)

    def test_next_item_returns_item_after_last_attempted_question(
        self,
    ) -> None:
        lesson = LessonFactory()
        q1 = QuestionFactory(lesson=lesson, order=1)
        exp = ExplanationFactory(lesson=lesson, order=2)
        QuestionFactory(lesson=lesson, order=3)

        UserQuestionAttempt.objects.create(
            learner=self.learner,
            question=q1,
            is_correct=True,
        )

        response = self.api_client.get(
            f"/lesson/{lesson.id}/next-item",
            user=self.user,
            session=self.session,
        )

        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["id"], exp.id)
        self.assertEqual(data["kind"], "exp")


class QuestionExplanationOrderValidationTests(TestCase):
    def test_question_order_conflicts_with_explanation(self) -> None:
        lesson = LessonFactory()
        ExplanationFactory(lesson=lesson, order=1)

        question = Question(
            lesson=lesson,
            text="Sample question",
            kind=Question.Kind.MCQ,
            order=1,
            is_active=True,
        )

        with self.assertRaises(ValidationError):
            question.full_clean()

    def test_explanation_order_conflicts_with_question(self) -> None:
        lesson = LessonFactory()
        QuestionFactory(lesson=lesson, order=1)

        explanation = Explanation(
            lesson=lesson,
            title="Tip",
            text="Helpful hint",
            order=1,
            is_active=True,
        )

        with self.assertRaises(ValidationError):
            explanation.full_clean()
