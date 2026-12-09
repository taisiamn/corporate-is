from decimal import Decimal

from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework.test import APIClient

from catalog.models import Category, Product

from .models import Cart
from .services import (
    add_to_cart,
    clear_cart,
    remove_from_cart,
    update_quantity,
)

User = get_user_model()


class CartTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username="test_customer",
            password="TestPassword123",
        )
        self.category = Category.objects.create(
            name="Тестовая категория",
            slug="test-category",
        )
        self.product = Product.objects.create(
            category=self.category,
            name="Тестовый ноутбук",
            slug="test-laptop",
            sku="TEST-001",
            price=Decimal("1000.00"),
            stock=10,
            is_active=True,
        )
        self.cart = Cart.objects.create(user=self.user)

    def test_add_product(self):
        add_to_cart(self.cart, self.product, 2)
        self.assertEqual(self.cart.total_quantity, 2)

    def test_add_same_product(self):
        add_to_cart(self.cart, self.product, 2)
        add_to_cart(self.cart, self.product, 3)
        self.assertEqual(self.cart.items.count(), 1)
        self.assertEqual(self.cart.total_quantity, 5)

    def test_cart_total(self):
        add_to_cart(self.cart, self.product, 3)
        self.assertEqual(
            self.cart.total_price,
            Decimal("3000.00"),
        )

    def test_stock_limit(self):
        with self.assertRaises(ValueError):
            add_to_cart(self.cart, self.product, 11)

    def test_zero_quantity(self):
        with self.assertRaises(ValueError):
            add_to_cart(self.cart, self.product, 0)

    def test_inactive_product(self):
        self.product.is_active = False
        self.product.save()
        with self.assertRaises(ValueError):
            add_to_cart(self.cart, self.product, 1)

    def test_update_quantity(self):
        add_to_cart(self.cart, self.product, 1)
        update_quantity(self.cart, self.product, 4)
        self.assertEqual(self.cart.total_quantity, 4)

    def test_update_to_zero(self):
        add_to_cart(self.cart, self.product, 1)
        update_quantity(self.cart, self.product, 0)
        self.assertEqual(self.cart.items.count(), 0)

    def test_negative_quantity(self):
        with self.assertRaises(ValueError):
            update_quantity(self.cart, self.product, -1)

    def test_update_stock_limit(self):
        with self.assertRaises(ValueError):
            update_quantity(self.cart, self.product, 11)

    def test_remove_product(self):
        add_to_cart(self.cart, self.product, 2)
        remove_from_cart(self.cart, self.product)
        self.assertEqual(self.cart.items.count(), 0)

    def test_clear_cart(self):
        add_to_cart(self.cart, self.product, 2)
        clear_cart(self.cart)
        self.assertEqual(self.cart.total_quantity, 0)

    def test_empty_cart_total(self):
        self.assertEqual(
            self.cart.total_price,
            Decimal("0.00"),
        )


class CartAPITests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            username="api_customer",
            password="TestPassword123",
        )
        self.category = Category.objects.create(
            name="Электроника",
            slug="electronics-test",
        )
        self.product = Product.objects.create(
            category=self.category,
            name="Тестовый смартфон",
            slug="test-phone",
            sku="API-001",
            price=Decimal("2000.00"),
            stock=10,
            is_active=True,
        )
        self.client.force_authenticate(user=self.user)

    def test_get_cart(self):
        response = self.client.get("/api/cart/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["total_quantity"], 0)

    def test_add_product_api(self):
        response = self.client.post(
            "/api/cart/add/",
            {
                "product_id": self.product.pk,
                "quantity": 2,
            },
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["total_quantity"], 2)

    def test_add_over_stock_api(self):
        response = self.client.post(
            "/api/cart/add/",
            {
                "product_id": self.product.pk,
                "quantity": 100,
            },
            format="json",
        )
        self.assertEqual(response.status_code, 400)

    def test_update_product_api(self):
        self.client.post(
            "/api/cart/add/",
            {
                "product_id": self.product.pk,
                "quantity": 1,
            },
            format="json",
        )
        response = self.client.patch(
            f"/api/cart/items/{self.product.pk}/",
            {"quantity": 3},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["total_quantity"], 3)

    def test_remove_product_api(self):
        self.client.post(
            "/api/cart/add/",
            {
                "product_id": self.product.pk,
                "quantity": 2,
            },
            format="json",
        )
        response = self.client.delete(f"/api/cart/items/{self.product.pk}/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["total_quantity"], 0)

    def test_clear_cart_api(self):
        self.client.post(
            "/api/cart/add/",
            {
                "product_id": self.product.pk,
                "quantity": 2,
            },
            format="json",
        )
        response = self.client.delete("/api/cart/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["total_quantity"], 0)

    def test_guest_cart(self):
        self.client.force_authenticate(user=None)

        response = self.client.post(
            "/api/cart/add/",
            {
                "product_id": self.product.pk,
                "quantity": 2,
            },
            format="json",
        )
        self.assertEqual(response.status_code, 200)

        response = self.client.get("/api/cart/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["total_quantity"], 2)
