import { useDebounce } from '../hooks/useDebounce'
import SearchSuggestion from '../components/SearchSuggestion'
import { useSearchParams } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import {
  productsQuery,
  type CatalogFilters,
} from '../api/queries'
import ProductCard from '../components/ProductCard'
import ProductSkeleton from '../components/ProductSkeleton'
import CategoryTree from '../components/CategoryTree'
import ProductFilters from '../components/ProductFilters'
import CatalogToolbar from '../components/CatalogToolbar'
import Pagination from '../components/Pagination'
import {
  readFilters,
  writeFilters,
} from '../lib/catalogFilters'

export default function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams()

  const filters = readFilters(searchParams.toString())

  function updateFilters(next: CatalogFilters) {
    setSearchParams(writeFilters(next))
  }

  const debouncedSearch = useDebounce(filters.q, 400)
  const debouncedMinPrice = useDebounce(filters.price_min, 400)
  const debouncedMaxPrice = useDebounce(filters.price_max, 400)

  const queryFilters: CatalogFilters = {
    ...filters,
    q: debouncedSearch,
    price_min: debouncedMinPrice,
    price_max: debouncedMaxPrice,
  }

  const isFilterPending =
    filters.q !== debouncedSearch ||
    filters.price_min !== debouncedMinPrice ||
    filters.price_max !== debouncedMaxPrice

  const { data, isPending, isError, isFetching, refetch } =
    useQuery({
      ...productsQuery(queryFilters),
      enabled: !isFilterPending,
    })

  return (
    <main className="container">
      <section className="hero">
        <span className="hero-label">TECHSTORE</span>

        <h1>Технологии для вашей жизни</h1>

        <p>
          Ноутбуки, смартфоны, электроника и аксессуары
          в одном магазине.
        </p>
      </section>

      <div className="catalog-layout">
        <aside className="catalog-sidebar">
          <CategoryTree
            selected={filters.category}
            onChange={(category) =>
              updateFilters({
                ...filters,
                category,
                page: 1,
              })
            }
          />

          <ProductFilters
            filters={filters}
            onChange={updateFilters}
          />
        </aside>

        <section className="catalog">
          <div className="section-heading">
            <h2>Каталог товаров</h2>

            {data && (
              <span>Найдено товаров: {data.count}</span>
            )}
          </div>

          <CatalogToolbar
            filters={filters}
            onChange={updateFilters}
          />

          <SearchSuggestion
            query={debouncedSearch ?? ''}
            onSelect={(suggestion) =>
              updateFilters({
                ...filters,
                q: suggestion,
                page: 1,
              })
            }
          />

          {isFetching && !isPending && (
            <p className="loading-label">
              Обновление каталога...
            </p>
          )}

          {isPending && (
            <div className="product-grid">
              {Array.from({ length: 6 }, (_, index) => (
                <ProductSkeleton key={index} />
              ))}
            </div>
          )}

          {isError && (
            <div className="error-message" role="alert">
              <h3>Не удалось загрузить товары</h3>
              <p>Проверьте подключение к серверу.</p>

              <button onClick={() => refetch()}>
                Повторить попытку
              </button>
            </div>
          )}

          {data && data.results.length === 0 && (
            <div className="empty-message">
              <h3>Товары не найдены</h3>
              <p>Попробуйте изменить параметры поиска.</p>

              <button
                className="reset-button"
                onClick={() => updateFilters({})}
              >
                Сбросить фильтры
              </button>
            </div>
          )}

          {data && data.results.length > 0 && (
            <>
              <div className="product-grid">
                {data.results.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                  />
                ))}
              </div>

              <Pagination
                page={filters.page ?? 1}
                hasNext={Boolean(data.next)}
                hasPrevious={Boolean(data.previous)}
                onChange={(page) =>
                  updateFilters({ ...filters, page })
                }
              />
            </>
          )}
        </section>
      </div>
    </main>
  )
}
