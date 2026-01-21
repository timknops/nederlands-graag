from typing import Any, cast

from curriculum.factories import LessonFactory, LessonProgressFactory
from django.http import HttpRequest
from django.test import TestCase
from ninja.errors import HttpError
from questions.models import AnswerOption, Question, UserQuestionAttempt

from .api import (
    get_lesson_review,
    list_learner_lessons,
    list_learners,
    submit_lesson_feedback,
)
from .factories import (
    TeacherFactory,
    TeacherPermissionFactory,
    TeacherUserFactory,
)
from .models import PermissionStatus, TeacherFeedback
from .permissions import get_permitted_learner
from .schemas import FeedbackBatchIn, FeedbackIn


class MockRequest:
    """Mock request object with authenticated user."""

    def __init__(self, user: Any) -> None:
        self.auth = user


def make_request(user: Any) -> HttpRequest:
    """Create a mock request that satisfies HttpRequest type."""
    return cast(HttpRequest, MockRequest(user))


class TeacherPermissionModelTests(TestCase):
    """Tests for the TeacherPermission model."""

    def test_str_representation(self) -> None:
        permission = TeacherPermissionFactory()
        expected = (
            f"{permission.teacher} -> {permission.learner} "
            f"({permission.status})"
        )
        self.assertEqual(str(permission), expected)


class TeacherModelTests(TestCase):
    """Tests for the Teacher model."""

    def test_str_with_user(self) -> None:
        teacher = TeacherFactory()
        self.assertEqual(str(teacher), f"Teacher: {teacher.user.username}")

    def test_str_without_user(self) -> None:
        from .factories import TeacherStubFactory

        teacher = TeacherStubFactory()
        self.assertEqual(str(teacher), f"Teacher stub: {teacher.email}")


class GetPermittedLearnerTests(TestCase):
    """Tests for the get_permitted_learner permission helper."""

    def test_returns_learner_when_permission_granted(self) -> None:
        permission = TeacherPermissionFactory(status=PermissionStatus.GRANTED)

        result = get_permitted_learner(
            permission.teacher, permission.learner.user.id
        )
        self.assertEqual(result, permission.learner)

    def test_raises_403_when_no_permission(self) -> None:
        teacher = TeacherFactory()
        permission = TeacherPermissionFactory()

        with self.assertRaises(HttpError) as ctx:
            get_permitted_learner(teacher, permission.learner.user.id)

        self.assertEqual(ctx.exception.status_code, 403)
        self.assertIn("No permission to view this learner", str(ctx.exception))

    def test_raises_403_when_permission_pending(self) -> None:
        permission = TeacherPermissionFactory(status=PermissionStatus.PENDING)

        with self.assertRaises(HttpError) as ctx:
            get_permitted_learner(
                permission.teacher, permission.learner.user.id
            )

        self.assertEqual(ctx.exception.status_code, 403)

    def test_raises_403_when_permission_revoked(self) -> None:
        permission = TeacherPermissionFactory(status=PermissionStatus.REVOKED)

        with self.assertRaises(HttpError) as ctx:
            get_permitted_learner(
                permission.teacher, permission.learner.user.id
            )

        self.assertEqual(ctx.exception.status_code, 403)


class ListLearnersApiTests(TestCase):
    """Tests for the list_learners API endpoint."""

    def test_returns_empty_list_when_no_learners(self) -> None:
        teacher_user = TeacherUserFactory()
        TeacherFactory(user=teacher_user, email=teacher_user.email)
        request = make_request(teacher_user)

        result = list_learners(request)

        self.assertEqual(result, [])

    def test_returns_granted_permissions_only(self) -> None:
        teacher_user = TeacherUserFactory()
        teacher = TeacherFactory(user=teacher_user, email=teacher_user.email)

        granted = TeacherPermissionFactory(
            teacher=teacher, status=PermissionStatus.GRANTED
        )
        TeacherPermissionFactory(
            teacher=teacher, status=PermissionStatus.PENDING
        )
        TeacherPermissionFactory(
            teacher=teacher, status=PermissionStatus.REVOKED
        )

        request = make_request(teacher_user)
        result = list_learners(request)

        self.assertEqual(len(result), 1)
        self.assertEqual(result[0].id, granted.learner.user.id)
        self.assertEqual(result[0].username, granted.learner.user.username)
        self.assertEqual(result[0].permission_status, "granted")

    def test_returns_learner_details(self) -> None:
        teacher_user = TeacherUserFactory()
        teacher = TeacherFactory(user=teacher_user, email=teacher_user.email)

        permission = TeacherPermissionFactory(
            teacher=teacher, status=PermissionStatus.GRANTED
        )
        learner = permission.learner
        learner.user.first_name = "Test"
        learner.user.last_name = "Learner"
        learner.user.save()
        learner.language_level = "B1"
        learner.save()

        request = make_request(teacher_user)
        result = list_learners(request)

        self.assertEqual(len(result), 1)
        self.assertEqual(result[0].first_name, "Test")
        self.assertEqual(result[0].last_name, "Learner")
        self.assertEqual(result[0].language_level, "B1")


