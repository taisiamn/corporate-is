from decimal import Decimal

from django.contrib.auth import get_user_model
from django.test import TestCase
from django.urls import reverse

from .models import Category, Product, Review


class CatalogViewTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.category = Category.objects.create(
            name="Электроника",
            slug="electronics",
        )

        cls.subcategory = Category.objects.create(
            name="Ноутбуки",
            slug="laptops",
            parent=cls.category,
        )

        cls.laptop = Product.objects.create(
            category=cls.subcategory,
            name="Ноутбук ASUS",
            slug="asus-laptop",
            sku="VIEW001",
            description="Ноутбук для учебы и работы",
            price=Decimal("40000.00"),
            stock=5,
            is_active=True,
        )

        cls.mouse = Product.objects.create(
            category=cls.category,
            name="Компьютерная мышь",
            slug="computer-mouse",
            sku="VIEW002",
            price=Decimal("1500.00"),
            stock=0,
            is_active=True,
        )

        cls.hidden = Product.objects.create(
            category=cls.category,
            name="Скрытый товар",
            slug="hidden-product",
            sku="VIEW003",
            price=Decimal("1000.00"),
            stock=0,
            is_active=False,
        )

        cls.user = get_user_model().objects.create_user(
            username="view_customer",
            password="TestPassword2026!",
        )

    def setUp(self):
        self.list_url = reverse("catalog:product_list")
        self.detail_url = reverse(
            "catalog:product_detail",
            args=[self.laptop.slug],
        )

    def test_catalog_page(self):
        response = self.client.get(self.list_url)

        self.assertEqual(response.status_code, 200)
        self.assertContains(response, self.laptop.name)
        self.assertContains(response, self.mouse.name)
        self.assertNotContains(response, self.hidden.name)

    def test_category_filter(self):
        response = self.client.get(
            self.list_url,
            {"category": "laptops"},
        )

        self.assertEqual(
            list(response.context["products"]),
            [self.laptop],
        )

    def test_price_filter(self):
        response = self.client.get(
            self.list_url,
            {"min_price": "1000", "max_price": "5000"},
        )

        self.assertEqual(
            list(response.context["products"]),
            [self.mouse],
        )

    def test_invalid_prices(self):
        response = self.client.get(
            self.list_url,
            {"min_price": "abc", "max_price": "xyz"},
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.context["products"]), 2)

    def test_stock_filter(self):
        response = self.client.get(
            self.list_url,
            {"in_stock": "1"},
        )

        self.assertEqual(
            list(response.context["products"]),
            [self.laptop],
        )

    def test_price_sorting(self):
        response = self.client.get(
            self.list_url,
            {"sort": "price_asc"},
        )

        self.assertEqual(
            list(response.context["products"]),
            [self.mouse, self.laptop],
        )

    def test_search(self):
        response = self.client.get(
            self.list_url,
            {"q": "ноутбук"},
        )

        self.assertIn(
            self.laptop,
            response.context["products"],
        )

    def test_typo_search(self):
        response = self.client.get(
            self.list_url,
            {"q": "ноутбк"},
        )

        self.assertIn(
            self.laptop,
            response.context["products"],
        )

    def test_product_detail(self):
        response = self.client.get(self.detail_url)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.context["product"],
            self.laptop,
        )

    def test_hidden_product(self):
        response = self.client.get(
            reverse(
                "catalog:product_detail",
                args=[self.hidden.slug],
            )
        )

        self.assertEqual(response.status_code, 404)

    def test_guest_review_denied(self):
        response = self.client.post(
            self.detail_url,
            {"rating": 5, "text": "Отличный товар"},
        )

        self.assertEqual(response.status_code, 302)
        self.assertEqual(Review.objects.count(), 0)

    def test_create_and_duplicate_review(self):
        self.client.force_login(self.user)

        data = {
            "rating": 5,
            "text": "Отличный товар, рекомендую!",
        }

        response = self.client.post(self.detail_url, data)
        self.assertEqual(response.status_code, 302)

        review = Review.objects.get(
            product=self.laptop,
            author=self.user,
        )

        self.assertEqual(review.rating, 5)

        response = self.client.post(self.detail_url, data)
        self.assertEqual(response.status_code, 302)
        self.assertEqual(Review.objects.count(), 1)
