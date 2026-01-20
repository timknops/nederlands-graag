from django.contrib.auth import get_user_model
from django.test import Client, TestCase
from users.models import Learner

User = get_user_model()


class AuthTests(TestCase):
    def setUp(self) -> None:
        self.client = Client()

    def test_signup_success(self) -> None:
        payload = {
            "username": "new_user",
            "email": "newuser@gmail.com",
            "password1": "StrongPass123!@#",
            "password2": "StrongPass123!@#",
            "role": "learner",
        }

        resp = self.client.post(
            "/api/v1/auth/signup",
            data=payload,
            content_type="application/json",
        )

        self.assertEqual(resp.status_code, 200)
        self.assertTrue(User.objects.filter(username="new_user").exists())

    def test_login_success(self) -> None:
        user = User.objects.create_user(
            username="john_doe",
            email="john@gmail.com",
            password="StrongPass123!@#",
            role="learner",
        )
        Learner.objects.create(user=user, language_level="A1")

        payload = {
            "username": "john_doe",
            "password": "StrongPass123!@#",
            "role": "learner",
        }

        resp = self.client.post(
            "/api/v1/auth/login",
            data=payload,
            content_type="application/json",
        )
        self.assertEqual(resp.status_code, 200)

    def test_login_wrong_password(self) -> None:
        user = User.objects.create_user(
            username="john_doe",
            email="john@gmail.com",
            password="StrongPass123!@#",
            role="learner",
        )
        Learner.objects.create(user=user, language_level="A1")

        payload = {
            "username": "john_doe",
            "password": "wrongpassword",
            "role": "learner",
        }

        resp = self.client.post(
            "/api/v1/auth/login",
            data=payload,
            content_type="application/json",
        )
        self.assertEqual(resp.status_code, 401)

    def test_login_missing_role_account(self) -> None:
        User.objects.create_user(
            username="john_doe",
            email="john@gmail.com",
            password="StrongPass123!@#",
            role="learner",
        )

        payload = {
            "username": "john_doe",
            "password": "StrongPass123!@#",
            "role": "learner",
        }

        resp = self.client.post(
            "/api/v1/auth/login",
            data=payload,
            content_type="application/json",
        )
        self.assertEqual(resp.status_code, 403)
