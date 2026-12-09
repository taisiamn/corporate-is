from django.contrib import messages
from django.contrib.auth.decorators import login_required
from django.shortcuts import get_object_or_404, redirect, render
from django.views.decorators.http import require_POST

from cart.services import get_cart

from .forms import CheckoutForm
from .models import Order
from .services import OrderError, cancel_by_customer, place_order


@login_required
def checkout(request):
    cart = get_cart(request)

    if not cart.items.exists():
        messages.warning(request, "Ваша корзина пуста.")
        return redirect("cart:detail")

    initial = {
        "full_name": request.user.get_full_name(),
        "phone": request.user.phone,
        "email": request.user.email,
    }

    form = CheckoutForm(
        request.POST if request.method == "POST" else None,
        initial=initial,
    )

    if request.method == "POST" and form.is_valid():
        try:
            order = place_order(
                user=request.user,
                cart=cart,
                **form.cleaned_data,
            )
        except OrderError as error:
            form.add_error(None, str(error))
        else:
            messages.success(
                request,
                "Ваш заказ успешно оформлен.",
            )

            return redirect(
                "orders:detail",
                pk=order.pk,
            )

    return render(
        request,
        "orders/checkout.html",
        {
            "form": form,
            "cart": cart,
            "items": cart.items.select_related("product"),
        },
    )


@login_required
def order_list(request):
    orders = Order.objects.filter(
        user=request.user,
    ).prefetch_related("items")

    return render(
        request,
        "orders/list.html",
        {"orders": orders},
    )


@login_required
def order_detail(request, pk):
    order = get_object_or_404(
        Order.objects.prefetch_related("items", "history"),
        pk=pk,
        user=request.user,
    )

    return render(
        request,
        "orders/detail.html",
        {"order": order},
    )


@login_required
@require_POST
def order_cancel(request, pk):
    order = get_object_or_404(
        Order,
        pk=pk,
        user=request.user,
    )

    try:
        cancel_by_customer(order, request.user)
    except OrderError as error:
        messages.error(request, str(error))
    else:
        messages.success(request, "Заказ отменён.")

    return redirect("orders:detail", pk=order.pk)
