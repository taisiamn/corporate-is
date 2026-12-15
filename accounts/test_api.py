from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from rest_framework.test import APITestCase

User = get_user_model()


class AuthAPITests(APITestCase):
    def setUp(self):
        self.password = "StrongTestPassword2026!"

        self.user = User.objects.create_user(
            username="testcustomer",
            email="customer@example.com",
            password=self.password,
        )

        self.manager = User.objects.create_user(
            username="testmanager",
            email="manager@example.com",
            password=self.password,
        )

        group, _ = Group.objects.get_or_create(
            name="Managers",
        )
        self.manager.groups.add(group)

    def test_register_success(self):
        response = self.client.post(
            "/api/auth/register/",
            {
                "username": "newcustomer",
                "email": "new@example.com",
                "password": self.password,
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201)

        user = User.objects.get(username="newcustomer")

        self.assertTrue(user.check_password(self.password))
        self.assertFalse(user.is_staff)
        self.assertFalse(user.is_superuser)
        self.assertNotIn("password", response.data)

    def test_register_duplicate_username(self):
        response = self.client.post(
            "/api/auth/register/",
            {
                "username": self.user.username,
                "email": "other@example.com",
                "password": self.password,
            },
            format="json",
        )

        self.assertEqual(response.status_code, 400)

    def test_register_duplicate_email(self):
        response = self.client.post(
            "/api/auth/register/",
            {
                "username": "anotheruser",
                "email": self.user.email.upper(),
                "password": self.password,
            },
            format="json",
        )

        self.assertEqual(response.status_code, 400)

    def test_register_weak_password(self):
        response = self.client.post(
            "/api/auth/register/",
            {
                "username": "anotheruser",
                "email": "another@example.com",
                "password": "123",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 400)

    def test_login_success(self):
        response = self.client.post(
            "/api/auth/token/",
            {
                "username": self.user.username,
                "password": self.password,
            },
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        self.assertIn("access", response.data)
        self.assertIn("refresh", response.data)

    def test_login_wrong_password(self):
        response = self.client.post(
            "/api/auth/token/",
            {
                "username": self.user.username,
                "password": "incorrect",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 401)

    def test_refresh_token(self):
        login = self.client.post(
            "/api/auth/token/",
            {
                "username": self.user.username,
                "password": self.password,
            },
            format="json",
        )

        response = self.client.post(
            "/api/auth/token/refresh/",
            {"refresh": login.data["refresh"]},
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        self.assertIn("access", response.data)

    def test_me_requires_authentication(self):
        response = self.client.get("/api/auth/me/")

        self.assertEqual(response.status_code, 401)

    def test_me_customer(self):
        login = self.client.post(
            "/api/auth/token/",
            {
                "username": self.user.username,
                "password": self.password,
            },
            format="json",
        )

        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {login.data['access']}",
        )

        response = self.client.get("/api/auth/me/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["username"], self.user.username)
        self.assertFalse(response.data["is_manager"])

    def test_me_manager(self):
        login = self.client.post(
            "/api/auth/token/",
            {
                "username": self.manager.username,
                "password": self.password,
            },
            format="json",
        )

        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {login.data['access']}",
        )

        response = self.client.get("/api/auth/me/")

        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.data["is_manager"])
