import { useState } from 'react'
import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { Link, useParams } from 'react-router'
import ManagerGuard from '../components/ManagerGuard'
import StatusModal from '../components/StatusModal'
import {
  changeOrderStatus,
  getManagerOrder,
  statusLabels,
  type OrderStatus,
} from '../orders/managerApi'
import { formatPrice, formatDate } from '../lib/format'

function ManagerOrderDetailContent() {
  const { id } = useParams()
  const orderId = Number(id)
  const validId = Number.isInteger(orderId) && orderId > 0

  const queryClient = useQueryClient()
  const [modalOpen, setModalOpen] = useState(false)

  const orderQuery = useQuery({
    queryKey: ['manager-order', orderId],
    queryFn: () => getManagerOrder(orderId),
    enabled: validId,
  })

  const mutation = useMutation({
    mutationFn: ({
      status,
      comment,
    }: {
      status: OrderStatus
      comment: string
    }) => changeOrderStatus(orderId, status, comment),

    onSuccess: async (data) => {
      queryClient.setQueryData(
        ['manager-order', orderId],
        data,
      )

      await queryClient.invalidateQueries({
        queryKey: ['manager-orders'],
      })

      setModalOpen(false)
    },
  })

  if (!validId) {
    return <main className="manager-page">Заказ не найден</main>
  }

  if (orderQuery.isPending) {
    return <main className="manager-page">Загрузка заказа...</main>
  }

  if (orderQuery.isError || !orderQuery.data) {
    return (
      <main className="manager-page">
        <p role="alert">Не удалось загрузить заказ.</p>
        <Link to="/manager/orders">К списку заказов</Link>
      </main>
    )
  }

  const order = orderQuery.data

  return (
    <main className="manager-page">
      <Link to="/manager/orders">← Все заказы</Link>

      <div className="manager-heading">
        <div>
          <h1>Заказ №{order.id}</h1>
          <p>{formatDate(order.created_at)}</p>
        </div>

        <span className={`manager-status status-${order.status}`}>
          {order.status_display}
        </span>
      </div>

      <div className="manager-detail-grid">
        <section className="manager-panel">
          <h2>Информация о покупателе</h2>

          <p>Пользователь: {order.username}</p>
          <p>Получатель: {order.full_name}</p>
          <p>Телефон: {order.phone}</p>
          <p>Почта: {order.email}</p>
          <p>Доставка: {order.delivery_display}</p>
          <p>Адрес: {order.address || 'Не указан'}</p>
          <p>Комментарий: {order.comment || 'Нет'}</p>
        </section>

        <section className="manager-panel">
          <h2>Стоимость заказа</h2>

          <div className="manager-items">
            <div>
              <span>Товары</span>
              <strong>{formatPrice(order.subtotal)}</strong>
            </div>

            <div>
              <span>Скидка</span>
              <strong>{formatPrice(order.discount || '0')}</strong>
            </div>

            <div>
              <span>Доставка</span>
              <strong>{formatPrice(order.delivery_cost || '0')}</strong>
            </div>

            <div>
              <strong>Итого</strong>
              <strong>{formatPrice(order.total)}</strong>
            </div>
          </div>

          {order.allowed_statuses.length > 0 ? (
            <button
              className="manager-primary"
              onClick={() => {
                mutation.reset()
                setModalOpen(true)
              }}
            >
              Изменить статус
            </button>
          ) : (
            <p>Дальнейшее изменение статуса недоступно.</p>
          )}
        </section>
      </div>

      <section className="manager-panel">
        <h2>Состав заказа</h2>

        <div className="manager-items">
          {order.items.map((item) => (
            <div key={item.id}>
              <span>{item.product_name} × {item.quantity}</span>
              <strong>{formatPrice(item.total)}</strong>
            </div>
          ))}
        </div>
      </section>

      <section className="manager-panel">
        <h2>История статусов</h2>

        {order.history.length === 0 && (
          <p>История пока отсутствует.</p>
        )}

        {order.history.map((item, index) => (
          <div className="manager-history" key={index}>
            <strong>
              {item.from_status
                ? statusLabels[item.from_status]
                : 'Создание заказа'}
              {' → '}
              {statusLabels[item.to_status]}
            </strong>

            <small>{formatDate(item.created_at)}</small>

            {item.comment && <p>{item.comment}</p>}
          </div>
        ))}
      </section>

      {modalOpen && (
        <StatusModal
          order={order}
          pending={mutation.isPending}
          error={mutation.error?.message || ''}
          onClose={() => setModalOpen(false)}
          onSubmit={(status, comment) =>
            mutation.mutate({ status, comment })
          }
        />
      )}
    </main>
  )
}

export default function ManagerOrderDetailPage() {
  return (
    <ManagerGuard>
      <ManagerOrderDetailContent />
    </ManagerGuard>
  )
}
