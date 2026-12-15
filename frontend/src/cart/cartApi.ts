import { api } from '../api/client'
import type { Cart } from '../api/client'
import type { GuestCartItem } from './guestCart'

function requireCart(
  data: Cart | undefined,
  error: unknown,
): Cart {
  if (data) {
    return data
  }

  if (
    error &&
    typeof error === 'object' &&
    'detail' in error &&
    typeof error.detail === 'string'
  ) {
    throw new Error(error.detail)
  }

  throw new Error(
    'Не удалось выполнить операцию с корзиной',
  )
}

export async function fetchCart(): Promise<Cart> {
  const { data, error } = await api.GET(
    '/api/cart/',
  )

  return requireCart(data, error)
}

export async function addCartProduct(
  productId: number,
  quantity = 1,
): Promise<Cart> {
  const { data, error } = await api.POST(
    '/api/cart/add/',
    {
      body: {
        product_id: productId,
        quantity,
      },
    },
  )

  return requireCart(data, error)
}

export async function updateCartProduct(
  productId: number,
  quantity: number,
): Promise<Cart> {
  const { data, error } = await api.PATCH(
    '/api/cart/items/{product_id}/',
    {
      params: {
        path: { product_id: productId },
      },
      body: { quantity },
    },
  )

  return requireCart(data, error)
}

export async function removeCartProduct(
  productId: number,
): Promise<Cart> {
  const { data, error } = await api.DELETE(
    '/api/cart/items/{product_id}/',
    {
      params: {
        path: { product_id: productId },
      },
    },
  )

  return requireCart(data, error)
}

export async function clearServerCart(): Promise<Cart> {
  const { data, error } = await api.DELETE(
    '/api/cart/',
  )

  return requireCart(data, error)
}

export async function mergeGuestCart(
  items: GuestCartItem[],
): Promise<Cart> {
  const { data, error } = await api.POST(
    '/api/cart/merge/',
    {
      body: {
        items: items.map((item) => ({
          product: item.product_id,
          quantity: item.quantity,
        })),
      },
    },
  )

  return requireCart(data, error)
}
