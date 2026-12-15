import { createContext, useContext } from 'react'
import type { Product } from '../api/client'

export interface CartLine {
  product_id: number
  name: string
  slug: string
  image: string | null
  price: string
  stock: number
  quantity: number
}

export interface CartContextValue {
  items: CartLine[]
  total: string
  totalQuantity: number
  isLoading: boolean
  error: string
  addProduct: (
    product: Product,
    quantity?: number,
  ) => Promise<void>
  updateQuantity: (
    productId: number,
    quantity: number,
  ) => Promise<void>
  removeProduct: (
    productId: number,
  ) => Promise<void>
  clearCart: () => Promise<void>
  refreshCart: () => Promise<void>
}

export const CartContext =
  createContext<CartContextValue | null>(null)

export function useCart(): CartContextValue {
  const context = useContext(CartContext)

  if (!context) {
    throw new Error(
      'useCart must be used inside CartProvider',
    )
  }

  return context
}
