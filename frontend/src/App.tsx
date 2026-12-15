import { requireAuth, requireManager } from './auth/authLoaders'
import ForbiddenPage from './pages/ForbiddenPage'
import OrdersPage from './pages/OrdersPage'
import OrderDetailPage from './pages/OrderDetailPage'
import CheckoutPage from './pages/CheckoutPage'
import CartPage from './pages/CartPage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import {
  createBrowserRouter,
  Outlet,
} from 'react-router'
import { RouterProvider } from 'react-router/dom'
import Header from './components/Header'
import CatalogPage from './pages/CatalogPage'
import ProductPage from './pages/ProductPage'
import NotFoundPage from './pages/NotFoundPage'
import RouteErrorBoundary from './components/RouteErrorBoundary'
import RouteFallback from './components/RouteFallback'
import { queryClient } from './api/queryClient'
import {
  categoriesQuery,
  productsQuery,
  productQuery,
} from './api/queries'
import { readFilters } from './lib/catalogFilters'

function Layout() {
  return (
    <>
      <Header />

      <Outlet />

      <footer className="footer">
        <strong>TechStore</strong>
        <p>Интернет-магазин электроники</p>
        <small>© 2026 TechStore</small>
      </footer>
    </>
  )
}

const router = createBrowserRouter([
  {
    path: '/',
    Component: Layout,
    ErrorBoundary: RouteErrorBoundary,
    HydrateFallback: RouteFallback,

    children: [
      {
        path: 'manager/orders',
        loader: requireManager,
        lazy: async () => {
          const module = await import('./pages/ManagerOrdersPage')
          return { Component: module.default }
        },
      },
      {
        path: 'manager/orders/:id',
        loader: requireManager,
        lazy: async () => {
          const module = await import('./pages/ManagerOrderDetailPage')
          return { Component: module.default }
        },
      },
      {
        path: 'orders',
        Component: OrdersPage,
        loader: requireAuth,
      },
      {
        path: 'orders/:id',
        Component: OrderDetailPage,
        loader: requireAuth,
      },
      {
        path: 'checkout',
        Component: CheckoutPage,
        loader: requireAuth,
      },
      {
        path: 'cart',
        Component: CartPage,
      },
      {
        path: 'login',
        Component: LoginPage,
      },
      {
        path: 'register',
        Component: RegisterPage,
      },
      {
        index: true,
        Component: CatalogPage,
        shouldRevalidate: ({
          currentUrl,
          nextUrl,
          defaultShouldRevalidate,
        }) => {
          if (
            currentUrl.pathname === nextUrl.pathname &&
            currentUrl.search !== nextUrl.search
          ) {
            return false
          }

          return defaultShouldRevalidate
        },
        loader: ({ request }) => {
          const filters = readFilters(new URL(request.url).search)

          void queryClient.prefetchQuery(categoriesQuery())
          void queryClient.prefetchQuery(productsQuery(filters))

          return null
        },
      },
      {
        path: 'products/:slug',
        Component: ProductPage,
        ErrorBoundary: RouteErrorBoundary,
        loader: async ({ params }) => {
          if (!params.slug) {
            throw new Response('Товар не найден', { status: 404 })
          }

          await queryClient.ensureQueryData(
            productQuery(params.slug),
          )

          return null
        },
      },
      {
        path: 'forbidden',
        Component: ForbiddenPage,
      },
      {
        path: '*',
        Component: NotFoundPage,
      },
    ],
  },
])

export default function App() {
  return <RouterProvider router={router} />
}
