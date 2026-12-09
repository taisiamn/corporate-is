from django.contrib import messages
from django.contrib.auth.decorators import login_required
from django.shortcuts import redirect, render
from django.views.decorators.http import require_POST

from .services import (
    add_to_wishlist,
    get_wishlist,
    remove_from_wishlist,
)


@login_required
def wishlist_list(request):
    return render(
        request,
        "wishlist/list.html",
        {"items": get_wishlist(request.user)},
    )


@login_required
@require_POST
def wishlist_add(request, product_id):
    item, created = add_to_wishlist(
        request.user,
        product_id,
    )

    if created:
        messages.success(request, "Товар добавлен в избранное.")
    else:
        messages.info(request, "Товар уже находится в избранном.")

    return redirect("wishlist:list")


@login_required
@require_POST
def wishlist_remove(request, product_id):
    remove_from_wishlist(
        request.user,
        product_id,
    )

    messages.success(request, "Товар удалён из избранного.")

    return redirect("wishlist:list")
