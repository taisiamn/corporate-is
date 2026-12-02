from django.test import TestCase
from django.contrib.auth import get_user_model


User = get_user_model()


class UserModelTests(TestCase):

    def test_create_user(self):
        user = User.objects.create_user(
            username="testuser",
            password="TestPassword123!",
            phone="89001234567",
        )

        self.assertEqual(user.username, "testuser")
        self.assertEqual(user.phone, "89001234567")
        self.assertTrue(
            user.check_password("TestPassword123!")
        )
        self.assertFalse(user.is_superuser)

    def test_create_superuser(self):
        user = User.objects.create_superuser(
            username="testadmin",
            password="AdminPassword123!",
        )

        self.assertTrue(user.is_staff)
        self.assertTrue(user.is_superuser)

    def test_employee_field_exists(self):
        field = User._meta.get_field("employee")

        self.assertEqual(field.name, "employee")
