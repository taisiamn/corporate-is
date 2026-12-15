import type { CatalogFilters } from '../api/queries'

interface ProductFiltersProps {
  filters: CatalogFilters
  onChange: (filters: CatalogFilters) => void
}

export default function ProductFilters({
  filters,
  onChange,
}: ProductFiltersProps) {
  function update(values: Partial<CatalogFilters>) {
    onChange({
      ...filters,
      ...values,
      page: 1,
    })
  }

  return (
    <div className="filter-panel">
      <h3>Фильтры</h3>

      <label className="filter-label">
        Цена от, ₽
        <input
          type="number"
          min="0"
          placeholder="0"
          value={filters.price_min ?? ''}
          onChange={(event) =>
            update({
              price_min: event.target.value
                ? Number(event.target.value)
                : undefined,
            })
          }
        />
      </label>

      <label className="filter-label">
        Цена до, ₽
        <input
          type="number"
          min="0"
          placeholder="Любая"
          value={filters.price_max ?? ''}
          onChange={(event) =>
            update({
              price_max: event.target.value
                ? Number(event.target.value)
                : undefined,
            })
          }
        />
      </label>

      <label className="checkbox-label">
        <input
          type="checkbox"
          checked={filters.in_stock ?? false}
          onChange={(event) =>
            update({
              in_stock: event.target.checked || undefined,
            })
          }
        />
        Только в наличии
      </label>

      <label className="checkbox-label">
        <input
          type="checkbox"
          checked={filters.on_sale ?? false}
          onChange={(event) =>
            update({
              on_sale: event.target.checked || undefined,
            })
          }
        />
        Товары со скидкой
      </label>

      <button
        type="button"
        className="reset-button"
        onClick={() => onChange({})}
      >
        Сбросить фильтры
      </button>
    </div>
  )
}
