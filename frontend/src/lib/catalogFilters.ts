import type { CatalogFilters } from '../api/queries'

const orderingValues = [
  'price',
  '-price',
  'name',
  '-name',
  'created_at',
  '-created_at',
  'rating',
  '-rating',
] as const

export function readFilters(search: string): CatalogFilters {
  const params = new URLSearchParams(search)
  const filters: CatalogFilters = {}

  const q = params.get('q')
  const category = params.get('category')

  if (q) filters.q = q
  if (category) filters.category = category

  for (const key of ['price_min', 'price_max'] as const) {
    const value = params.get(key)

    if (value !== null && value.trim() !== '') {
      const number = Number(value)

      if (Number.isFinite(number) && number >= 0) {
        filters[key] = number
      }
    }
  }

  if (params.get('in_stock') === 'true') {
    filters.in_stock = true
  }

  if (params.get('on_sale') === 'true') {
    filters.on_sale = true
  }

  const ordering = orderingValues.find(
    (value) => value === params.get('ordering'),
  )

  if (ordering) {
    filters.ordering = [ordering]
  }

  const page = Number(params.get('page'))

  if (Number.isInteger(page) && page > 1) {
    filters.page = page
  }

  return filters
}

export function writeFilters(filters: CatalogFilters): string {
  const params = new URLSearchParams()

  if (filters.q) params.set('q', filters.q)
  if (filters.category) params.set('category', filters.category)

  if (filters.price_min !== undefined) {
    params.set('price_min', String(filters.price_min))
  }

  if (filters.price_max !== undefined) {
    params.set('price_max', String(filters.price_max))
  }

  if (filters.in_stock) params.set('in_stock', 'true')
  if (filters.on_sale) params.set('on_sale', 'true')

  if (filters.ordering?.length) {
    params.set('ordering', filters.ordering.join(','))
  }

  if (filters.page && filters.page > 1) {
    params.set('page', String(filters.page))
  }

  return params.toString()
}
