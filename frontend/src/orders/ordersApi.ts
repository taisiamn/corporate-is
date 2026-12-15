import { api } from '../api/client'
import type { Order } from '../api/client'
import type { CheckoutFormData } from '../schemas/checkout'

function getErrorMessage(error: unknown): string {
  if (error && typeof error === 'object') {
    if (
      'detail' in error &&
      typeof error.detail === 'string'
    ) {
      return error.detail
    }

    const messages = Object.values(error)
      .flat()
      .filter((value) => typeof value === 'string')

    if (messages.length) {
      return messages.join('. ')
    }
  }

  return 'Не удалось оформить заказ'
}

export async function checkoutOrder(
  values: CheckoutFormData,
): Promise<Order> {
  const { data, error } = await api.POST(
    '/api/orders/checkout/',
    {
      body: values,
    },
  )

  if (!data) {
    throw new Error(getErrorMessage(error))
  }

  return data
}

export async function fetchOrder(
  id: number,
): Promise<Order> {
  const { data, error } = await api.GET(
    '/api/orders/{id}/',
    {
      params: {
        path: { id },
      },
    },
  )

  if (!data) {
    throw new Error(getErrorMessage(error))
  }

  return data
}

export async function fetchOrders(page = 1) {
  const { data, error } = await api.GET(
    '/api/orders/',
    {
      params: {
        query: { page },
      },
    },
  )

  if (!data) {
    throw new Error(getErrorMessage(error))
  }

  return data
}

export async function cancelOrder(id: number): Promise<Order> {
  const { data, error } = await api.POST(
    '/api/orders/{id}/cancel/',
    {
      params: {
        path: { id },
      },
    },
  )

  if (!data) {
    throw new Error(getErrorMessage(error))
  }

  return data
}
