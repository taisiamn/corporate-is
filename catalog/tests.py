from decimal import Decimal

from django.contrib.auth import get_user_model
from django.db import IntegrityError, transaction
from django.test import TestCase
from rest_framework.test import APIClient

from .models import Category, Product, Review


class CatalogTests(TestCase):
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
            sku="TEST001",
            description="Ноутбук для учебы и работы",
            price=Decimal("40000.00"),
            old_price=Decimal("50000.00"),
            stock=5,
            is_active=True,
        )

        cls.mouse = Product.objects.create(
            category=cls.category,
            name="Компьютерная мышь",
            slug="computer-mouse",
            sku="TEST002",
            price=Decimal("1500.00"),
            stock=10,
            is_active=True,
        )

        cls.hidden_product = Product.objects.create(
            category=cls.category,
            name="Скрытый товар",
            slug="hidden-product",
            sku="TEST003",
            price=Decimal("1000.00"),
            stock=0,
            is_active=False,
        )

        cls.user = get_user_model().objects.create_user(
            username="testcustomer",
            password="TestPassword2026!",
        )

    def setUp(self):
        self.api = APIClient()
        self.products_url = "/api/catalog/products/"
        self.reviews_url = f"{self.products_url}{self.laptop.slug}/reviews/"

    # 1. Category hierarchy
    def test_category_hierarchy(self):
        ids = self.category.get_descendant_ids()

        self.assertIn(self.category.pk, ids)
        self.assertIn(self.subcategory.pk, ids)

    # 2. Product discount
    def test_discount_percent(self):
        self.assertEqual(self.laptop.discount_percent, 20)
        self.assertEqual(self.mouse.discount_percent, 0)

    # 3. Active products
    def test_active_products(self):
        products = Product.objects.active()

        self.assertIn(self.laptop, products)
        self.assertIn(self.mouse, products)
        self.assertNotIn(self.hidden_product, products)

    # 4. Positive price constraint
    def test_negative_price_constraint(self):
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                Product.objects.create(
                    category=self.category,
                    name="Invalid product",
                    slug="invalid-product",
                    sku="TEST004",
                    price=Decimal("-100.00"),
                )

    # 5. Full-text search
    def test_full_text_search(self):
        products = Product.objects.active().search("ноутбук")

        self.assertIn(self.laptop, products)
        self.assertNotIn(self.mouse, products)

    # 6. Typo search
    def test_typo_search(self):
        products = Product.objects.active().similar_to("ноутбк")

        self.assertIn(self.laptop, products)

    # 7. Product API
    def test_product_api(self):
        response = self.api.get(self.products_url)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 2)

        slugs = [product["slug"] for product in response.data["results"]]

        self.assertIn(self.laptop.slug, slugs)
        self.assertIn(self.mouse.slug, slugs)
        self.assertNotIn(self.hidden_product.slug, slugs)

    # 8. Category filter
    def test_category_filter(self):
        response = self.api.get(
            self.products_url,
            {"category": "laptops"},
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 1)

        self.assertEqual(
            response.data["results"][0]["slug"],
            self.laptop.slug,
        )

    # 9. Price filter
    def test_price_filter(self):
        response = self.api.get(
            self.products_url,
            {"price_max": 5000},
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 1)

        self.assertEqual(
            response.data["results"][0]["slug"],
            self.mouse.slug,
        )

    # 10. Product ordering
    def test_product_ordering(self):
        response = self.api.get(
            self.products_url,
            {"ordering": "price"},
        )

        self.assertEqual(response.status_code, 200)

        prices = [Decimal(product["price"]) for product in response.data["results"]]

        self.assertEqual(prices, sorted(prices))

    # 11. Create review
    def test_create_review(self):
        self.api.force_authenticate(user=self.user)

        response = self.api.post(
            self.reviews_url,
            {
                "rating": 5,
                "text": "Отличный ноутбук!",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201)

        review = Review.objects.get(
            product=self.laptop,
            author=self.user,
        )

        self.assertEqual(review.rating, 5)
        self.assertTrue(review.is_published)

    # 12. Duplicate review protection
    def test_duplicate_review(self):
        Review.objects.create(
            product=self.laptop,
            author=self.user,
            rating=5,
            text="Первый отзыв",
        )

        self.api.force_authenticate(user=self.user)

        response = self.api.post(
            self.reviews_url,
            {
                "rating": 4,
                "text": "Повторный отзыв",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 400)

        self.assertEqual(
            Review.objects.filter(
                product=self.laptop,
                author=self.user,
            ).count(),
            1,
        )
