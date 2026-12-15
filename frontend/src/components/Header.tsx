import { prefetchLogin } from '../lib/prefetchRoutes'
import { useCart } from '../cart/CartContext'
import { Link, useNavigate } from 'react-router'
import { useAuth } from '../auth/AuthContext'

export default function Header() {
  const {
    user,
    isAuthenticated,
    isManager,
    isLoading,
    logout,
  } = useAuth()

  const navigate = useNavigate()
  const cart = useCart()

  function handleLogout() {
    logout()
    navigate('/')
  }

  return (
    <header className="header">
      <div className="header-inner">
        <Link to="/" className="logo">
          Tech<span>Store</span>
        </Link>

        <nav className="navigation">
          <Link to="/">Каталог</Link>
        </nav>

        <div className="header-actions">
          <Link to="/cart" className="header-cart">
            Корзина
            <span className="cart-badge">
              {cart.totalQuantity}
            </span>
          </Link>
          {isLoading ? (
            <span>Загрузка...</span>
          ) : isAuthenticated ? (
            <>
              <Link to="/orders" className="header-orders">
                Мои заказы
              </Link>

              <span className="header-user">
                {user?.username}
              </span>

              {isManager && (
                <Link to="/manager/orders" className="manager-badge">
                  Управление заказами
                </Link>
              )}

              <button
                className="header-logout"
                onClick={handleLogout}
                type="button"
              >
                Выйти
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="header-login"
                onMouseEnter={prefetchLogin}
                onFocus={prefetchLogin}
              >
                Войти
              </Link>

              <Link
                to="/register"
                className="header-register"
              >
                Регистрация
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
