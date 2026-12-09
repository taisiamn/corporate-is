from decimal import Decimal

from django.db.models import Avg, Count, F, Sum
from django.db.models.functions import TruncDay

from .models import Order, OrderItem


def build_sales_report(date_from, date_to):
    orders = Order.objects.filter(
        created_at__date__range=(date_from, date_to),
    ).order_by()

    active_orders = orders.exclude(
        status=Order.Status.CANCELLED,
    )

    total_orders = orders.count()

    summary = active_orders.aggregate(
        active_count=Count("id"),
        revenue=Sum("total", default=Decimal("0.00")),
        average_check=Avg("total", default=Decimal("0.00")),
    )

    products = (
        OrderItem.objects.filter(order__in=active_orders)
        .order_by()
        .values("product_id", "product__name")
        .annotate(
            sold_quantity=Sum("quantity"),
            revenue=Sum(F("price") * F("quantity")),
        )
    )

    top_quantity = list(products.order_by("-sold_quantity", "product_id")[:10])

    top_revenue = list(products.order_by("-revenue", "product_id")[:10])

    status_counts = {
        row["status"]: row["count"]
        for row in orders.values("status").annotate(
            count=Count("id"),
        )
    }

    status_stats = [
        {
            "label": label,
            "count": status_counts.get(value, 0),
        }
        for value, label in Order.Status.choices
    ]

    delivery_counts = {
        row["delivery_method"]: row["count"]
        for row in orders.values("delivery_method").annotate(
            count=Count("id"),
        )
    }

    delivery_stats = [
        {
            "label": label,
            "count": delivery_counts.get(value, 0),
        }
        for value, label in Order.Delivery.choices
    ]

    daily_stats = list(
        active_orders.annotate(day=TruncDay("created_at"))
        .values("day")
        .annotate(
            count=Count("id"),
            revenue=Sum("total"),
        )
        .order_by("day")
    )

    return {
        "total_orders": total_orders,
        "active_orders": summary["active_count"],
        "cancelled_orders": total_orders - summary["active_count"],
        "revenue": summary["revenue"],
        "average_check": summary["average_check"],
        "top_quantity": top_quantity,
        "top_revenue": top_revenue,
        "status_stats": status_stats,
        "delivery_stats": delivery_stats,
        "daily_stats": daily_stats,
    }
