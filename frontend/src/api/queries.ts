import { queryOptions } from '@tanstack/react-query'
import { api } from './client'
import type { operations } from './schema'

export type CatalogFilters = NonNullable<
  operations['catalog_products_list']['parameters']['query']
>

export function productsQuery(filters: CatalogFilters = {}) {
  return queryOptions({
    queryKey: ['products', filters],
    queryFn: async () => {
      const { data, error } = await api.GET(
        '/api/catalog/products/',
        {
          params: {
            query: filters,
          },
          querySerializer: {
            array: {
              style: 'form',
              explode: false,
            },
          },
        },
      )

      if (error || !data) {
        throw new Error('Не удалось загрузить товары')
      }

      return data
    },
    staleTime: 60_000,
  })
}

export function categoriesQuery() {
  return queryOptions({
    queryKey: ['categories'],
    queryFn: async () => {
      const { data, error } = await api.GET(
        '/api/catalog/categories/',
      )

      if (error || !data) {
        throw new Error('Не удалось загрузить категории')
      }

      return data
    },
    staleTime: 300_000,
  })
}

export function productQuery(slug: string) {
  return queryOptions({
    queryKey: ['product', slug],
    queryFn: async () => {
      const { data, error, response } = await api.GET(
        '/api/catalog/products/{slug}/',
        {
          params: {
            path: { slug },
          },
        },
      )

      if (response.status === 404) {
        throw new Response('Товар не найден', { status: 404 })
      }

      if (error || !data) {
        throw new Error('Не удалось загрузить товар')
      }

      return data
    },
    staleTime: 60_000,
  })
}

export function reviewsQuery(slug: string) {
  return queryOptions({
    queryKey: ['reviews', slug],
    queryFn: async () => {
      const { data, error } = await api.GET(
        '/api/catalog/products/{slug}/reviews/',
        {
          params: {
            path: { slug },
          },
        },
      )

      if (error || !data) {
        throw new Error('Не удалось загрузить отзывы')
      }

      return Array.isArray(data) ? data : data.results
    },
    staleTime: 60_000,
  })
}

export function suggestionsQuery(query: string) {
  return queryOptions({
    queryKey: ['suggestions', query],
    queryFn: async () => {
      const { data, error } = await api.GET(
        '/api/catalog/products/suggestions/',
        {
          params: {
            query: { q: query },
          },
        },
      )

      if (error || !data) {
        throw new Error('Не удалось загрузить подсказку')
      }

      return data
    },
    enabled: query.trim().length >= 3,
    staleTime: 60_000,
  })
}
