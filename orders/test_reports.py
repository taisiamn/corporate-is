from datetime import timedelta
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.contrib.auth.models import Permission
from django.test import TestCase
from django.urls import reverse
from django.utils import timezone

from .models import Order
from .report_forms import SalesReportForm
from .report_services import build_sales_report


class SalesReportTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        User = get_user_model()

        cls.customer = User.objects.create_user(
            username="report_customer",
            password="test-password",
        )

        cls.manager = User.objects.create_user(
            username="report_manager",
            password="test-password",
        )

        permission = Permission.objects.get(
            content_type__app_label="orders",
            codename="view_order",
        )

        cls.manager.user_permissions.add(permission)

    def setUp(self):
        self.today = timezone.localdate()
        self.date_from = self.today - timedelta(days=29)

    def create_order(self, total, status=Order.Status.NEW):
        return Order.objects.create(
            user=self.customer,
            full_name="Test Customer",
            phone="+79990000000",
            email="customer@example.com",
            delivery_method=Order.Delivery.PICKUP,
            status=status,
            subtotal=Decimal(total),
            discount=Decimal("0.00"),
            delivery_cost=Decimal("0.00"),
            total=Decimal(total),
        )

    def test_empty_report(self):
        report = build_sales_report(self.date_from, self.today)

        self.assertEqual(report["total_orders"], 0)
        self.assertEqual(report["revenue"], Decimal("0.00"))
        self.assertEqual(report["average_check"], Decimal("0.00"))

    def test_revenue_and_average(self):
        self.create_order("1000.00")
        self.create_order("3000.00")

        report = build_sales_report(self.date_from, self.today)

        self.assertEqual(report["total_orders"], 2)
        self.assertEqual(report["revenue"], Decimal("4000.00"))
        self.assertEqual(report["average_check"], Decimal("2000.00"))

    def test_cancelled_order_excluded(self):
        self.create_order("1000.00")
        self.create_order("5000.00", Order.Status.CANCELLED)

        report = build_sales_report(self.date_from, self.today)

        self.assertEqual(report["total_orders"], 2)
        self.assertEqual(report["active_orders"], 1)
        self.assertEqual(report["cancelled_orders"], 1)
        self.assertEqual(report["revenue"], Decimal("1000.00"))
        self.assertEqual(report["average_check"], Decimal("1000.00"))

    def test_date_filter(self):
        order = self.create_order("1000.00")

        Order.objects.filter(pk=order.pk).update(
            created_at=timezone.now() - timedelta(days=60)
        )

        report = build_sales_report(self.date_from, self.today)

        self.assertEqual(report["total_orders"], 0)

    def test_invalid_period(self):
        form = SalesReportForm(
            {
                "date_from": self.today,
                "date_to": self.date_from,
            }
        )

        self.assertFalse(form.is_valid())

    def test_manager_access(self):
        self.client.force_login(self.manager)

        response = self.client.get(reverse("orders:sales_report"))

        self.assertEqual(response.status_code, 200)

    def test_customer_access_denied(self):
        self.client.force_login(self.customer)

        response = self.client.get(reverse("orders:sales_report"))

        self.assertEqual(response.status_code, 403)

    def test_guest_redirect(self):
        response = self.client.get(reverse("orders:sales_report"))

        self.assertEqual(response.status_code, 302)

    def test_csv_export(self):
        self.create_order("1500.00")
        self.client.force_login(self.manager)

        response = self.client.get(reverse("orders:sales_report_csv"))

        self.assertEqual(response.status_code, 200)
        self.assertIn("text/csv", response["Content-Type"])
        self.assertIn("attachment", response["Content-Disposition"])
        self.assertContains(response, "1500.00")

    def test_csv_customer_denied(self):
        self.client.force_login(self.customer)

        response = self.client.get(reverse("orders:sales_report_csv"))

        self.assertEqual(response.status_code, 403)

    def test_csv_invalid_period(self):
        self.client.force_login(self.manager)

        response = self.client.get(
            reverse("orders:sales_report_csv"),
            {
                "date_from": self.today,
                "date_to": self.date_from,
            },
        )

        self.assertEqual(response.status_code, 400)

    def test_constant_query_count(self):
        self.create_order("1000.00")

        with self.assertNumQueries(7):
            build_sales_report(self.date_from, self.today)

        for _ in range(20):
            self.create_order("2000.00")

        with self.assertNumQueries(7):
            build_sales_report(self.date_from, self.today)

    def test_product_rankings(self):
        from catalog.models import Category, Product

        from .models import OrderItem

        category = Category.objects.create(
            name="Тестовая категория",
            slug="report-category",
        )

        first = Product.objects.create(
            category=category,
            name="Товар A",
            slug="report-product-a",
            sku="REPORT001",
            price=Decimal("100.00"),
            stock=100,
        )

        second = Product.objects.create(
            category=category,
            name="Товар B",
            slug="report-product-b",
            sku="REPORT002",
            price=Decimal("1000.00"),
            stock=100,
        )

        order = self.create_order("2300.00")

        OrderItem.objects.create(
            order=order,
            product=first,
            product_name=first.name,
            price=Decimal("100.00"),
            quantity=3,
        )

        OrderItem.objects.create(
            order=order,
            product=second,
            product_name=second.name,
            price=Decimal("1000.00"),
            quantity=2,
        )

        cancelled = self.create_order(
            "50000.00",
            Order.Status.CANCELLED,
        )

        OrderItem.objects.create(
            order=cancelled,
            product=second,
            product_name=second.name,
            price=Decimal("1000.00"),
            quantity=50,
        )

        report = build_sales_report(self.date_from, self.today)

        self.assertEqual(
            report["top_quantity"][0]["product_id"],
            first.pk,
        )

        self.assertEqual(
            report["top_quantity"][0]["sold_quantity"],
            3,
        )

        self.assertEqual(
            report["top_revenue"][0]["product_id"],
            second.pk,
        )

        self.assertEqual(
            report["top_revenue"][0]["revenue"],
            Decimal("2000.00"),
        )

        self.assertEqual(
            report["revenue"],
            Decimal("2300.00"),
        )
