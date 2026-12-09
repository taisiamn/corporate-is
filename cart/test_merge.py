from decimal import Decimal
from types import SimpleNamespace

from django.contrib.auth import get_user_model
from django.test import TestCase

from cart.models import Cart, CartItem
from cart.services import SESSION_CART_KEY, merge_carts
from catalog.models import Category, Product

User = get_user_model()


class CartMergeTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username="mergeuser",
            password="TestPassword123!",
        )

        self.category = Category.objects.create(
            name="Тестовая категория",
            slug="merge-category",
        )

        self.product = Product.objects.create(
            category=self.category,
            name="Тестовый ноутбук",
            slug="merge-laptop",
            sku="MERGE-001",
            price=Decimal("1000.00"),
            stock=10,
            is_active=True,
        )

        self.user_cart = Cart.objects.create(user=self.user)
        self.guest_cart = Cart.objects.create()

        self.request = SimpleNamespace(session={SESSION_CART_KEY: self.guest_cart.pk})

    def add_guest_item(self, quantity=2):
        return CartItem.objects.create(
            cart=self.guest_cart,
            product=self.product,
            quantity=quantity,
        )

    def test_guest_items_transferred(self):
        self.add_guest_item()

        cart = merge_carts(self.request, self.user)

        self.assertEqual(cart.pk, self.user_cart.pk)
        self.assertEqual(cart.items.count(), 1)
        self.assertEqual(cart.items.first().quantity, 2)

    def test_same_products_combined(self):
        self.add_guest_item(3)

        CartItem.objects.create(
            cart=self.user_cart,
            product=self.product,
            quantity=2,
        )

        cart = merge_carts(self.request, self.user)

        self.assertEqual(cart.items.count(), 1)
        self.assertEqual(cart.items.first().quantity, 5)

    def test_quantity_limited_by_stock(self):
        self.add_guest_item(7)

        CartItem.objects.create(
            cart=self.user_cart,
            product=self.product,
            quantity=6,
        )

        cart = merge_carts(self.request, self.user)

        self.assertEqual(cart.items.first().quantity, 10)

    def test_inactive_product_skipped(self):
        self.add_guest_item()

        self.product.is_active = False
        self.product.save(update_fields=["is_active"])

        cart = merge_carts(self.request, self.user)

        self.assertEqual(cart.items.count(), 0)

    def test_out_of_stock_product_skipped(self):
        self.add_guest_item()

        self.product.stock = 0
        self.product.save(update_fields=["stock"])

        cart = merge_carts(self.request, self.user)

        self.assertEqual(cart.items.count(), 0)

    def test_guest_cart_deleted(self):
        self.add_guest_item()

        guest_id = self.guest_cart.pk

        merge_carts(self.request, self.user)

        self.assertFalse(Cart.objects.filter(pk=guest_id).exists())

    def test_session_cart_id_removed(self):
        self.add_guest_item()

        merge_carts(self.request, self.user)

        self.assertNotIn(
            SESSION_CART_KEY,
            self.request.session,
        )

    def test_merge_without_guest_cart(self):
        self.request.session.clear()

        cart = merge_carts(self.request, self.user)

        self.assertEqual(cart.pk, self.user_cart.pk)

    def test_merge_on_login(self):
        self.add_guest_item(3)

        CartItem.objects.create(
            cart=self.user_cart,
            product=self.product,
            quantity=2,
        )

        session = self.client.session
        session[SESSION_CART_KEY] = self.guest_cart.pk
        session.save()

        response = self.client.post(
            "/accounts/login/",
            {
                "username": "mergeuser",
                "password": "TestPassword123!",
            },
        )

        self.assertEqual(response.status_code, 302)

        item = CartItem.objects.get(
            cart=self.user_cart,
            product=self.product,
        )

        self.assertEqual(item.quantity, 5)

        self.assertFalse(Cart.objects.filter(pk=self.guest_cart.pk).exists())

        self.assertNotIn(
            SESSION_CART_KEY,
            self.client.session,
        )
