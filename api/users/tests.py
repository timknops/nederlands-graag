from typing import Any, Dict

from django.test import RequestFactory, TestCase
from ninja.errors import HttpError

from .api import get_profile, update_profile
from .models import Learner, User
from .schemas import UserProfileUpdateSchema


class ProfileApiTests(TestCase):
    def setUp(self) -> None:
        self.factory: RequestFactory = RequestFactory()

        # Arrange (shared test data)
        self.user: User = User.objects.create_user(
            username="john_doe",
            password="password123",
            first_name="John",
            last_name="Doe",
            email="john@example.com",
            interface_language="en",
            native_language="nl",
        )
        self.learner: Learner = Learner.objects.create(
            user=self.user,
            language_level="A1",
        )

    # GET /{user_id}

    def test_get_profile_returns_expected_user_profile(self) -> None:
        # Happy path: bestaand user_id geeft correcte UserProfileSchema terug.
        # Arrange
        request = self.factory.get(f"/profile/{self.user.id}")

        # Act
        result = get_profile(request, self.user.id)

        # Assert
        self.assertEqual(result.id, self.user.id)
        self.assertEqual(result.username, "john_doe")
        self.assertEqual(result.first_name, "John")
        self.assertEqual(result.last_name, "Doe")
        self.assertEqual(result.email, "john@example.com")
        self.assertEqual(result.role, self.user.role)
        self.assertEqual(result.language_level, "A1")
        self.assertEqual(result.interface_language, "en")
        self.assertEqual(result.native_language, "nl")
        self.assertEqual(result.lesson_progress, [])

    def test_get_profile_raises_404_when_learner_not_found(self) -> None:
        # Error path: geen Learner gekoppeld aan user_id → 404.
        # Arrange
        request = self.factory.get("/profile/9999")
        missing_user_id: int = 9999

        # Act + Assert
        with self.assertRaises(HttpError) as ctx:
            get_profile(request, missing_user_id)

        self.assertEqual(ctx.exception.status_code, 404)
        self.assertIn(
            f"Learner for user {missing_user_id} not found",
            str(ctx.exception),
        )

    # PUT /{user_id}

    def _valid_update_payload(
        self, **overrides: Any
    ) -> UserProfileUpdateSchema:
        # Helper voor een geldig update-payload; houdt tests DRY en leesbaar.
        data: Dict[str, Any] = {
            "username": "new_username",
            "email": "new@example.com",
            "first_name": "Johnny",
            "last_name": "Doe",
            "native_language": "en",
            "language_level": "B1",
        }
        data.update(overrides)
        return UserProfileUpdateSchema(**data)

    def test_update_profile_updates_user_and_learner_on_valid_payload(
        self,
    ) -> None:
        # Happy path: geldig payload → user & learner worden geüpdatet.
        # Arrange
        request = self.factory.put(f"/profile/{self.user.id}")
        payload: UserProfileUpdateSchema = self._valid_update_payload()

        # Act
        result = update_profile(request, self.user.id, payload)

        # Assert (DB state)
        self.user.refresh_from_db()
        self.learner.refresh_from_db()

        self.assertEqual(self.user.username, "new_username")
        self.assertEqual(self.user.email, "new@example.com")
        self.assertEqual(self.user.first_name, "Johnny")
        self.assertEqual(self.user.last_name, "Doe")
        self.assertEqual(self.user.native_language, "en")
        self.assertEqual(self.learner.language_level, "B1")

        # Assert (response)
        self.assertEqual(result.id, self.user.id)
        self.assertEqual(result.username, self.user.username)
        self.assertEqual(result.first_name, self.user.first_name)
        self.assertEqual(result.last_name, self.user.last_name)
        self.assertEqual(result.email, self.user.email)
        self.assertEqual(result.language_level, self.learner.language_level)
        self.assertEqual(result.native_language, self.user.native_language)

    def test_update_profile_raises_404_when_learner_not_found(self) -> None:
        # Error path: user zonder bijbehorende Learner → 404.
        # Arrange
        other_user: User = User.objects.create_user(
            username="no_learner",
            password="password123",
            first_name="No",
            last_name="Learner",
            email="no_learner@example.com",
        )
        request = self.factory.put(f"/profile/{other_user.id}")
        payload: UserProfileUpdateSchema = self._valid_update_payload()

        # Act + Assert
        with self.assertRaises(HttpError) as ctx:
            update_profile(request, other_user.id, payload)

        self.assertEqual(ctx.exception.status_code, 404)
        self.assertIn(
            f"Learner for user {other_user.id} not found",
            str(ctx.exception),
        )

    def test_update_profile_raises_422_when_username_starts_with_digit(
        self,
    ) -> None:
        # Invalid username: start met cijfer → 422.
        # Arrange
        request = self.factory.put(f"/profile/{self.user.id}")
        payload: UserProfileUpdateSchema = self._valid_update_payload(
            username="1invalid"
        )

        # Act + Assert
        with self.assertRaises(HttpError) as ctx:
            update_profile(request, self.user.id, payload)

        self.assertEqual(ctx.exception.status_code, 422)
        self.assertIn("Username must start with a letter", str(ctx.exception))

    def test_update_profile_raises_422_when_username_contains_invalid_chars(
        self,
    ) -> None:
        # Invalid username: ongeldig karakter (bv '-') → 422.
        # Arrange
        request = self.factory.put(f"/profile/{self.user.id}")
        payload: UserProfileUpdateSchema = self._valid_update_payload(
            username="invalid-name"
        )

        # Act + Assert
        with self.assertRaises(HttpError) as ctx:
            update_profile(request, self.user.id, payload)

        self.assertEqual(ctx.exception.status_code, 422)
        self.assertIn("Username must start with a letter", str(ctx.exception))

    def test_update_profile_raises_422_when_first_name_contains_digits(
        self,
    ) -> None:
        # Invalid first_name: bevat cijfer → 422.
        # Arrange
        request = self.factory.put(f"/profile/{self.user.id}")
        payload: UserProfileUpdateSchema = self._valid_update_payload(
            first_name="John1"
        )

        # Act + Assert
        with self.assertRaises(HttpError) as ctx:
            update_profile(request, self.user.id, payload)

        self.assertEqual(ctx.exception.status_code, 422)
        self.assertIn("First name cannot contain numbers.", str(ctx.exception))

    def test_update_profile_raises_422_when_last_name_contains_digits(
        self,
    ) -> None:
        # Invalid last_name: bevat cijfer → 422.
        # Arrange
        request = self.factory.put(f"/profile/{self.user.id}")
        payload: UserProfileUpdateSchema = self._valid_update_payload(
            last_name="Doe2"
        )

        # Act + Assert
        with self.assertRaises(HttpError) as ctx:
            update_profile(request, self.user.id, payload)

        self.assertEqual(ctx.exception.status_code, 422)
        self.assertIn("Last name cannot contain numbers.", str(ctx.exception))
