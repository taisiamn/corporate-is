import TestCartProvider from '../test/TestCartProvider'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, it, expect } from 'vitest'
import ProductCard from './ProductCard'
import type { Product } from '../api/client'

const product: Product = {
  id: 12,
  name: 'Сумка для ноутбука',
  slug: 'laptop-bag',
  sku: 'AC005',
  category: {
    id: 4,
    name: 'Аксессуары',
    slug: 'accessories',
    parent: 'electronics',
  },
  description: 'Сумка для ноутбука',
  price: '2990.00',
  old_price: null,
  discount_percent: 0,
  stock: 5,
  in_stock: true,
  image: '/media/products/bag.jpg',
  rating: null,
  reviews_count: 0,
}

function renderProduct(value: Product = product) {
  return render(
    <MemoryRouter>
      <TestCartProvider>
        <ProductCard product={value} />
      </TestCartProvider>
    </MemoryRouter>,
  )
}

describe('ProductCard', () => {
  it('отображает название и категорию', () => {
    renderProduct()

    expect(
      screen.getByText('Сумка для ноутбука'),
    ).toBeInTheDocument()

    expect(
      screen.getByText('Аксессуары'),
    ).toBeInTheDocument()
  })

  it('отображает фотографию товара', () => {
    renderProduct()

    expect(
      screen.getByRole('img', { name: product.name }),
    ).toHaveAttribute('src', '/media/products/bag.jpg')
  })

  it('содержит ссылку на страницу товара', () => {
    renderProduct()

    expect(screen.getByRole('link')).toHaveAttribute(
      'href',
      '/products/laptop-bag',
    )
  })

  it('отображает наличие товара', () => {
    renderProduct()

    expect(screen.getByText('● В наличии')).toBeInTheDocument()
  })

  it('отображает отсутствие товара', () => {
    renderProduct({
      ...product,
      stock: 0,
      in_stock: false,
    })

    expect(
      screen.getByText('● Нет в наличии'),
    ).toBeInTheDocument()
  })

  it('отображает скидку', () => {
    renderProduct({
      ...product,
      old_price: '3990.00',
      discount_percent: 25,
    })

    expect(screen.getByText('−25%')).toBeInTheDocument()
  })

  it('отображает заглушку при отсутствии фотографии', () => {
    renderProduct({
      ...product,
      image: undefined,
    })

    expect(
      screen.getByText('Нет фотографии'),
    ).toBeInTheDocument()
  })
})

it('предварительно загружает товар при наведении', async () => {
  const { fireEvent, waitFor } = await import('@testing-library/react')
  const { http, HttpResponse } = await import('msw')
  const { server } = await import('../test/mocks/server')
  const { queryClient } = await import('../api/queryClient')

  queryClient.clear()

  let requests = 0

  server.use(
    http.get('*/api/catalog/products/laptop-bag/', () => {
      requests += 1
      return HttpResponse.json(product)
    }),
  )

  try {
    renderProduct()

    fireEvent.mouseEnter(screen.getByRole('link'))

    await waitFor(() => {
      expect(
        queryClient.getQueryData(['product', 'laptop-bag']),
      ).toEqual(product)
    })

    expect(requests).toBe(1)
  } finally {
    queryClient.clear()
  }
})
