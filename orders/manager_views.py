from django.contrib import messages
from django.contrib.auth.decorators import login_required
from django.core.exceptions import PermissionDenied
from django.shortcuts import get_object_or_404, redirect, render
from django.views.decorators.http import require_POST

from .models import Order
from .permissions import is_manager
from .services import OrderError, change_status


@login_required
def manager_list(request):
    if not is_manager(request.user):
        raise PermissionDenied

    orders = Order.objects.select_related("user")

    status = request.GET.get("status", "")

    if status in Order.Status.values:
        orders = orders.filter(status=status)

    return render(
        request,
        "orders/manager_list.html",
        {
            "orders": orders,
            "statuses": Order.Status.choices,
            "selected_status": status,
        },
    )


@login_required
def manager_detail(request, pk):
    if not is_manager(request.user):
        raise PermissionDenied

    order = get_object_or_404(
        Order.objects.prefetch_related("items", "history"),
        pk=pk,
    )

    allowed_statuses = [
        (value, label)
        for value, label in Order.Status.choices
        if order.can_change_to(value)
    ]

    return render(
        request,
        "orders/manager_detail.html",
        {
            "order": order,
            "allowed_statuses": allowed_statuses,
        },
    )


@login_required
@require_POST
def manager_change_status(request, pk):
    if not is_manager(request.user):
        raise PermissionDenied

    order = get_object_or_404(Order, pk=pk)

    status = request.POST.get("status", "")
    comment = request.POST.get("comment", "").strip()

    if len(comment) > 300:
        messages.error(request, "Комментарий слишком длинный.")
        return redirect("orders:manager_detail", pk=pk)

    try:
        change_status(
            order,
            status,
            by=request.user,
            comment=comment,
        )
    except OrderError as error:
        messages.error(request, str(error))
    else:
        messages.success(request, "Статус заказа изменён.")

    return redirect("orders:manager_detail", pk=pk)
