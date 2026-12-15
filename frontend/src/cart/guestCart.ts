import type { Product } from '../api/client'

const STORAGE_KEY = 'techstore_guest_cart'

export interface GuestCartItem {
  product_id: number
  name: string
  slug: string
  image: string | null
  price: string
  stock: number
  quantity: number
}

export function readGuestCart(): GuestCartItem[] {
  try {
    const data = JSON.parse(
      localStorage.getItem(STORAGE_KEY) ?? '[]',
    )

    return Array.isArray(data) ? data : []
  } catch {
    return []
  }
}

export function saveGuestCart(items: GuestCartItem[]) {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(items),
  )
}

export function clearGuestCart() {
  localStorage.removeItem(STORAGE_KEY)
}

export function addGuestProduct(
  items: GuestCartItem[],
  product: Product,
  quantity = 1,
): GuestCartItem[] {
  const stock = product.stock ?? 0

  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new Error('Некорректное количество')
  }

  if (!product.in_stock || stock < 1) {
    throw new Error('Товара нет в наличии')
  }

  const existing = items.find(
    (item) => item.product_id === product.id,
  )

  const nextQuantity =
    (existing?.quantity ?? 0) + quantity

  if (nextQuantity > Math.min(stock, 99)) {
    throw new Error('Недостаточно товара на складе')
  }

  const nextItem: GuestCartItem = {
    product_id: product.id,
    name: product.name,
    slug: product.slug,
    image: product.image ?? null,
    price: product.price,
    stock,
    quantity: nextQuantity,
  }

  if (existing) {
    return items.map((item) =>
      item.product_id === product.id
        ? nextItem
        : item,
    )
  }

  if (items.length >= 100) {
    throw new Error('Корзина переполнена')
  }

  return [...items, nextItem]
}

export function updateGuestQuantity(
  items: GuestCartItem[],
  productId: number,
  quantity: number,
): GuestCartItem[] {
  if (!Number.isInteger(quantity) || quantity < 0) {
    throw new Error('Некорректное количество')
  }

  if (quantity === 0) {
    return items.filter(
      (item) => item.product_id !== productId,
    )
  }

  return items.map((item) => {
    if (item.product_id !== productId) {
      return item
    }

    if (quantity > Math.min(item.stock, 99)) {
      throw new Error(
        'Недостаточно товара на складе',
      )
    }

    return { ...item, quantity }
  })
}

export function guestCartQuantity(
  items: GuestCartItem[],
): number {
  return items.reduce(
    (sum, item) => sum + item.quantity,
    0,
  )
}

export function guestCartTotal(
  items: GuestCartItem[],
): string {
  const total = items.reduce(
    (sum, item) =>
      sum +
      Math.round(Number(item.price) * 100) *
        item.quantity,
    0,
  )

  return (total / 100).toFixed(2)
}
