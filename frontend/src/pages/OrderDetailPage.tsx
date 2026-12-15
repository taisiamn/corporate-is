import { useState } from 'react'
import { Link, Navigate, useParams } from 'react-router'
import {
  useQuery,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query'

import { useAuth } from '../auth/AuthContext'
import { fetchOrder, cancelOrder } from '../orders/ordersApi'
import { formatPrice, formatDate } from '../lib/format'
import OrderStatus from '../components/OrderStatus'

const statusLabels: Record<string, string> = {
  new: 'Новый',
  confirmed: 'Подтверждён',
  shipped: 'Передан в доставку',
  delivered: 'Доставлен',
  cancelled: 'Отменён',
}

export default function OrderDetailPage() {
  const auth = useAuth()
  const { id } = useParams()
  const orderId = Number(id)
  const queryClient = useQueryClient()

  const [showConfirm, setShowConfirm] = useState(false)

  const queryKey = ['order', auth.user?.username, orderId]

  const query = useQuery({
    queryKey,
    queryFn: () => fetchOrder(orderId),
    enabled:
      auth.isAuthenticated &&
      !auth.isLoading &&
      Number.isInteger(orderId) &&
      orderId > 0,
  })

  const cancellation = useMutation({
    mutationFn: () => cancelOrder(orderId),
    onSuccess: async (data) => {
      queryClient.setQueryData(queryKey, data)
      setShowConfirm(false)

      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['orders'],
        }),
        queryClient.invalidateQueries({
          queryKey: ['products'],
        }),
        queryClient.invalidateQueries({
          queryKey: ['product'],
        }),
      ])
    },
  })

  if (auth.isLoading) {
    return <main className="container">Загрузка...</main>
  }

  if (!auth.isAuthenticated) {
    return <Navigate to="/login?next=/orders" replace />
  }

  if (!Number.isInteger(orderId) || orderId <= 0) {
    return (
      <main className="container orders-page">
        <h1>Заказ не найден</h1>
        <Link to="/orders">Вернуться к заказам</Link>
      </main>
    )
  }

  if (query.isPending) {
    return <main className="container">Загрузка заказа...</main>
  }

  if (query.isError || !query.data) {
    return (
      <main className="container orders-page">
        <h1>Не удалось загрузить заказ</h1>
        <p>Заказ не существует или недоступен.</p>
        <Link to="/orders">Вернуться к заказам</Link>
      </main>
    )
  }

  const order = query.data

  return (
    <main className="container orders-page">
      <Link to="/orders" className="back-link">
        ← Мои заказы
      </Link>

      <div className="orders-heading">
        <h1>Заказ №{order.id}</h1>
        <OrderStatus
          status={order.status}
          label={order.status_display}
        />
      </div>

      <p>Дата оформления: {formatDate(order.created_at)}</p>

      <div className="checkout-layout">
        <div className="orders-list">
          <section className="order-card">
            <h2>Товары в заказе</h2>

            {order.items.map((item) => (
              <div key={item.id} className="cart-summary-row">
                <div>
                  <strong>{item.product_name}</strong>
                  <p>
                    {formatPrice(item.price)} × {item.quantity}
                  </p>
                </div>
                <strong>{formatPrice(item.total)}</strong>
              </div>
            ))}
          </section>

          <section className="order-card">
            <h2>Информация о получателе</h2>

            <p><strong>ФИО:</strong> {order.full_name}</p>
            <p><strong>Телефон:</strong> {order.phone}</p>
            <p><strong>Почта:</strong> {order.email}</p>
            <p>
              <strong>Доставка:</strong> {order.delivery_display}
            </p>

            {order.address && (
              <p><strong>Адрес:</strong> {order.address}</p>
            )}

            {order.comment && (
              <p><strong>Комментарий:</strong> {order.comment}</p>
            )}
          </section>

          <section className="order-card">
            <h2>История заказа</h2>

            {order.history.length === 0 && (
              <p>Изменений статуса пока нет.</p>
            )}

            {order.history.map((entry, index) => (
              <div className="order-history-item" key={index}>
                <span className="history-dot" />

                <div>
                  <strong>
                    {statusLabels[entry.to_status] ?? entry.to_status}
                  </strong>

                  {entry.comment && <p>{entry.comment}</p>}
                </div>
              </div>
            ))}
          </section>
        </div>

        <aside className="cart-summary">
          <h2>Стоимость заказа</h2>

          <div className="cart-summary-row">
            <span>Товары</span>
            <strong>{formatPrice(order.subtotal)}</strong>
          </div>

          <div className="cart-summary-row">
            <span>Скидка</span>
            <strong>{formatPrice(order.discount ?? '0')}</strong>
          </div>

          <div className="cart-summary-row">
            <span>Доставка</span>
            <strong>{formatPrice(order.delivery_cost ?? '0')}</strong>
          </div>

          <div className="cart-summary-row cart-total">
            <span>Итого</span>
            <strong>{formatPrice(order.total)}</strong>
          </div>

          {order.can_cancel && (
            <button
              className="cancel-order-button"
              onClick={() => setShowConfirm(true)}
            >
              Отменить заказ
            </button>
          )}

          {showConfirm && (
            <div className="cancel-confirm">
              <p>Вы действительно хотите отменить заказ?</p>

              <button
                className="cancel-order-button"
                disabled={cancellation.isPending}
                onClick={() => cancellation.mutate()}
              >
                {cancellation.isPending
                  ? 'Отменяем...'
                  : 'Да, отменить'}
              </button>

              <button
                className="order-details-button"
                disabled={cancellation.isPending}
                onClick={() => setShowConfirm(false)}
              >
                Нет, оставить
              </button>
            </div>
          )}

          {cancellation.isError && (
            <p className="field-error" role="alert">
              {cancellation.error.message}
            </p>
          )}
        </aside>
      </div>
    </main>
  )
}
