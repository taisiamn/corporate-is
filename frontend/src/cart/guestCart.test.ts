import { beforeEach, describe, expect, it } from 'vitest'
import type { Product } from '../api/client'
import {
  readGuestCart,
  saveGuestCart,
  clearGuestCart,
  addGuestProduct,
  updateGuestQuantity,
  guestCartQuantity,
  guestCartTotal,
} from './guestCart'

const product: Product = {
  id: 1,
  name: 'Ноутбук HP',
  slug: 'hp-laptop',
  sku: 'NB001',
  category: {
    id: 1,
    name: 'Ноутбуки',
    slug: 'laptops',
    parent: null,
  },
  price: '65000.00',
  old_price: null,
  discount_percent: 0,
  stock: 5,
  in_stock: true,
  rating: null,
  reviews_count: 0,
}

describe('Guest cart', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('returns an empty cart initially', () => {
    expect(readGuestCart()).toEqual([])
  })

  it('adds a product to the cart', () => {
    const items = addGuestProduct([], product)

    expect(items).toHaveLength(1)
    expect(items[0].product_id).toBe(1)
    expect(items[0].quantity).toBe(1)
  })

  it('increases quantity of an existing product', () => {
    const items = addGuestProduct([], product)
    const updated = addGuestProduct(items, product, 2)

    expect(updated).toHaveLength(1)
    expect(updated[0].quantity).toBe(3)
  })

  it('prevents adding more than available stock', () => {
    expect(() => addGuestProduct([], product, 6))
      .toThrow('Недостаточно товара на складе')
  })

  it('prevents adding an unavailable product', () => {
    expect(() => addGuestProduct([], {
      ...product,
      stock: 0,
      in_stock: false,
    })).toThrow('Товара нет в наличии')
  })

  it('updates product quantity', () => {
    const items = addGuestProduct([], product)
    const updated = updateGuestQuantity(items, 1, 4)

    expect(updated[0].quantity).toBe(4)
  })

  it('removes a product when quantity becomes zero', () => {
    const items = addGuestProduct([], product)

    expect(updateGuestQuantity(items, 1, 0))
      .toEqual([])
  })

  it('calculates total quantity and price', () => {
    const items = addGuestProduct([], product, 3)

    expect(guestCartQuantity(items)).toBe(3)
    expect(guestCartTotal(items)).toBe('195000.00')
  })

  it('saves and restores the cart from localStorage', () => {
    const items = addGuestProduct([], product, 2)

    saveGuestCart(items)

    expect(readGuestCart()).toEqual(items)

    clearGuestCart()

    expect(readGuestCart()).toEqual([])
  })
})
