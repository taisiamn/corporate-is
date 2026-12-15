from django.db import transaction

from .models import Cart, CartItem

SESSION_CART_KEY = "cart_id"


def get_cart(request):
    if request.user.is_authenticated:
        cart, _ = Cart.objects.get_or_create(user=request.user)
        return cart

    cart_id = request.session.get(SESSION_CART_KEY)

    cart = Cart.objects.filter(
        pk=cart_id,
        user__isnull=True,
    ).first()

    if cart is None:
        cart = Cart.objects.create()
        request.session[SESSION_CART_KEY] = cart.pk

    return cart


@transaction.atomic
def add_to_cart(cart, product, quantity=1):
    if quantity < 1:
        raise ValueError("Количество должно быть больше нуля.")

    if not product.is_active:
        raise ValueError("Товар недоступен.")

    Cart.objects.select_for_update().get(pk=cart.pk)

    item = CartItem.objects.filter(
        cart=cart,
        product=product,
    ).first()

    current_quantity = item.quantity if item else 0
    new_quantity = current_quantity + quantity

    if new_quantity > product.stock:
        raise ValueError("Недостаточно товара на складе.")

    if item is None:
        item = CartItem.objects.create(
            cart=cart,
            product=product,
            quantity=new_quantity,
        )
    else:
        item.quantity = new_quantity
        item.save(update_fields=["quantity"])

    return item


@transaction.atomic
def update_quantity(cart, product, quantity):
    Cart.objects.select_for_update().get(pk=cart.pk)

    if quantity < 0:
        raise ValueError("Некорректное количество.")

    if quantity == 0:
        remove_from_cart(cart, product)
        return None

    if not product.is_active:
        raise ValueError("Товар недоступен.")

    if quantity > product.stock:
        raise ValueError("Недостаточно товара на складе.")

    item, _ = CartItem.objects.update_or_create(
        cart=cart,
        product=product,
        defaults={"quantity": quantity},
    )

    return item


def remove_from_cart(cart, product):
    CartItem.objects.filter(
        cart=cart,
        product=product,
    ).delete()


def clear_cart(cart):
    cart.items.all().delete()


@transaction.atomic
def merge_carts(request, user):
    guest_cart_id = request.session.get(SESSION_CART_KEY)

    user_cart, _ = Cart.objects.get_or_create(user=user)

    guest_cart = Cart.objects.filter(
        pk=guest_cart_id,
        user__isnull=True,
    ).first()

    if guest_cart is None:
        request.session.pop(SESSION_CART_KEY, None)
        return user_cart

    Cart.objects.select_for_update().get(pk=user_cart.pk)

    for guest_item in guest_cart.items.select_related("product"):
        product = guest_item.product

        if not product.is_active or product.stock == 0:
            continue

        existing_item = user_cart.items.filter(
            product=product,
        ).first()

        existing_quantity = existing_item.quantity if existing_item else 0

        quantity = min(
            existing_quantity + guest_item.quantity,
            product.stock,
        )

        CartItem.objects.update_or_create(
            cart=user_cart,
            product=product,
            defaults={"quantity": quantity},
        )

    guest_cart.delete()
    request.session.pop(SESSION_CART_KEY, None)

    return user_cart


@transaction.atomic
def merge_guest_items(cart, items):
    from catalog.models import Product

    Cart.objects.select_for_update().get(pk=cart.pk)

    for line in items:
        product = Product.objects.filter(
            pk=line["product"],
            is_active=True,
            stock__gt=0,
        ).first()

        if product is None:
            continue

        existing_item = CartItem.objects.filter(
            cart=cart,
            product=product,
        ).first()

        existing_quantity = existing_item.quantity if existing_item else 0

        quantity = min(
            existing_quantity + line["quantity"],
            product.stock,
        )

        CartItem.objects.update_or_create(
            cart=cart,
            product=product,
            defaults={"quantity": quantity},
        )

    return cart
