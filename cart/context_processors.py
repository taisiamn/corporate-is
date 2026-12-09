from django.db.models import Sum

from .models import Cart


def cart_counter(request):
    if request.user.is_authenticated:
        cart = Cart.objects.filter(
            user=request.user,
        ).first()
    else:
        cart = Cart.objects.filter(
            pk=request.session.get("cart_id"),
            user__isnull=True,
        ).first()

    count = 0

    if cart:
        count = (
            cart.items.aggregate(
                total=Sum("quantity"),
            )["total"]
            or 0
        )

    return {"cart_count": count}
