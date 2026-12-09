from django.contrib.auth import get_user_model
from django.test import TestCase
from django.urls import reverse


class RegistrationViewTests(TestCase):
    def setUp(self):
        self.url = reverse("accounts:register")
        self.data = {
            "username": "new_customer",
            "first_name": "Test",
            "last_name": "Customer",
            "email": "new@example.com",
            "phone": "+79990000000",
            "password1": "StrongPassword2026!",
            "password2": "StrongPassword2026!",
        }

    def test_registration_page(self):
        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 200)
        self.assertIn("form", response.context)

    def test_successful_registration(self):
        response = self.client.post(self.url, self.data)

        self.assertRedirects(
            response,
            reverse("catalog:product_list"),
        )

        user = get_user_model().objects.get(username="new_customer")

        self.assertEqual(user.email, "new@example.com")
        self.assertTrue(user.check_password("StrongPassword2026!"))
        self.assertEqual(
            self.client.session["_auth_user_id"],
            str(user.pk),
        )

    def test_duplicate_email(self):
        get_user_model().objects.create_user(
            username="existing_customer",
            email="NEW@example.com",
            password="TestPassword2026!",
        )

        response = self.client.post(self.url, self.data)

        self.assertEqual(response.status_code, 200)
        self.assertIn(
            "email",
            response.context["form"].errors,
        )

    def test_password_mismatch(self):
        self.data["password2"] = "DifferentPassword!"

        response = self.client.post(self.url, self.data)

        self.assertEqual(response.status_code, 200)
        self.assertFalse(
            get_user_model().objects.filter(username="new_customer").exists()
        )

    def test_authenticated_user_redirect(self):
        user = get_user_model().objects.create_user(
            username="existing_customer",
            password="TestPassword2026!",
        )

        self.client.force_login(user)

        response = self.client.get(self.url)

        self.assertRedirects(
            response,
            reverse("catalog:product_list"),
        )
