from django.contrib import messages
from django.shortcuts import get_object_or_404, redirect, render
from django.views.decorators.http import require_POST

from catalog.models import Product

from .services import (
    add_to_cart,
    clear_cart,
    get_cart,
    remove_from_cart,
    update_quantity,
)


def cart_detail(request):
    cart = get_cart(request)

    return render(
        request,
        "cart/detail.html",
        {
            "cart": cart,
            "items": cart.items.select_related("product"),
        },
    )


@require_POST
def cart_add(request, product_id):
    product = get_object_or_404(
        Product,
        pk=product_id,
        is_active=True,
    )

    cart = get_cart(request)

    try:
        quantity = int(request.POST.get("quantity", 1))
        add_to_cart(cart, product, quantity)
    except ValueError as error:
        messages.error(request, str(error))
    else:
        messages.success(
            request,
            f"Товар «{product.name}» добавлен в корзину.",
        )

    return redirect("cart:detail")


@require_POST
def cart_update(request, product_id):
    product = get_object_or_404(Product, pk=product_id)
    cart = get_cart(request)

    try:
        quantity = int(request.POST.get("quantity", 1))
        update_quantity(cart, product, quantity)
    except ValueError as error:
        messages.error(request, str(error))
    else:
        messages.success(request, "Корзина обновлена.")

    return redirect("cart:detail")


@require_POST
def cart_remove(request, product_id):
    product = get_object_or_404(Product, pk=product_id)

    remove_from_cart(get_cart(request), product)

    messages.success(request, "Товар удалён из корзины.")

    return redirect("cart:detail")


@require_POST
def cart_clear(request):
    clear_cart(get_cart(request))

    messages.success(request, "Корзина очищена.")

    return redirect("cart:detail")
