from datetime import timedelta
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.core import mail
from django.test import TestCase, override_settings
from django.utils import timezone
from rest_framework.test import APIClient

from cart.models import Cart
from cart.services import add_to_cart
from catalog.models import Category, Product

from .models import Order, PromoCode
from .services import (
    OrderError,
    cancel_by_customer,
    change_status,
    delivery_cost_for,
    place_order,
)

User = get_user_model()


@override_settings(EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend")
class OrderTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username="test_customer",
            password="TestPassword123",
        )
        self.manager = User.objects.create_user(
            username="test_manager",
            password="TestPassword123",
        )
        group, _ = Group.objects.get_or_create(name="Managers")
        self.manager.groups.add(group)

        self.category = Category.objects.create(
            name="Электроника",
            slug="test-electronics",
        )
        self.product = Product.objects.create(
            category=self.category,
            name="Тестовый ноутбук",
            slug="test-notebook",
            sku="ORDER-001",
            price=Decimal("1000.00"),
            stock=10,
            is_active=True,
        )
        self.cart = Cart.objects.create(user=self.user)
        add_to_cart(self.cart, self.product, 2)

        self.promo = PromoCode.objects.create(
            code="TEST10",
            discount_percent=10,
            valid_from=timezone.now() - timedelta(days=1),
            valid_until=timezone.now() + timedelta(days=1),
            max_uses=5,
            is_active=True,
        )

        self.client = APIClient()

    def create_order(self, **kwargs):
        data = {
            "user": self.user,
            "cart": self.cart,
            "full_name": "Тестовый покупатель",
            "phone": "+79990000000",
            "email": "test@example.com",
            "delivery_method": Order.Delivery.PICKUP,
        }
        data.update(kwargs)
        return place_order(**data)

    def test_create_order(self):
        order = self.create_order()
        self.assertEqual(order.status, Order.Status.NEW)
        self.assertEqual(order.user, self.user)
        self.assertEqual(order.items.count(), 1)

    def test_order_total(self):
        order = self.create_order()
        self.assertEqual(order.total, Decimal("2000.00"))

    def test_stock_decreases(self):
        self.create_order()
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock, 8)

    def test_cart_cleared_after_order(self):
        self.create_order()
        self.assertEqual(self.cart.items.count(), 0)

    def test_empty_cart(self):
        self.cart.items.all().delete()
        with self.assertRaises(OrderError):
            self.create_order()

    def test_insufficient_stock(self):
        self.product.stock = 1
        self.product.save()
        with self.assertRaises(OrderError):
            self.create_order()
        self.assertEqual(Order.objects.count(), 0)
        self.assertEqual(self.cart.total_quantity, 2)

    def test_inactive_product(self):
        self.product.is_active = False
        self.product.save()
        with self.assertRaises(OrderError):
            self.create_order()

    def test_promo_discount(self):
        order = self.create_order(promo_code="TEST10")
        self.assertEqual(order.discount, Decimal("200.00"))
        self.assertEqual(order.total, Decimal("1800.00"))

    def test_promo_usage_count(self):
        self.create_order(promo_code="TEST10")
        self.promo.refresh_from_db()
        self.assertEqual(self.promo.used_count, 1)

    def test_invalid_promo(self):
        with self.assertRaises(OrderError):
            self.create_order(promo_code="INVALID")

    def test_expired_promo(self):
        self.promo.valid_from = timezone.now() - timedelta(days=3)
        self.promo.valid_until = timezone.now() - timedelta(days=1)
        self.promo.save()
        with self.assertRaises(OrderError):
            self.create_order(promo_code="TEST10")

    def test_inactive_promo(self):
        self.promo.is_active = False
        self.promo.save()
        with self.assertRaises(OrderError):
            self.create_order(promo_code="TEST10")

    def test_promo_usage_limit(self):
        self.promo.used_count = 5
        self.promo.save()
        with self.assertRaises(OrderError):
            self.create_order(promo_code="TEST10")

    def test_pickup_free(self):
        order = self.create_order()
        self.assertEqual(order.delivery_cost, Decimal("0.00"))

    def test_courier_delivery(self):
        order = self.create_order(
            delivery_method=Order.Delivery.COURIER,
            address="Тестовая улица, 1",
        )
        self.assertEqual(order.delivery_cost, Decimal("500.00"))
        self.assertEqual(order.total, Decimal("2500.00"))

    def test_free_courier_delivery(self):
        cost = delivery_cost_for(
            Order.Delivery.COURIER,
            Decimal("5000.00"),
        )
        self.assertEqual(cost, Decimal("0.00"))

    def test_courier_requires_address(self):
        with self.assertRaises(OrderError):
            self.create_order(
                delivery_method=Order.Delivery.COURIER,
                address="",
            )

    def test_cancel_order(self):
        order = self.create_order()
        order = cancel_by_customer(order, self.user)
        self.assertEqual(order.status, Order.Status.CANCELLED)

    def test_cancel_restores_stock(self):
        order = self.create_order()
        cancel_by_customer(order, self.user)
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock, 10)

    def test_confirm_order(self):
        order = self.create_order()
        order = change_status(
            order,
            Order.Status.CONFIRMED,
            by=self.manager,
        )
        self.assertEqual(order.status, Order.Status.CONFIRMED)

    def test_invalid_status_transition(self):
        order = self.create_order()
        with self.assertRaises(OrderError):
            change_status(
                order,
                Order.Status.DELIVERED,
                by=self.manager,
            )

    def test_full_status_cycle(self):
        order = self.create_order()
        for status in (
            Order.Status.CONFIRMED,
            Order.Status.SHIPPED,
            Order.Status.DELIVERED,
        ):
            order = change_status(
                order,
                status,
                by=self.manager,
            )
        self.assertEqual(order.status, Order.Status.DELIVERED)
        self.assertEqual(order.history.count(), 4)

    def test_customer_cannot_cancel_confirmed_order(self):
        order = self.create_order()
        order = change_status(
            order,
            Order.Status.CONFIRMED,
            by=self.manager,
        )
        with self.assertRaises(OrderError):
            cancel_by_customer(order, self.user)

    def test_order_email(self):
        with self.captureOnCommitCallbacks(execute=True):
            self.create_order()
        self.assertEqual(len(mail.outbox), 1)
        self.assertEqual(mail.outbox[0].to, ["test@example.com"])

    def test_order_list_api(self):
        self.create_order()
        self.client.force_authenticate(user=self.user)
        response = self.client.get("/api/orders/")
        self.assertEqual(response.status_code, 200)

    def test_order_detail_api(self):
        order = self.create_order()
        self.client.force_authenticate(user=self.user)
        response = self.client.get(f"/api/orders/{order.pk}/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["id"], order.pk)

    def test_other_customer_cannot_view_order(self):
        order = self.create_order()
        other = User.objects.create_user(username="other_customer")
        self.client.force_authenticate(user=other)
        response = self.client.get(f"/api/orders/{order.pk}/")
        self.assertEqual(response.status_code, 404)

    def test_manager_orders_api(self):
        self.create_order()
        self.client.force_authenticate(user=self.manager)
        response = self.client.get("/api/manager/orders/")
        self.assertEqual(response.status_code, 200)

    def test_customer_cannot_access_manager_api(self):
        self.client.force_authenticate(user=self.user)
        response = self.client.get("/api/manager/orders/")
        self.assertEqual(response.status_code, 403)

    def test_manager_change_status_api(self):
        order = self.create_order()
        self.client.force_authenticate(user=self.manager)
        response = self.client.post(
            f"/api/manager/orders/{order.pk}/status/",
            {
                "status": "confirmed",
                "comment": "Заказ проверен",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        order.refresh_from_db()
        self.assertEqual(order.status, Order.Status.CONFIRMED)

    def test_jwt_token(self):
        response = self.client.post(
            "/api/token/",
            {
                "username": "test_customer",
                "password": "TestPassword123",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.assertIn("access", response.data)
        self.assertIn("refresh", response.data)

    def test_jwt_authenticated_request(self):
        response = self.client.post(
            "/api/token/",
            {
                "username": "test_customer",
                "password": "TestPassword123",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.client.credentials(HTTP_AUTHORIZATION="Bearer " + response.data["access"])
        response = self.client.get("/api/orders/")
        self.assertEqual(response.status_code, 200)

    def test_manager_cancel_requires_comment(self):
        order = self.create_order()
        self.client.force_authenticate(user=self.manager)

        response = self.client.post(
            f"/api/manager/orders/{order.pk}/status/",
            {"status": "cancelled"},
            format="json",
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn("comment", response.data)

        order.refresh_from_db()
        self.assertEqual(order.status, Order.Status.NEW)

    def test_manager_cancel_rejects_blank_comment(self):
        order = self.create_order()
        self.client.force_authenticate(user=self.manager)

        response = self.client.post(
            f"/api/manager/orders/{order.pk}/status/",
            {"status": "cancelled", "comment": "   "},
            format="json",
        )

        self.assertEqual(response.status_code, 400)

    def test_manager_cancel_with_comment(self):
        order = self.create_order()
        self.client.force_authenticate(user=self.manager)

        response = self.client.post(
            f"/api/manager/orders/{order.pk}/status/",
            {
                "status": "cancelled",
                "comment": "Отмена по просьбе покупателя",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 200)

        order.refresh_from_db()
        self.assertEqual(order.status, Order.Status.CANCELLED)

        self.product.refresh_from_db()
        self.assertEqual(self.product.stock, 10)

    def test_customer_can_cancel_field(self):
        order = self.create_order()
        self.client.force_authenticate(user=self.user)

        response = self.client.get(f"/api/orders/{order.pk}/")

        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.data["can_cancel"])
        self.assertEqual(response.data["allowed_transitions"], [])

    def test_manager_allowed_transitions(self):
        order = self.create_order()
        self.client.force_authenticate(user=self.manager)

        response = self.client.get(f"/api/manager/orders/{order.pk}/")

        self.assertEqual(response.status_code, 200)
        self.assertIn("confirmed", response.data["allowed_transitions"])
        self.assertNotIn("delivered", response.data["allowed_transitions"])

    def test_customer_cannot_change_manager_status(self):
        order = self.create_order()
        self.client.force_authenticate(user=self.user)

        response = self.client.post(
            f"/api/manager/orders/{order.pk}/status/",
            {"status": "confirmed"},
            format="json",
        )

        self.assertEqual(response.status_code, 403)

    def test_checkout_requires_delivery_method(self):
        self.client.force_authenticate(user=self.user)

        response = self.client.post(
            "/api/orders/checkout/",
            {
                "full_name": "Тестовый покупатель",
                "phone": "+79990000000",
                "email": "test@example.com",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn("delivery_method", response.data)
        self.assertEqual(Order.objects.count(), 0)