class ListLearnerLessonsApiTests(TestCase):
    """Tests for the list_learner_lessons API endpoint."""

    def test_returns_empty_when_no_completed_lessons(self) -> None:
        teacher_user = TeacherUserFactory()
        teacher = TeacherFactory(user=teacher_user, email=teacher_user.email)
        permission = TeacherPermissionFactory(
            teacher=teacher, status=PermissionStatus.GRANTED
        )

        request = make_request(teacher_user)
        result = list_learner_lessons(request, permission.learner.user.id)

        self.assertEqual(result, [])

    def test_returns_completed_lessons_only(self) -> None:
        teacher_user = TeacherUserFactory()
        teacher = TeacherFactory(user=teacher_user, email=teacher_user.email)
        permission = TeacherPermissionFactory(
            teacher=teacher, status=PermissionStatus.GRANTED
        )
        learner = permission.learner

        completed_progress = LessonProgressFactory(
            learner=learner, completed=True, progress=100
        )
        LessonProgressFactory(learner=learner, completed=False, progress=50)

        request = make_request(teacher_user)
        result = list_learner_lessons(request, learner.user.id)

        self.assertEqual(len(result), 1)
        self.assertEqual(result[0].lesson_id, completed_progress.lesson.id)

    def test_raises_403_for_unauthorized_learner(self) -> None:
        teacher_user = TeacherUserFactory()
        TeacherFactory(user=teacher_user, email=teacher_user.email)
        other_permission = TeacherPermissionFactory()

        request = make_request(teacher_user)

        with self.assertRaises(HttpError) as ctx:
            list_learner_lessons(request, other_permission.learner.user.id)

        self.assertEqual(ctx.exception.status_code, 403)


class GetLessonReviewApiTests(TestCase):
    """Tests for the get_lesson_review API endpoint."""

    def setUp(self) -> None:
        self.teacher_user = TeacherUserFactory()
        self.teacher = TeacherFactory(
            user=self.teacher_user, email=self.teacher_user.email
        )
        self.permission = TeacherPermissionFactory(
            teacher=self.teacher, status=PermissionStatus.GRANTED
        )
        self.learner = self.permission.learner
        self.lesson = LessonFactory()
        self.progress = LessonProgressFactory(
            learner=self.learner, lesson=self.lesson, completed=True
        )

    def test_returns_404_when_no_progress(self) -> None:
        other_lesson = LessonFactory()
        request = make_request(self.teacher_user)

        with self.assertRaises(HttpError) as ctx:
            get_lesson_review(request, self.learner.user.id, other_lesson.id)

        self.assertEqual(ctx.exception.status_code, 404)
        self.assertIn("No progress found", str(ctx.exception))

    def test_returns_lesson_review_with_attempts(self) -> None:
        question = Question.objects.create(
            lesson=self.lesson,
            text="Test question?",
            kind=Question.Kind.MCQ,
            order=1,
        )
        option = AnswerOption.objects.create(
            question=question, text="Answer", is_correct=True, order=1
        )
        UserQuestionAttempt.objects.create(
            learner=self.learner,
            question=question,
            selected_option=option,
            is_correct=True,
        )

        request = make_request(self.teacher_user)
        result = get_lesson_review(
            request, self.learner.user.id, self.lesson.id
        )

        self.assertEqual(result.lesson_id, self.lesson.id)
        self.assertEqual(result.learner_id, self.learner.user.id)
        self.assertEqual(len(result.attempts), 1)
        self.assertEqual(result.attempts[0].question_text, "Test question?")
        self.assertTrue(result.attempts[0].is_correct)

    def test_raises_403_for_unauthorized_learner(self) -> None:
        other_permission = TeacherPermissionFactory()
        request = make_request(self.teacher_user)

        with self.assertRaises(HttpError) as ctx:
            get_lesson_review(
                request, other_permission.learner.user.id, self.lesson.id
            )

        self.assertEqual(ctx.exception.status_code, 403)


