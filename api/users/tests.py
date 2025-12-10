from __future__ import annotations

from typing import Any

from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase

User = get_user_model()


class AuthTests(APITestCase):  # type: ignore[misc]
    """
    Unit tests voor registreren en inloggen.
    """

    def setUp(self) -> None:
        self.register_url: str = "/api/v1/auth/registration/"
        self.login_url: str = "/api/v1/auth/login/"
        self.logout_url: str = "/api/v1/auth/logout/"

    # ---------- REGISTREREN ----------

    def test_user_can_register_with_valid_data(self) -> None:
        payload: dict[str, Any] = {
            "username": "ryan",
            "email": "ryan@example.com",
            "password1": "SterkWachtwoord123!",
            "password2": "SterkWachtwoord123!",
        }

        response = self.client.post(self.register_url, payload, format="json")

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(User.objects.count(), 1)
        user = User.objects.first()
        assert user is not None
        self.assertEqual(user.email, "ryan@example.com")

    def test_register_fails_when_passwords_do_not_match(self) -> None:
        payload: dict[str, Any] = {
            "username": "ryan",
            "email": "ryan2@example.com",
            "password1": "SterkWachtwoord123!",
            "password2": "AnderWachtwoord456!",
        }

        response = self.client.post(self.register_url, payload, format="json")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("non_field_errors", response.data)

    # ---------- INLOGGEN ----------

    def _create_test_user(
        self,
        email: str = "ryan@example.com",
        password: str = "SterkWachtwoord123!",
    ) -> Any:
        """Helper: maakt een user aan voor inlogtests (DRY)."""
        return User.objects.create_user(
            username="ryan",
            email=email,
            password=password,
        )

    def test_user_can_login_with_correct_credentials(self) -> None:
        password = "SterkWachtwoord123!"
        user = self._create_test_user(password=password)
        payload: dict[str, str] = {
            "email": user.email,
            "password": password,
        }

        response = self.client.post(self.login_url, payload, format="json")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("key", response.data)

    def test_user_cannot_login_with_wrong_password(self) -> None:
        self._create_test_user()
        payload: dict[str, str] = {
            "email": "ryan@example.com",
            "password": "VerkeerdWachtwoord!",
        }

        response = self.client.post(self.login_url, payload, format="json")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertNotIn("key", response.data)
