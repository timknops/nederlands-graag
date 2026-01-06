from typing import Dict

from django.test import RequestFactory, TestCase

from curriculum.factories import LessonFactory
from users.factories import LearnerFactory
from .factories import QuestionFactory
from .api import list_lesson_questions, get_next_unanswered, submit_answer
from .models import Question, UserQuestionAttempt
from .schemas import SubmitAnswerIn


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
        self.assertIsInstance(result, list)
        # Find our question in result
        question_items = [it for it in result if it["id"] == q.id]
        self.assertTrue(question_items)
        item = question_items[0]
        # Options should be present and target_level should match lesson
        self.assertIn("options", item)
        self.assertEqual(item["target_level"], lesson.language_level)

    def test_get_next_unanswered_skips_already_correct(self) -> None:
        lesson = LessonFactory()
        q1 = QuestionFactory(lesson=lesson)
        q2 = QuestionFactory(lesson=lesson)
        correct_opt = q1.options.filter(is_correct=True).first()
        UserQuestionAttempt.objects.create(
            learner=self.learner,
            question=q1,
            selected_option=correct_opt,
            is_correct=True
        )

        request = self.factory.get(f"/questions/lesson/{lesson.id}/next")
        result = get_next_unanswered(request, lesson.id)
        self.assertIsInstance(result, dict)
        self.assertEqual(result["id"], q2.id)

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
        resp: Dict = submit_answer(request, q.id, payload)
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
        resp2: Dict = submit_answer(request2, q.id, payload2)
        self.assertFalse(resp2["is_correct"])
        attempt2 = UserQuestionAttempt.objects.get(pk=resp2["attempt_id"])
        self.assertFalse(attempt2.is_correct)
        self.assertEqual(attempt2.selected_option_id, wrong_opt.id)