class SubmitLessonFeedbackApiTests(TestCase):
    """Tests for the submit_lesson_feedback API endpoint."""

    def setUp(self) -> None:
        self.teacher_user = TeacherUserFactory()
        self.teacher = TeacherFactory(
            user=self.teacher_user, email=self.teacher_user.email
        )
        self.permission = TeacherPermissionFactory(
            teacher=self.teacher, status=PermissionStatus.GRANTED
        )
        self.learner = self.permission.learner
        self.lesson = LessonFactory()
        self.progress = LessonProgressFactory(
            learner=self.learner, lesson=self.lesson, completed=True
        )
        self.question = Question.objects.create(
            lesson=self.lesson,
            text="Test question?",
            kind=Question.Kind.MCQ,
            order=1,
        )
        self.option = AnswerOption.objects.create(
            question=self.question, text="Answer", is_correct=True, order=1
        )
        self.attempt = UserQuestionAttempt.objects.create(
            learner=self.learner,
            question=self.question,
            selected_option=self.option,
            is_correct=True,
        )

    def test_creates_new_feedback(self) -> None:
        request = make_request(self.teacher_user)
        payload = FeedbackBatchIn(
            feedback_items=[
                FeedbackIn(
                    attempt_id=self.attempt.id, feedback_text="Great job!"
                )
            ]
        )

        result = submit_lesson_feedback(
            request, self.learner.user.id, self.lesson.id, payload
        )

        self.assertEqual(result.created_count, 1)
        self.assertEqual(result.updated_count, 0)
        self.assertEqual(len(result.feedback), 1)
        self.assertEqual(result.feedback[0].feedback_text, "Great job!")

        feedback = TeacherFeedback.objects.get(attempt=self.attempt)
        self.assertEqual(feedback.feedback_text, "Great job!")
        self.assertEqual(feedback.teacher, self.teacher)

    def test_updates_existing_feedback(self) -> None:
        TeacherFeedback.objects.create(
            teacher=self.teacher,
            attempt=self.attempt,
            feedback_text="Initial feedback",
        )

        request = make_request(self.teacher_user)
        payload = FeedbackBatchIn(
            feedback_items=[
                FeedbackIn(
                    attempt_id=self.attempt.id, feedback_text="Updated!"
                )
            ]
        )

        result = submit_lesson_feedback(
            request, self.learner.user.id, self.lesson.id, payload
        )

        self.assertEqual(result.created_count, 0)
        self.assertEqual(result.updated_count, 1)

        feedback = TeacherFeedback.objects.get(attempt=self.attempt)
        self.assertEqual(feedback.feedback_text, "Updated!")

    def test_raises_400_for_invalid_attempt(self) -> None:
        request = make_request(self.teacher_user)
        payload = FeedbackBatchIn(
            feedback_items=[
                FeedbackIn(attempt_id=99999, feedback_text="Feedback")
            ]
        )

        with self.assertRaises(HttpError) as ctx:
            submit_lesson_feedback(
                request, self.learner.user.id, self.lesson.id, payload
            )

        self.assertEqual(ctx.exception.status_code, 400)
        self.assertIn("Attempt 99999 not found", str(ctx.exception))

    def test_raises_403_for_unauthorized_learner(self) -> None:
        other_permission = TeacherPermissionFactory()
        request = make_request(self.teacher_user)
        payload = FeedbackBatchIn(
            feedback_items=[
                FeedbackIn(
                    attempt_id=self.attempt.id, feedback_text="Feedback"
                )
            ]
        )

        with self.assertRaises(HttpError) as ctx:
            submit_lesson_feedback(
                request,
                other_permission.learner.user.id,
                self.lesson.id,
                payload,
            )

        self.assertEqual(ctx.exception.status_code, 403)


class TeacherFeedbackModelTests(TestCase):
    """Tests for the TeacherFeedback model."""

    def test_str_representation(self) -> None:
        teacher = TeacherFactory()
        lesson = LessonFactory()
        question = Question.objects.create(
            lesson=lesson, text="Test?", kind=Question.Kind.MCQ, order=1
        )
        option = AnswerOption.objects.create(
            question=question, text="A", is_correct=True, order=1
        )
        from users.factories import LearnerFactory

        learner = LearnerFactory()
        attempt = UserQuestionAttempt.objects.create(
            learner=learner,
            question=question,
            selected_option=option,
            is_correct=True,
        )
        feedback = TeacherFeedback.objects.create(
            teacher=teacher, attempt=attempt, feedback_text="Good!"
        )

        self.assertEqual(str(feedback), f"Feedback on {attempt} by {teacher}")
