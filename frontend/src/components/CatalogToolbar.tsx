import type { CatalogFilters } from '../api/queries'

interface CatalogToolbarProps {
  filters: CatalogFilters
  onChange: (filters: CatalogFilters) => void
}

const orderingOptions = [
  { value: '-created_at', label: 'Сначала новые' },
  { value: 'price', label: 'Сначала дешевле' },
  { value: '-price', label: 'Сначала дороже' },
  { value: 'name', label: 'По названию: А–Я' },
  { value: '-name', label: 'По названию: Я–А' },
  { value: '-rating', label: 'По рейтингу' },
] as const

export default function CatalogToolbar({
  filters,
  onChange,
}: CatalogToolbarProps) {
  return (
    <div className="catalog-toolbar">
      <input
        type="search"
        aria-label="Поиск товаров"
        placeholder="Поиск товаров..."
        value={filters.q ?? ''}
        onChange={(event) =>
          onChange({
            ...filters,
            q: event.target.value || undefined,
            page: 1,
          })
        }
      />

      <select
        aria-label="Сортировка товаров"
        value={filters.ordering?.[0] ?? ''}
        onChange={(event) => {
          const option = orderingOptions.find(
            (item) => item.value === event.target.value,
          )

          onChange({
            ...filters,
            ordering: option ? [option.value] : undefined,
            page: 1,
          })
        }}
      >
        <option value="">По умолчанию</option>

        {orderingOptions.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  )
}
