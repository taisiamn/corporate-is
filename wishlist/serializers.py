from rest_framework import serializers

from .models import WishlistItem


class WishlistItemSerializer(serializers.ModelSerializer):
    product_id = serializers.IntegerField(read_only=True)
    name = serializers.CharField(source="product.name", read_only=True)
    slug = serializers.CharField(source="product.slug", read_only=True)
    price = serializers.DecimalField(
        source="product.price",
        max_digits=10,
        decimal_places=2,
        read_only=True,
    )
    is_active = serializers.BooleanField(
        source="product.is_active",
        read_only=True,
    )

    class Meta:
        model = WishlistItem
        fields = [
            "id",
            "product_id",
            "name",
            "slug",
            "price",
            "is_active",
            "created_at",
        ]


class WishlistProductSerializer(serializers.Serializer):
    product_id = serializers.IntegerField(min_value=1)
