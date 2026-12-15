import { prefetchCheckout } from '../lib/prefetchRoutes'
import { Link } from 'react-router'
import { useCart } from '../cart/CartContext'
import { formatPrice } from '../lib/format'

export default function CartPage() {
  const cart = useCart()

  function run(action: Promise<void>) {
    void action.catch(() => {})
  }

  return (
    <main className="container cart-page">
      <Link to="/" className="back-link">
        ← Продолжить покупки
      </Link>

      <h1>Корзина</h1>

      {cart.error && (
        <div className="auth-error" role="alert">
          {cart.error}
        </div>
      )}

      {cart.isLoading && <p>Обновление корзины...</p>}

      {!cart.isLoading &&
        !cart.error &&
        cart.items.length === 0 && (
          <div className="cart-empty">
            <h2>Ваша корзина пуста</h2>
            <p>Добавьте товары из каталога.</p>
            <Link to="/" className="cart-primary">
              Перейти в каталог
            </Link>
          </div>
        )}

      {cart.items.length > 0 && (
        <div className="cart-layout">
          <section className="cart-items">
            {cart.items.map((item) => (
              <article
                className="cart-item"
                key={item.product_id}
              >
                <div className="cart-item-image">
                  {item.image ? (
                    <img
                      src={
                        new URL(
                          item.image,
                          window.location.origin,
                        ).pathname
                      }
                      alt={item.name}
                    />
                  ) : (
                    <span>Нет фото</span>
                  )}
                </div>

                <div className="cart-item-info">
                  <Link to={`/products/${item.slug}`}>
                    {item.name}
                  </Link>

                  <p>{formatPrice(item.price)} / шт.</p>

                  <div className="cart-quantity">
                    <button
                      type="button"
                      aria-label="Уменьшить количество"
                      disabled={
                        cart.isLoading ||
                        item.quantity <= 1
                      }
                      onClick={() =>
                        run(cart.updateQuantity(
                          item.product_id,
                          item.quantity - 1,
                        ))
                      }
                    >
                      −
                    </button>

                    <span>{item.quantity}</span>

                    <button
                      type="button"
                      aria-label="Увеличить количество"
                      disabled={
                        cart.isLoading ||
                        item.quantity >= item.stock
                      }
                      onClick={() =>
                        run(cart.updateQuantity(
                          item.product_id,
                          item.quantity + 1,
                        ))
                      }
                    >
                      +
                    </button>
                  </div>
                </div>

                <div className="cart-item-price">
                  <strong>
                    {formatPrice(
                      Number(item.price) * item.quantity,
                    )}
                  </strong>

                  <button
                    type="button"
                    className="cart-remove"
                    disabled={cart.isLoading}
                    onClick={() =>
                      run(cart.removeProduct(item.product_id))
                    }
                  >
                    Удалить
                  </button>
                </div>
              </article>
            ))}

            <button
              type="button"
              className="cart-remove"
              disabled={cart.isLoading}
              onClick={() => run(cart.clearCart())}
            >
              Очистить корзину
            </button>
          </section>

          <aside className="cart-summary">
            <h2>Ваш заказ</h2>

            <div className="cart-summary-row">
              <span>Количество товаров</span>
              <strong>{cart.totalQuantity}</strong>
            </div>

            <div className="cart-summary-row cart-total">
              <span>Итого</span>
              <strong>{formatPrice(cart.total)}</strong>
            </div>

            <Link
              to="/checkout"
              onMouseEnter={prefetchCheckout}
              onFocus={prefetchCheckout}
              className="cart-primary"
            >
              Оформить заказ
            </Link>
          </aside>
        </div>
      )}
    </main>
  )
}
