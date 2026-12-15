from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken

from cart.models import Cart, CartItem
from catalog.models import Category, Product

User = get_user_model()


class CartMergeAPITests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username="mergecustomer",
            password="StrongTestPassword2026!",
        )

        self.category = Category.objects.create(
            name="Test category",
            slug="test-category",
        )

        self.product = Product.objects.create(
            name="Test product",
            slug="test-product",
            sku="MERGE-001",
            category=self.category,
            price="1000.00",
            stock=5,
            is_active=True,
        )

        self.cart = Cart.objects.create(user=self.user)

        token = RefreshToken.for_user(self.user)

        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {token.access_token}",
        )

    def merge(self, items):
        return self.client.post(
            "/api/cart/merge/",
            {"items": items},
            format="json",
        )

    def test_merge_requires_authentication(self):
        self.client.credentials()

        response = self.merge([])

        self.assertEqual(response.status_code, 401)

    def test_merge_new_product(self):
        response = self.merge(
            [
                {"product": self.product.pk, "quantity": 2},
            ]
        )

        self.assertEqual(response.status_code, 200)

        item = CartItem.objects.get(
            cart=self.cart,
            product=self.product,
        )

        self.assertEqual(item.quantity, 2)

    def test_merge_existing_product(self):
        CartItem.objects.create(
            cart=self.cart,
            product=self.product,
            quantity=1,
        )

        response = self.merge(
            [
                {"product": self.product.pk, "quantity": 2},
            ]
        )

        self.assertEqual(response.status_code, 200)

        item = self.cart.items.get(product=self.product)

        self.assertEqual(item.quantity, 3)

    def test_merge_stock_limit(self):
        CartItem.objects.create(
            cart=self.cart,
            product=self.product,
            quantity=3,
        )

        response = self.merge(
            [
                {"product": self.product.pk, "quantity": 4},
            ]
        )

        self.assertEqual(response.status_code, 200)

        item = self.cart.items.get(product=self.product)

        self.assertEqual(item.quantity, 5)

    def test_merge_inactive_product(self):
        self.product.is_active = False
        self.product.save()

        response = self.merge(
            [
                {"product": self.product.pk, "quantity": 1},
            ]
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.cart.items.count(), 0)

    def test_merge_out_of_stock(self):
        self.product.stock = 0
        self.product.save()

        response = self.merge(
            [
                {"product": self.product.pk, "quantity": 1},
            ]
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.cart.items.count(), 0)

    def test_merge_unknown_product(self):
        response = self.merge(
            [
                {"product": 999999, "quantity": 1},
            ]
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.cart.items.count(), 0)

    def test_merge_invalid_quantity(self):
        response = self.merge(
            [
                {"product": self.product.pk, "quantity": 0},
            ]
        )

        self.assertEqual(response.status_code, 400)

    def test_merge_empty_items(self):
        response = self.merge([])

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["total_quantity"], 0)

    def test_cart_product_information(self):
        response = self.merge(
            [
                {"product": self.product.pk, "quantity": 2},
            ]
        )

        self.assertEqual(response.status_code, 200)

        item = response.data["items"][0]

        self.assertEqual(item["name"], self.product.name)
        self.assertEqual(item["slug"], self.product.slug)
        self.assertEqual(item["stock"], 5)
        self.assertIn("image", item)
        self.assertEqual(response.data["total_quantity"], 2)

    def test_merge_does_not_change_other_cart(self):
        other_user = User.objects.create_user(
            username="othercustomer",
        )

        other_cart = Cart.objects.create(user=other_user)

        other_item = CartItem.objects.create(
            cart=other_cart,
            product=self.product,
            quantity=1,
        )

        response = self.merge(
            [
                {"product": self.product.pk, "quantity": 3},
            ]
        )

        self.assertEqual(response.status_code, 200)

        other_item.refresh_from_db()

        self.assertEqual(other_item.quantity, 1)
        self.assertEqual(self.cart.items.count(), 1)
