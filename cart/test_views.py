from decimal import Decimal

from django.test import TestCase
from django.urls import reverse

from catalog.models import Category, Product

from .models import CartItem


class CartViewTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        category = Category.objects.create(
            name="Аксессуары",
            slug="accessories",
        )

        cls.product = Product.objects.create(
            category=category,
            name="Клавиатура",
            slug="keyboard",
            sku="CARTVIEW001",
            price=Decimal("1000.00"),
            stock=10,
            is_active=True,
        )

    def setUp(self):
        self.detail_url = reverse("cart:detail")

        self.add_url = reverse("cart:add", args=[self.product.pk])

        self.update_url = reverse("cart:update", args=[self.product.pk])

        self.remove_url = reverse("cart:remove", args=[self.product.pk])

        self.clear_url = reverse("cart:clear")

    def add_product(self, quantity=1):
        return self.client.post(
            self.add_url,
            {"quantity": quantity},
        )

    def test_cart_page(self):
        response = self.client.get(self.detail_url)

        self.assertEqual(response.status_code, 200)

    def test_add_product(self):
        response = self.add_product(2)

        self.assertRedirects(response, self.detail_url)
        self.assertEqual(
            CartItem.objects.get(product=self.product).quantity,
            2,
        )

    def test_invalid_quantity(self):
        response = self.add_product("abc")

        self.assertRedirects(response, self.detail_url)
        self.assertEqual(CartItem.objects.count(), 0)

    def test_quantity_above_stock(self):
        response = self.add_product(100)

        self.assertRedirects(response, self.detail_url)
        self.assertEqual(CartItem.objects.count(), 0)

    def test_update_quantity(self):
        self.add_product(1)

        response = self.client.post(
            self.update_url,
            {"quantity": 3},
        )

        self.assertRedirects(response, self.detail_url)
        self.assertEqual(
            CartItem.objects.get(product=self.product).quantity,
            3,
        )

    def test_invalid_update(self):
        self.add_product(1)

        response = self.client.post(
            self.update_url,
            {"quantity": "abc"},
        )

        self.assertRedirects(response, self.detail_url)
        self.assertEqual(
            CartItem.objects.get(product=self.product).quantity,
            1,
        )

    def test_remove_product(self):
        self.add_product()

        response = self.client.post(self.remove_url)

        self.assertRedirects(response, self.detail_url)
        self.assertEqual(CartItem.objects.count(), 0)

    def test_clear_cart(self):
        self.add_product()

        response = self.client.post(self.clear_url)

        self.assertRedirects(response, self.detail_url)
        self.assertEqual(CartItem.objects.count(), 0)
