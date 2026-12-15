import { http, HttpResponse } from 'msw'

export const handlers = [
  http.get('*/api/catalog/categories/', () => {
    return HttpResponse.json([
      {
        id: 1,
        name: 'Электроника',
        slug: 'electronics',
        parent: null,
      },
      {
        id: 2,
        name: 'Ноутбуки',
        slug: 'laptops',
        parent: 'electronics',
      },
    ])
  }),

  http.get('*/api/catalog/products/', () => {
    return HttpResponse.json({
      count: 1,
      next: null,
      previous: null,
      results: [
        {
          id: 1,
          name: 'Ноутбук HP Pavilion 15',
          slug: 'hp-pavilion-15',
          sku: 'NB001',
          category: {
            id: 2,
            name: 'Ноутбуки',
            slug: 'laptops',
            parent: 'electronics',
          },
          description: 'Тестовый ноутбук',
          price: '65000.00',
          old_price: null,
          discount_percent: 0,
          stock: 5,
          in_stock: true,
          rating: null,
          reviews_count: 0,
        },
      ],
    })
  }),

  http.get('*/api/catalog/products/suggestions/', () => {
    return HttpResponse.json({
      suggestion: 'Ноутбук HP Pavilion 15',
    })
  }),
]
