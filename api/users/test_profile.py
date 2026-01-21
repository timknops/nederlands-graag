from django.contrib.auth import get_user_model
from django.test import Client, TestCase
from users.models import Learner

User = get_user_model()


class ProfileApiTests(TestCase):
    def setUp(self) -> None:
        self.client = Client()

        # Create a learner user + learner profile
        self.user = User.objects.create_user(
            username="john_doe",
            password="StrongPass123!@#",
            first_name="John",
            last_name="Doe",
            email="john@example.com",
            role="learner",
            interface_language="en",
            native_language="nl",
        )
        Learner.objects.create(user=self.user, language_level="A1")

        resp = self.client.post(
            "/api/v1/auth/login",
            data={
                "username": "john_doe",
                "password": "StrongPass123!@#",
                "role": "learner",
            },
            content_type="application/json",
        )
        self.assertEqual(resp.status_code, 200)

    def test_get_my_profile_success(self) -> None:
        resp = self.client.get("/api/v1/profile/me")
        self.assertEqual(resp.status_code, 200)

        data = resp.json()
        self.assertEqual(data["username"], "john_doe")
        self.assertEqual(data["email"], "john@example.com")
        self.assertEqual(data["language_level"], "A1")

    def test_update_my_profile_success(self) -> None:
        payload = {
            "username": "john_doe",
            "email": "new@example.com",
            "first_name": "Johnny",
            "last_name": "Doe",
            "native_language": "en",
            "learning_goals": [],
            "language_level": "B1",
        }

        resp = self.client.put(
            "/api/v1/profile/me",
            data=payload,
            content_type="application/json",
        )
        self.assertEqual(resp.status_code, 200)

        data = resp.json()
        self.assertEqual(data["email"], "new@example.com")
        self.assertEqual(data["first_name"], "Johnny")
        self.assertEqual(data["language_level"], "B1")

    def test_get_my_profile_401_when_not_logged_in(self) -> None:
        anon = Client()
        resp = anon.get("/api/v1/profile/me")
        self.assertEqual(resp.status_code, 401)

    def test_update_my_profile_422_when_first_name_contains_digits(
        self,
    ) -> None:
        payload = {
            "username": "john_doe",
            "email": "john@example.com",
            "first_name": "John1",
            "last_name": "Doe",
            "native_language": "en",
            "learning_goals": [],
            "language_level": "A1",
        }

        resp = self.client.put(
            "/api/v1/profile/me",
            data=payload,
            content_type="application/json",
        )
        self.assertEqual(resp.status_code, 422)

    def test_update_my_profile_422_when_last_name_contains_digits(
        self,
    ) -> None:
        payload = {
            "username": "john_doe",
            "email": "john@example.com",
            "first_name": "John",
            "last_name": "Doe2",
            "native_language": "en",
            "learning_goals": [],
            "language_level": "A1",
        }

        resp = self.client.put(
            "/api/v1/profile/me",
            data=payload,
            content_type="application/json",
        )
        self.assertEqual(resp.status_code, 422)

    def test_update_my_profile_422_when_username_invalid(self) -> None:
        payload = {
            "username": "invalid-name",
            "email": "john@example.com",
            "first_name": "John",
            "last_name": "Doe",
            "native_language": "en",
            "learning_goals": [],
            "language_level": "A1",
        }

        resp = self.client.put(
            "/api/v1/profile/me",
            data=payload,
            content_type="application/json",
        )
        self.assertEqual(resp.status_code, 422)
