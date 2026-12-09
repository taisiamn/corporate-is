from django.shortcuts import get_object_or_404

from catalog.models import Product

from .models import WishlistItem


def get_wishlist(user):
    return WishlistItem.objects.filter(
        user=user,
    ).select_related("product", "product__category")


def add_to_wishlist(user, product_id):
    product = get_object_or_404(
        Product,
        pk=product_id,
        is_active=True,
    )

    return WishlistItem.objects.get_or_create(
        user=user,
        product=product,
    )


def remove_from_wishlist(user, product_id):
    item = get_object_or_404(
        WishlistItem,
        user=user,
        product_id=product_id,
    )

    item.delete()
