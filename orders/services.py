import logging
from decimal import Decimal

from django.conf import settings
from django.core.mail import send_mail
from django.db import transaction
from django.db.models import F

from cart.models import Cart
from catalog.models import Product

from .models import Order, OrderItem, OrderStatusLog, PromoCode

logger = logging.getLogger(__name__)

COURIER_COST = Decimal("500.00")
FREE_DELIVERY_FROM = Decimal("5000.00")


class OrderError(Exception):
    pass


def get_valid_promo(code, *, lock=False):
    queryset = PromoCode.objects.all()

    if lock:
        queryset = queryset.select_for_update()

    promo = queryset.filter(
        code=code.strip().upper(),
    ).first()

    if promo is None or not promo.is_valid_now():
        raise OrderError("Промокод не найден или больше не действует.")

    return promo


def delivery_cost_for(method, amount):
    if method == Order.Delivery.COURIER and amount < FREE_DELIVERY_FROM:
        return COURIER_COST

    return Decimal("0.00")


def send_order_email(order_id):
    try:
        order = Order.objects.get(pk=order_id)

        send_mail(
            subject=f"TechStore: заказ №{order.pk}",
            message=(
                f"Здравствуйте, {order.full_name}!\n\n"
                f"Ваш заказ №{order.pk} успешно оформлен.\n"
                f"Сумма товаров: {order.subtotal} руб.\n"
                f"Скидка: {order.discount} руб.\n"
                f"Доставка: {order.delivery_cost} руб.\n"
                f"Итого: {order.total} руб.\n\n"
                "Спасибо за покупку в TechStore!"
            ),
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[order.email],
            fail_silently=False,
        )

    except Exception:
        logger.exception(
            "Не удалось отправить письмо по заказу %s",
            order_id,
        )


@transaction.atomic
def place_order(
    *,
    user,
    cart,
    delivery_method,
    full_name,
    phone,
    email,
    address="",
    comment="",
    promo_code="",
):
    if not user.is_authenticated:
        raise OrderError("Необходимо войти в аккаунт.")

    cart = Cart.objects.select_for_update().get(
        pk=cart.pk,
    )

    if cart.user_id != user.pk:
        raise OrderError("Корзина принадлежит другому пользователю.")

    if delivery_method not in Order.Delivery.values:
        raise OrderError("Некорректный способ доставки.")

    if delivery_method == Order.Delivery.COURIER and not address.strip():
        raise OrderError("Укажите адрес доставки.")

    items = list(cart.items.all())

    if not items:
        raise OrderError("Корзина пуста.")

    products = {
        product.pk: product
        for product in Product.objects.select_for_update()
        .filter(pk__in=[item.product_id for item in items])
        .order_by("pk")
    }

    for item in items:
        product = products[item.product_id]

        if not product.is_active:
            raise OrderError(f"Товар «{product.name}» снят с продажи.")

        if product.stock < item.quantity:
            raise OrderError(
                f"Товара «{product.name}» осталось только {product.stock} шт."
            )

    promo = None

    if promo_code.strip():
        promo = get_valid_promo(
            promo_code,
            lock=True,
        )

    subtotal = sum(products[item.product_id].price * item.quantity for item in items)

    discount = Decimal("0.00")

    if promo:
        discount = (subtotal * promo.discount_percent / 100).quantize(Decimal("0.01"))

    delivery_cost = delivery_cost_for(
        delivery_method,
        subtotal - discount,
    )

    order = Order.objects.create(
        user=user,
        full_name=full_name,
        phone=phone,
        email=email,
        delivery_method=delivery_method,
        address=address.strip(),
        comment=comment,
        promo_code=promo,
        subtotal=subtotal,
        discount=discount,
        delivery_cost=delivery_cost,
        total=subtotal - discount + delivery_cost,
    )

    OrderItem.objects.bulk_create(
        [
            OrderItem(
                order=order,
                product=products[item.product_id],
                product_name=products[item.product_id].name,
                price=products[item.product_id].price,
                quantity=item.quantity,
            )
            for item in items
        ]
    )

    for item in items:
        Product.objects.filter(
            pk=item.product_id,
        ).update(
            stock=F("stock") - item.quantity,
        )

    if promo:
        PromoCode.objects.filter(
            pk=promo.pk,
        ).update(
            used_count=F("used_count") + 1,
        )

    OrderStatusLog.objects.create(
        order=order,
        from_status="",
        to_status=Order.Status.NEW,
        changed_by=user,
        comment="Заказ оформлен",
    )

    cart.items.all().delete()

    transaction.on_commit(lambda: send_order_email(order.pk))

    return order


@transaction.atomic
def change_status(order, status, *, by, comment=""):
    order = Order.objects.select_for_update().get(
        pk=order.pk,
    )

    if not order.can_change_to(status):
        raise OrderError("Недопустимый переход между статусами.")

    previous_status = order.status

    if status == Order.Status.CANCELLED:
        items = order.items.order_by("product_id")

        for item in items:
            Product.objects.filter(
                pk=item.product_id,
            ).update(
                stock=F("stock") + item.quantity,
            )

    order.status = status

    order.save(
        update_fields=["status", "updated_at"],
    )

    OrderStatusLog.objects.create(
        order=order,
        from_status=previous_status,
        to_status=status,
        changed_by=by,
        comment=comment,
    )

    return order


@transaction.atomic
def cancel_by_customer(order, user):
    order = Order.objects.select_for_update().get(
        pk=order.pk,
    )

    if order.user_id != user.pk:
        raise OrderError("Это не ваш заказ.")

    if order.status != Order.Status.NEW:
        raise OrderError("Можно отменить только новый заказ.")

    return change_status(
        order,
        Order.Status.CANCELLED,
        by=user,
        comment="Отменён покупателем",
    )
