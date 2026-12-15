import { useState } from 'react'
import { Link, Navigate } from 'react-router'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'

import { useAuth } from '../auth/AuthContext'
import { useCart } from '../cart/CartContext'
import { checkoutOrder } from '../orders/ordersApi'
import { checkoutSchema } from '../schemas/checkout'
import type { CheckoutFormData } from '../schemas/checkout'
import type { Order } from '../api/client'
import { formatPrice } from '../lib/format'

export default function CheckoutPage() {
  const auth = useAuth()
  const cart = useCart()
  const queryClient = useQueryClient()

  const [serverError, setServerError] = useState('')
  const [order, setOrder] = useState<Order | null>(null)

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<CheckoutFormData>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      full_name: [
        auth.user?.last_name,
        auth.user?.first_name,
      ].filter(Boolean).join(' '),
      phone: '',
      email: auth.user?.email ?? '',
      delivery_method: 'pickup',
      address: '',
      comment: '',
      promo_code: '',
    },
  })

  const deliveryMethod = useWatch({
    control,
    name: 'delivery_method',
  })

  async function onSubmit(values: CheckoutFormData) {
    setServerError('')

    try {
      const result = await checkoutOrder(values)
      setOrder(result)

      await Promise.allSettled([
        cart.refreshCart(),
        queryClient.invalidateQueries({
          queryKey: ['products'],
        }),
        queryClient.invalidateQueries({
          queryKey: ['product'],
        }),
      ])
    } catch (error) {
      setServerError(
        error instanceof Error
          ? error.message
          : 'Не удалось оформить заказ',
      )
    }
  }

  if (auth.isLoading) {
    return <main className="container">Загрузка...</main>
  }

  if (!auth.user) {
    return <Navigate to="/login?next=/checkout" replace />
  }

  if (order) {
    return (
      <main className="container checkout-page">
        <section className="checkout-success">
          <div className="success-icon">✓</div>
          <h1>Заказ успешно оформлен!</h1>
          <h2>Заказ №{order.id}</h2>

          <p>
            Спасибо за покупку в TechStore!
          </p>

          <p>
            Подтверждение отправляется на {order.email}.
          </p>

          <div className="cart-summary-row">
            <span>Сумма товаров</span>
            <strong>{formatPrice(order.subtotal)}</strong>
          </div>

          <div className="cart-summary-row">
            <span>Скидка</span>
            <strong>
              {formatPrice(order.discount ?? '0')}
            </strong>
          </div>

          <div className="cart-summary-row">
            <span>Доставка</span>
            <strong>
              {formatPrice(order.delivery_cost ?? '0')}
            </strong>
          </div>

          <div className="cart-summary-row cart-total">
            <span>Итого</span>
            <strong>{formatPrice(order.total)}</strong>
          </div>

          <Link
            to={`/orders/${order.id}`}
            className="cart-primary"
          >
            Посмотреть заказ
          </Link>

          <Link to="/" className="cart-primary">
            Продолжить покупки
          </Link>
        </section>
      </main>
    )
  }

  if (cart.isLoading) {
    return <main className="container">Загрузка корзины...</main>
  }

  if (cart.error && cart.items.length === 0) {
    return (
      <main className="container checkout-page">
        <p role="alert">{cart.error}</p>
        <Link to="/cart">Вернуться в корзину</Link>
      </main>
    )
  }

  if (cart.items.length === 0) {
    return <Navigate to="/cart" replace />
  }

  return (
    <main className="container checkout-page">
      <Link to="/cart" className="back-link">
        ← Вернуться в корзину
      </Link>

      <h1>Оформление заказа</h1>

      <form
        className="checkout-layout"
        onSubmit={handleSubmit(onSubmit)}
        noValidate
      >
        <section className="checkout-card auth-form">
          <h2>Контактные данные</h2>

          {serverError && (
            <div className="auth-error" role="alert">
              {serverError}
            </div>
          )}

          <label>
            ФИО получателя
            <input
              {...register('full_name')}
              placeholder="Иванов Иван Иванович"
            />
            {errors.full_name && (
              <span className="field-error">
                {errors.full_name.message}
              </span>
            )}
          </label>

          <label>
            Телефон
            <input
              {...register('phone')}
              type="tel"
              placeholder="+7 (999) 123-45-67"
            />
            {errors.phone && (
              <span className="field-error">
                {errors.phone.message}
              </span>
            )}
          </label>

          <label>
            Электронная почта
            <input
              {...register('email')}
              type="email"
            />
            {errors.email && (
              <span className="field-error">
                {errors.email.message}
              </span>
            )}
          </label>

          <h2>Способ получения</h2>

          <label className="delivery-option">
            <input
              {...register('delivery_method')}
              type="radio"
              value="pickup"
            />
            <span>Самовывоз — бесплатно</span>
          </label>

          <label className="delivery-option">
            <input
              {...register('delivery_method')}
              type="radio"
              value="courier"
            />
            <span>Курьерская доставка</span>
          </label>

          {deliveryMethod === 'courier' && (
            <label>
              Адрес доставки
              <input
                {...register('address')}
                placeholder="Город, улица, дом, квартира"
              />
              {errors.address && (
                <span className="field-error">
                  {errors.address.message}
                </span>
              )}
            </label>
          )}

          <label>
            Комментарий к заказу
            <textarea
              {...register('comment')}
              rows={4}
              placeholder="Дополнительная информация"
            />
          </label>
        </section>

        <aside className="cart-summary">
          <h2>Ваш заказ</h2>

          {cart.items.map((item) => (
            <div
              className="cart-summary-row"
              key={item.product_id}
            >
              <span>
                {item.name} × {item.quantity}
              </span>
              <strong>
                {formatPrice(
                  Number(item.price) * item.quantity,
                )}
              </strong>
            </div>
          ))}

          <div className="cart-summary-row">
            <span>Сумма товаров</span>
            <strong>{formatPrice(cart.total)}</strong>
          </div>

          <label className="checkout-promo">
            Промокод
            <input
              {...register('promo_code')}
              placeholder="Введите промокод"
            />
            {errors.promo_code && (
              <span className="field-error">
                {errors.promo_code.message}
              </span>
            )}
          </label>

          <p className="cart-note">
            Самовывоз бесплатный. Курьерская доставка —
            500 ₽, бесплатно при сумме от 5 000 ₽
            после применения скидки.
          </p>

          <p className="cart-note">
            Итоговая стоимость с учётом скидки и доставки
            рассчитывается сервером.
          </p>

          <button
            className="cart-primary"
            type="submit"
            disabled={isSubmitting || cart.isLoading}
          >
            {isSubmitting
              ? 'Оформляем заказ...'
              : 'Подтвердить заказ'}
          </button>
        </aside>
      </form>
    </main>
  )
}
