from rest_framework import serializers

from .models import Order, OrderItem, OrderStatusLog
from .permissions import is_manager
from .validators import normalize_phone


class OrderItemSerializer(serializers.ModelSerializer):
    total = serializers.DecimalField(
        max_digits=12,
        decimal_places=2,
        read_only=True,
    )

    class Meta:
        model = OrderItem
        fields = (
            "id",
            "product",
            "product_name",
            "price",
            "quantity",
            "total",
        )


class OrderStatusLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderStatusLog
        fields = (
            "from_status",
            "to_status",
            "comment",
            "created_at",
        )


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    history = OrderStatusLogSerializer(many=True, read_only=True)

    status_display = serializers.CharField(
        source="get_status_display",
        read_only=True,
    )

    delivery_display = serializers.CharField(
        source="get_delivery_method_display",
        read_only=True,
    )

    can_cancel = serializers.SerializerMethodField()
    allowed_transitions = serializers.SerializerMethodField()

    class Meta:
        model = Order
        fields = (
            "id",
            "status",
            "status_display",
            "full_name",
            "phone",
            "email",
            "delivery_method",
            "delivery_display",
            "address",
            "comment",
            "subtotal",
            "discount",
            "delivery_cost",
            "total",
            "items",
            "history",
            "can_cancel",
            "allowed_transitions",
            "created_at",
            "updated_at",
        )

    def get_can_cancel(self, obj) -> bool:
        request = self.context.get("request")

        return bool(
            request
            and request.user.is_authenticated
            and request.user.pk == obj.user_id
            and obj.can_be_cancelled_by_customer
        )

    def get_allowed_transitions(self, obj) -> list[str]:
        request = self.context.get("request")

        if request is None or not is_manager(request.user):
            return []

        return [value for value in Order.Status.values if obj.can_change_to(value)]


class CheckoutSerializer(serializers.Serializer):
    full_name = serializers.CharField(max_length=200)
    phone = serializers.CharField(max_length=20)
    email = serializers.EmailField()

    delivery_method = serializers.ChoiceField(
        choices=Order.Delivery.choices,
        required=True,
    )

    address = serializers.CharField(
        max_length=300,
        required=False,
        allow_blank=True,
        default="",
    )

    comment = serializers.CharField(
        required=False,
        allow_blank=True,
        default="",
    )

    promo_code = serializers.CharField(
        max_length=30,
        required=False,
        allow_blank=True,
        default="",
    )

    def validate_phone(self, value):
        return normalize_phone(value)

    def validate(self, attrs):
        if (
            attrs["delivery_method"] == Order.Delivery.COURIER
            and not attrs["address"].strip()
        ):
            raise serializers.ValidationError({"address": "Укажите адрес доставки."})

        return attrs


class ManagerOrderSerializer(OrderSerializer):
    username = serializers.CharField(
        source="user.username",
        read_only=True,
    )

    allowed_statuses = serializers.SerializerMethodField()

    class Meta(OrderSerializer.Meta):
        fields = OrderSerializer.Meta.fields + (
            "username",
            "allowed_statuses",
        )

    def get_allowed_statuses(self, obj) -> list[str]:
        return [value for value in Order.Status.values if obj.can_change_to(value)]


class OrderChangeStatusSerializer(serializers.Serializer):
    status = serializers.ChoiceField(
        choices=Order.Status.choices,
    )

    comment = serializers.CharField(
        max_length=300,
        required=False,
        allow_blank=True,
        default="",
    )

    def validate(self, attrs):
        if attrs["status"] == Order.Status.CANCELLED and not attrs["comment"].strip():
            raise serializers.ValidationError(
                {"comment": "Укажите причину отмены заказа."}
            )

        return attrs
