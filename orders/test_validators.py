from django.core.exceptions import ValidationError
from django.test import SimpleTestCase

from .forms import CheckoutForm
from .models import Order
from .serializers import CheckoutSerializer
from .validators import normalize_phone


class NormalizePhoneTests(SimpleTestCase):
    def test_phone_with_eight(self):
        self.assertEqual(
            normalize_phone("8 (913) 123-45-67"),
            "+79131234567",
        )

    def test_phone_with_plus_seven(self):
        self.assertEqual(
            normalize_phone("+7(913)123-45-67"),
            "+79131234567",
        )

    def test_phone_without_country_code(self):
        self.assertEqual(
            normalize_phone("913-123-45-67"),
            "+79131234567",
        )

    def test_normalized_phone(self):
        self.assertEqual(
            normalize_phone("+79131234567"),
            "+79131234567",
        )

    def test_invalid_phone(self):
        for phone in ["123", "телефон", "+1 202 555 0100", ""]:
            with self.subTest(phone=phone):
                with self.assertRaises(ValidationError):
                    normalize_phone(phone)


class CheckoutPhoneTests(SimpleTestCase):
    def setUp(self):
        self.data = {
            "full_name": "Тестовый покупатель",
            "phone": "8 (913) 123-45-67",
            "email": "test@example.com",
            "delivery_method": Order.Delivery.PICKUP,
        }

    def test_form_normalizes_phone(self):
        form = CheckoutForm(data=self.data)
        self.assertTrue(form.is_valid(), form.errors)
        self.assertEqual(
            form.cleaned_data["phone"],
            "+79131234567",
        )

    def test_form_rejects_invalid_phone(self):
        self.data["phone"] = "123"
        form = CheckoutForm(data=self.data)
        self.assertFalse(form.is_valid())
        self.assertIn("phone", form.errors)

    def test_api_normalizes_phone(self):
        serializer = CheckoutSerializer(data=self.data)
        self.assertTrue(serializer.is_valid(), serializer.errors)
        self.assertEqual(
            serializer.validated_data["phone"],
            "+79131234567",
        )

    def test_api_rejects_invalid_phone(self):
        self.data["phone"] = "123"
        serializer = CheckoutSerializer(data=self.data)
        self.assertFalse(serializer.is_valid())
        self.assertIn("phone", serializer.errors)
