import { Link, Navigate, useSearchParams } from 'react-router'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useAuth } from '../auth/AuthContext'
import { fetchOrders } from '../orders/ordersApi'
import { formatPrice, formatDate } from '../lib/format'
import OrderStatus from '../components/OrderStatus'

export default function OrdersPage() {
  const auth = useAuth()
  const [params, setParams] = useSearchParams()

  const rawPage = Number(params.get('page') ?? '1')
  const page = Number.isInteger(rawPage) && rawPage > 0
    ? rawPage
    : 1

  const orders = useQuery({
    placeholderData: keepPreviousData,
    queryKey: ['orders', auth.user?.username, page],
    queryFn: () => fetchOrders(page),
    enabled: auth.isAuthenticated && !auth.isLoading,
  })

  if (auth.isLoading) {
    return <main className="container">Загрузка...</main>
  }

  if (!auth.isAuthenticated) {
    return <Navigate to="/login?next=/orders" replace />
  }

  return (
    <main className="container orders-page">
      <Link to="/" className="back-link">
        ← Вернуться в каталог
      </Link>

      <h1>Личный кабинет</h1>

      <section className="profile-card">
        <div className="profile-avatar">
          {auth.user?.username.charAt(0).toUpperCase()}
        </div>

        <div>
          <h2>{auth.user?.username}</h2>
          <p>{auth.user?.email}</p>
          <span className="profile-role">
            {auth.isManager ? 'Менеджер' : 'Покупатель'}
          </span>
        </div>
      </section>

      <div className="orders-heading">
        <h2>Мои заказы</h2>
        <span>Всего заказов: {orders.data?.count ?? 0}</span>
      </div>

      {orders.isPending && <p>Загрузка заказов...</p>}

      {orders.isError && (
        <div className="order-card" role="alert">
          <p>Не удалось загрузить заказы.</p>
          <button
            className="cart-primary"
            onClick={() => void orders.refetch()}
          >
            Повторить попытку
          </button>
        </div>
      )}

      {orders.data?.results.length === 0 && (
        <section className="order-card empty-orders">
          <h2>У вас пока нет заказов</h2>
          <p>Выберите товары в нашем каталоге.</p>
          <Link to="/" className="cart-primary">
            Перейти в каталог
          </Link>
        </section>
      )}

      <div className="orders-list">
        {orders.data?.results.map((order) => (
          <article className="order-card" key={order.id}>
            <div className="order-card-header">
              <div>
                <h3>Заказ №{order.id}</h3>
                <p>{formatDate(order.created_at)}</p>
              </div>

              <OrderStatus
                status={order.status}
                label={order.status_display}
              />
            </div>

            <div className="order-products">
              {order.items.map((item) => (
                <div key={item.id} className="cart-summary-row">
                  <span>
                    {item.product_name} × {item.quantity}
                  </span>
                  <strong>{formatPrice(item.total)}</strong>
                </div>
              ))}
            </div>

            <div className="order-card-footer">
              <div>
                <small>Итого</small>
                <h3>{formatPrice(order.total)}</h3>
              </div>

              <Link
                to={`/orders/${order.id}`}
                className="order-details-button"
              >
                Подробнее →
              </Link>
            </div>
          </article>
        ))}
      </div>

      {(orders.data?.previous || orders.data?.next) && (
        <div className="orders-pagination">
          <button
            disabled={orders.isPlaceholderData || !orders.data.previous}
            onClick={() => setParams({ page: String(page - 1) })}
          >
            ← Назад
          </button>

          <span>Страница {page}</span>

          <button
            disabled={orders.isPlaceholderData || !orders.data.next}
            onClick={() => setParams({ page: String(page + 1) })}
          >
            Далее →
          </button>
        </div>
      )}
    </main>
  )
}
