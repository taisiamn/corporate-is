import { describe, it, expect } from 'vitest'
import { QueryClient } from '@tanstack/react-query'
import { http, HttpResponse } from 'msw'
import { server } from '../test/mocks/server'
import { productsQuery, categoriesQuery } from './queries'

function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: 0,
      },
    },
  })
}

describe('Интеграция с API каталога', () => {
  it('загружает список товаров', async () => {
    const client = createQueryClient()
    const data = await client.fetchQuery(productsQuery())

    expect(data.count).toBe(1)
    expect(data.results).toHaveLength(1)
    expect(data.results[0].name).toBe('Ноутбук HP Pavilion 15')
  })

  it('загружает категории товаров', async () => {
    const client = createQueryClient()
    const data = await client.fetchQuery(categoriesQuery())

    expect(data).toHaveLength(2)
    expect(data[0].name).toBe('Электроника')
    expect(data[1].slug).toBe('laptops')
  })

  it('передаёт категорию в API', async () => {
    let category: string | null = null

    server.use(
      http.get('*/api/catalog/products/', ({ request }) => {
        category = new URL(request.url).searchParams.get('category')

        return HttpResponse.json({
          count: 0,
          next: null,
          previous: null,
          results: [],
        })
      }),
    )

    const client = createQueryClient()

    await client.fetchQuery(
      productsQuery({ category: 'laptops' }),
    )

    expect(category).toBe('laptops')
  })

  it('передаёт диапазон цен в API', async () => {
    let min: string | null = null
    let max: string | null = null

    server.use(
      http.get('*/api/catalog/products/', ({ request }) => {
        const params = new URL(request.url).searchParams

        min = params.get('price_min')
        max = params.get('price_max')

        return HttpResponse.json({
          count: 0,
          next: null,
          previous: null,
          results: [],
        })
      }),
    )

    const client = createQueryClient()

    await client.fetchQuery(
      productsQuery({
        price_min: 10000,
        price_max: 50000,
      }),
    )

    expect(min).toBe('10000')
    expect(max).toBe('50000')
  })

  it('обрабатывает пустой каталог', async () => {
    server.use(
      http.get('*/api/catalog/products/', () => {
        return HttpResponse.json({
          count: 0,
          next: null,
          previous: null,
          results: [],
        })
      }),
    )

    const client = createQueryClient()
    const data = await client.fetchQuery(productsQuery())

    expect(data.count).toBe(0)
    expect(data.results).toEqual([])
  })

  it('обрабатывает ошибку сервера', async () => {
    server.use(
      http.get('*/api/catalog/products/', () => {
        return HttpResponse.json(
          { detail: 'Internal Server Error' },
          { status: 500 },
        )
      }),
    )

    const client = createQueryClient()

    await expect(
      client.fetchQuery(productsQuery()),
    ).rejects.toThrow('Не удалось загрузить товары')
  })
})
