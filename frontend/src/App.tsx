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
        path: '*',
        Component: NotFoundPage,
      },
    ],
  },
])

export default function App() {
  return <RouterProvider router={router} />
}
