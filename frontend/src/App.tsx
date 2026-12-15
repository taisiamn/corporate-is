import { requireAuth, requireManager } from './auth/authLoaders'
import ForbiddenPage from './pages/ForbiddenPage'
import {
  createBrowserRouter,
  Outlet,
} from 'react-router'
import { RouterProvider } from 'react-router/dom'
import Header from './components/Header'
import CatalogPage from './pages/CatalogPage'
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
        <p>
          Версия {import.meta.env.VITE_APP_VERSION || 'dev'}
        </p>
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
        lazy: async () => {
          const module = await import('./pages/OrdersPage')
          return { Component: module.default }
        },
        loader: requireAuth,
      },
      {
        path: 'orders/:id',
        lazy: async () => {
          const module = await import('./pages/OrderDetailPage')
          return { Component: module.default }
        },
        loader: requireAuth,
      },
      {
        path: 'checkout',
        lazy: async () => {
          const module = await import('./pages/CheckoutPage')
          return { Component: module.default }
        },
        loader: requireAuth,
      },
      {
        path: 'cart',
        lazy: async () => {
          const module = await import('./pages/CartPage')
          return { Component: module.default }
        },
      },
      {
        path: 'login',
        lazy: async () => {
          const module = await import('./pages/LoginPage')
          return { Component: module.default }
        },
      },
      {
        path: 'register',
        lazy: async () => {
          const module = await import('./pages/RegisterPage')
          return { Component: module.default }
        },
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
        lazy: async () => {
          const module = await import('./pages/ProductPage')
          return { Component: module.default }
        },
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
