import { useState } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router'
import ManagerGuard from '../components/ManagerGuard'
import {
  getManagerOrders,
  statusLabels,
  type OrderStatus,
} from '../orders/managerApi'
import { formatPrice, formatDate } from '../lib/format'

function ManagerOrdersContent() {
  const [params, setParams] = useSearchParams()

  const rawStatus = params.get('status') || ''

  const status = Object.hasOwn(statusLabels, rawStatus)
    ? rawStatus as OrderStatus
    : ''

  const rawPage = Number(params.get('page') || 1)

  const page = Number.isInteger(rawPage) && rawPage > 0
    ? rawPage
    : 1

  const [expanded, setExpanded] = useState<number | null>(null)

  const orders = useQuery({
    placeholderData: keepPreviousData,
    queryKey: ['manager-orders', page, status],
    queryFn: () => getManagerOrders(page, status || undefined),
  })

  function changeFilters(
    nextPage: number,
    nextStatus: string,
  ) {
    const next = new URLSearchParams()

    if (nextStatus) next.set('status', nextStatus)
    if (nextPage > 1) next.set('page', String(nextPage))

    setExpanded(null)
    setParams(next)
  }

  return (
    <main className="manager-page">
      <Link to="/">← Вернуться в каталог</Link>

      <div className="manager-heading">
        <div>
          <span className="manager-badge">
            Панель управления
          </span>

          <h1>Управление заказами</h1>

          <p>Просмотр и обработка заказов покупателей</p>
        </div>
      </div>

      <section className="manager-panel">
        <div className="manager-toolbar">
          <label>
            Статус заказа

            <select
              value={status}
              onChange={(event) =>
                changeFilters(1, event.target.value)
              }
            >
              <option value="">Все статусы</option>

              {Object.entries(statusLabels).map(
                ([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ),
              )}
            </select>
          </label>

          <span>
            Всего заказов: {orders.data?.count ?? '—'}
          </span>
        </div>

        {orders.isPending && <p>Загрузка заказов...</p>}

        {orders.isError && (
          <div role="alert" className="manager-error">
            <p>Не удалось загрузить заказы.</p>

            <button
              className="manager-primary"
              onClick={() => void orders.refetch()}
            >
              Повторить попытку
            </button>
          </div>
        )}

        {orders.data?.results.length === 0 && (
          <p>Заказы не найдены.</p>
        )}

        {orders.data?.results.map((order) => (
          <article
            className="manager-order-card"
            key={order.id}
          >
            <div className="manager-order-top">
              <div>
                <h3>Заказ №{order.id}</h3>
                <small>{formatDate(order.created_at)}</small>
              </div>

              <span className={`manager-status status-${order.status}`}>
                {order.status_display}
              </span>
            </div>

            <div className="manager-order-info">
              <div>
                <small>Покупатель</small>
                <strong>{order.username}</strong>
              </div>

              <div>
                <small>Получатель</small>
                <strong>{order.full_name}</strong>
              </div>

              <div>
                <small>Сумма заказа</small>
                <strong>{formatPrice(order.total)}</strong>
              </div>
            </div>

            <div className="manager-order-actions">
              <button
                className="manager-secondary"
                onClick={() =>
                  setExpanded(
                    expanded === order.id ? null : order.id,
                  )
                }
              >
                {expanded === order.id
                  ? 'Скрыть товары'
                  : 'Показать товары'}
              </button>

              <Link
                className="manager-primary"
                to={`/manager/orders/${order.id}`}
              >
                Подробнее →
              </Link>
            </div>

            {expanded === order.id && (
              <div className="manager-items">
                {order.items.map((item) => (
                  <div key={item.id}>
                    <span>
                      {item.product_name} × {item.quantity}
                    </span>

                    <strong>{formatPrice(item.total)}</strong>
                  </div>
                ))}
              </div>
            )}
          </article>
        ))}

        {orders.data && (
          <div className="manager-pagination">
            <button
              className="manager-secondary"
              disabled={orders.isPlaceholderData || !orders.data.previous}
              onClick={() => changeFilters(page - 1, status)}
            >
              ← Назад
            </button>

            <span>Страница {page}</span>

            <button
              className="manager-secondary"
              disabled={orders.isPlaceholderData || !orders.data.next}
              onClick={() => changeFilters(page + 1, status)}
            >
              Далее →
            </button>
          </div>
        )}
      </section>
    </main>
  )
}

export default function ManagerOrdersPage() {
  return (
    <ManagerGuard>
      <ManagerOrdersContent />
    </ManagerGuard>
  )
}
