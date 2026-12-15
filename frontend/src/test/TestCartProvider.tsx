import type { ReactNode } from 'react'
import { vi } from 'vitest'
import {
  CartContext,
  type CartContextValue,
} from '../cart/CartContext'

export default function TestCartProvider({
  children,
}: {
  children: ReactNode
}) {
  const value: CartContextValue = {
    items: [],
    total: '0.00',
    totalQuantity: 0,
    isLoading: false,
    error: '',
    addProduct: vi.fn(async () => {}),
    updateQuantity: vi.fn(async () => {}),
    removeProduct: vi.fn(async () => {}),
    clearCart: vi.fn(async () => {}),
    refreshCart: vi.fn(async () => {}),
  }

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  )
}
