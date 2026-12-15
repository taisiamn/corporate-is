from rest_framework import serializers


class CartAddSerializer(serializers.Serializer):
    product_id = serializers.IntegerField(min_value=1)
    quantity = serializers.IntegerField(min_value=1, default=1)


class CartUpdateSerializer(serializers.Serializer):
    quantity = serializers.IntegerField(min_value=0)


class CartMergeItemSerializer(serializers.Serializer):
    product = serializers.IntegerField(min_value=1)
    quantity = serializers.IntegerField(min_value=1, max_value=99)


class CartMergeSerializer(serializers.Serializer):
    items = CartMergeItemSerializer(many=True, max_length=100)


class CartItemSerializer(serializers.Serializer):
    product_id = serializers.IntegerField()
    name = serializers.CharField(source="product.name")
    slug = serializers.CharField(source="product.slug")

    image = serializers.ImageField(
        source="product.image",
        allow_null=True,
        read_only=True,
    )

    stock = serializers.IntegerField(
        source="product.stock",
        read_only=True,
    )

    price = serializers.DecimalField(
        source="product.price",
        max_digits=12,
        decimal_places=2,
    )

    quantity = serializers.IntegerField()
    total = serializers.SerializerMethodField()

    def get_total(self, obj) -> str:
        return str(obj.product.price * obj.quantity)


class CartSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    items = CartItemSerializer(many=True)
    total_quantity = serializers.SerializerMethodField()
    total = serializers.SerializerMethodField()

    def get_total_quantity(self, obj) -> int:
        return sum(item.quantity for item in obj.items.all())

    def get_total(self, obj) -> str:
        return str(obj.total_price)
