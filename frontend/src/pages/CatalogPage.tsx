import { useDebounce } from '../hooks/useDebounce'
import SearchSuggestion from '../components/SearchSuggestion'
import { useEffect, useState } from 'react'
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
  const [filters, setFilters] = useState<CatalogFilters>(
    () => readFilters(window.location.search),
  )

  const debouncedMinPrice = useDebounce(filters.price_min, 400)
  const debouncedMaxPrice = useDebounce(filters.price_max, 400)

  const queryFilters: CatalogFilters = {
    ...filters,
    price_min: filters.price_min === undefined
      ? undefined
      : debouncedMinPrice,
    price_max: filters.price_max === undefined
      ? undefined
      : debouncedMaxPrice,
  }

  const isPricePending =
    queryFilters.price_min !== filters.price_min ||
    queryFilters.price_max !== filters.price_max

  const { data, isPending, isError, isFetching, refetch } =
    useQuery({
      ...productsQuery(queryFilters),
      enabled: !isPricePending,
    })

  function updateFilters(next: CatalogFilters) {
    setFilters(next)

    const search = writeFilters(next)
    const url = window.location.pathname + (search ? `?${search}` : '')

    window.history.replaceState(null, '', url)
  }

  useEffect(() => {
    function handlePopState() {
      setFilters(readFilters(window.location.search))
    }

    window.addEventListener('popstate', handlePopState)

    return () => {
      window.removeEventListener('popstate', handlePopState)
    }
  }, [])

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
            query={filters.q ?? ''}
            onSelect={(suggestion) =>
              updateFilters({
                ...filters,
                q: suggestion,
                page: 1,
              })
            }
          />

          {isPricePending && (
            <p className="loading-label">
              Применение фильтра по цене...
            </p>
          )}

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
            <div className="error-message">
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
