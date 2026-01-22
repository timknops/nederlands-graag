# python manage.py test users.tests_onboarding.OnboardingApiTests

from django.test import TestCase
from ninja.testing import TestClient
from teaching.models import PermissionStatus, Teacher, TeacherPermission

from .api import users_router
from .models import Learner, User

"""
Tests for the onboarding API.

OnboardingApiTests: tests for learner onboarding flow

Notes:
- Tests use Ninja's TestClient to exercise router-level behavior.
- Auth is simulated by passing `user` and `session` to TestClient methods.
- Teacher invitations are handled via email addresses during onboarding.
"""


class OnboardingApiTests(TestCase):
    """
    API tests for the learner onboarding process.

    These tests verify that onboarding:
    - Updates User and Learner profile fields correctly
    - Marks onboarding as completed
    - creates teacher invitations
    - Safely handles duplicates and existing teachers
    """

    def setUp(self) -> None:
        self.api_client = TestClient(users_router)

        # Create a user and learner to simulate a logged-in learner
        self.user = User.objects.create_user(
            username="learner1",
            password="password123",
            email="learner@example.com",
            native_language="en",
            interface_language="en",
        )

        self.learner = Learner.objects.create(
            user=self.user,
            language_level="A1",
        )

        # Simulate authenticated learner session
        self.session = {"active_role": "learner"}

        # Base onboarding payload used in tests
        self.base_payload = {
            "native_language": "nl",
            "interface_language": "en",
            "language_level": "B1",
            "learning_goals": [
                "NT2 exam preparation",
                "Doing some useful stuff",
            ],
            "teacher_emails": [],
        }

    def test_onboarding_updates_user_and_learner_fields(self) -> None:
        """
        PATCH /onboarding

        - Updates User fields (languages, onboarding_completed)
        - Updates Learner fields (language level, learning goals)
        """
        response = self.api_client.patch(
            "/onboarding",
            json=self.base_payload,
            user=self.user,
            session=self.session,
        )

        self.assertEqual(response.status_code, 200)

        self.user.refresh_from_db()
        self.learner.refresh_from_db()

        self.assertTrue(self.user.onboarding_completed)
        self.assertEqual(self.user.native_language, "nl")
        self.assertEqual(self.user.interface_language, "en")
        self.assertEqual(self.learner.language_level, "B1")
        self.assertEqual(
            self.learner.learning_goals,
            ["NT2 exam preparation", "Doing some useful stuff"],
        )

    def test_onboarding_with_no_teacher_emails_creates_no_teachers(
        self,
    ) -> None:
        """
        PATCH /onboarding

        - When no teacher emails are provided:
          - No Teacher records should be created
          - No TeacherPermission records should be created
        """
        response = self.api_client.patch(
            "/onboarding",
            json=self.base_payload,
            user=self.user,
            session=self.session,
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(Teacher.objects.count(), 0)
        self.assertEqual(TeacherPermission.objects.count(), 0)

    def test_onboarding_creates_teacher_stub_and_permission(self) -> None:
        """
        PATCH /onboarding

        - Providing a new teacher email:
          - Creates a Teacher stub (without linked User)
          - Creates a TeacherPermission in PENDING state
        """
        payload = {
            **self.base_payload,
            "teacher_emails": ["teacher1@example.com"],
        }

        response = self.api_client.patch(
            "/onboarding",
            json=payload,
            user=self.user,
            session=self.session,
        )

        self.assertEqual(response.status_code, 200)

        teacher = Teacher.objects.get(email="teacher1@example.com")
        permission = TeacherPermission.objects.get(
            teacher=teacher,
            learner=self.learner,
        )

        self.assertIsNone(teacher.user)
        self.assertEqual(permission.status, PermissionStatus.PENDING)

    def test_onboarding_reuses_existing_teacher(self) -> None:
        """
        PATCH /onboarding

        - If a Teacher with the given email already exists:
          - The existing Teacher record is reused
          - A new TeacherPermission is created for the learner
        """
        existing_teacher = Teacher.objects.create(email="existing@example.com")

        payload = {
            **self.base_payload,
            "teacher_emails": ["existing@example.com"],
        }

        self.api_client.patch(
            "/onboarding",
            json=payload,
            user=self.user,
            session=self.session,
        )

        self.assertEqual(Teacher.objects.count(), 1)

        permission = TeacherPermission.objects.get(
            teacher=existing_teacher,
            learner=self.learner,
        )

        self.assertEqual(permission.status, PermissionStatus.PENDING)

    def test_onboarding_does_not_create_duplicate_permissions(self) -> None:
        """
        PATCH /onboarding (calling it twice)

        - Repeating onboarding with the same teacher email:
          - Does not create duplicate Teacher records
          - Does not create duplicate TeacherPermission records
        """
        payload = {
            **self.base_payload,
            "teacher_emails": ["dup@example.com"],
        }

        self.api_client.patch(
            "/onboarding",
            json=payload,
            user=self.user,
            session=self.session,
        )

        self.api_client.patch(
            "/onboarding",
            json=payload,
            user=self.user,
            session=self.session,
        )

        self.assertEqual(Teacher.objects.count(), 1)
        self.assertEqual(TeacherPermission.objects.count(), 1)

    def test_onboarding_creates_multiple_teachers_and_permissions(
        self,
    ) -> None:
        """
        PATCH /onboarding

        - Providing multiple teacher emails:
          - Creates a Teacher record for each email
          - Creates a TeacherPermission for each teacher
        """
        payload = {
            **self.base_payload,
            "teacher_emails": [
                "teacher1@example.com",
                "teacher2@example.com",
            ],
        }

        self.api_client.patch(
            "/onboarding",
            json=payload,
            user=self.user,
            session=self.session,
        )

        self.assertEqual(Teacher.objects.count(), 2)
        self.assertEqual(TeacherPermission.objects.count(), 2)
