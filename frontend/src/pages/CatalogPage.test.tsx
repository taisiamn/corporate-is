import TestCartProvider from '../test/TestCartProvider'
import {
  render,
  screen,
  fireEvent,
  waitFor,
} from '@testing-library/react'
import {
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query'
import {
  MemoryRouter,
  useLocation,
} from 'react-router'
import { describe, it, expect } from 'vitest'
import { http, HttpResponse } from 'msw'
import { server } from '../test/mocks/server'
import CatalogPage from './CatalogPage'
import { formatPrice } from '../lib/format'

function LocationDisplay() {
  const location = useLocation()

  return (
    <output data-testid="location">
      {location.search}
    </output>
  )
}

function renderCatalog(url = '/') {
  const client = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: 0,
      },
    },
  })

  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[url]}>
        <TestCartProvider>
          <CatalogPage />
        </TestCartProvider>
        <LocationDisplay />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('CatalogPage', () => {
  it('отображает товары, цены и количество результатов', async () => {
    renderCatalog()

    expect(
      await screen.findByText('Ноутбук HP Pavilion 15'),
    ).toBeInTheDocument()

    expect(
      screen.getByText('Найдено товаров: 1'),
    ).toBeInTheDocument()

    expect(
      screen.getByText(formatPrice('65000.00'), {
        normalizer: (text) => text,
      }),
    ).toBeInTheDocument()
  })

  it('передаёт фильтры из URL в API', async () => {
    let params = new URLSearchParams()

    server.use(
      http.get('*/api/catalog/products/', ({ request }) => {
        params = new URL(request.url).searchParams

        return HttpResponse.json({
          count: 0,
          next: null,
          previous: null,
          results: [],
        })
      }),
    )

    renderCatalog('/?category=laptops&price_min=10000')

    await screen.findByText('Товары не найдены')

    expect(params.get('category')).toBe('laptops')
    expect(params.get('price_min')).toBe('10000')
  })

  it('изменяет сортировку и сбрасывает номер страницы', async () => {
    renderCatalog('/?page=2')

    await screen.findByText('Ноутбук HP Pavilion 15')

    fireEvent.change(
      screen.getByLabelText('Сортировка товаров'),
      { target: { value: 'price' } },
    )

    await waitFor(() => {
      const params = new URLSearchParams(
        screen.getByTestId('location').textContent ?? '',
      )

      expect(params.get('ordering')).toBe('price')
      expect(params.has('page')).toBe(false)
    })
  })

  it('обрабатывает ошибку 503 и повторяет запрос', async () => {
    let requests = 0

    server.use(
      http.get('*/api/catalog/products/', () => {
        requests += 1

        if (requests === 1) {
          return HttpResponse.json(
            { detail: 'Service Unavailable' },
            { status: 503 },
          )
        }

        return HttpResponse.json({
          count: 0,
          next: null,
          previous: null,
          results: [],
        })
      }),
    )

    renderCatalog()

    expect(
      await screen.findByRole('alert'),
    ).toHaveTextContent('Не удалось загрузить товары')

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Повторить попытку',
      }),
    )

    expect(
      await screen.findByText('Товары не найдены'),
    ).toBeInTheDocument()

    expect(requests).toBe(2)
  })
})
