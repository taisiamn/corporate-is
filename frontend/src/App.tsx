import {
  BrowserRouter,
  Routes,
  Route,
} from 'react-router'
import Header from './components/Header'
import CatalogPage from './pages/CatalogPage'
import ProductPage from './pages/ProductPage'
import NotFoundPage from './pages/NotFoundPage'

export default function App() {
  return (
    <BrowserRouter>
      <Header />

      <Routes>
        <Route path="/" element={<CatalogPage />} />

        <Route
          path="/products/:slug"
          element={<ProductPage />}
        />

        <Route
          path="*"
          element={<NotFoundPage />}
        />
      </Routes>

      <footer className="footer">
        <strong>TechStore</strong>
        <p>Интернет-магазин электроники</p>
        <small>© 2026 TechStore</small>
      </footer>
    </BrowserRouter>
  )
}
