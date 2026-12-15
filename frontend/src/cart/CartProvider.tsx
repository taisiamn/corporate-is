import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'

import { useAuth } from '../auth/AuthContext'
import type { Cart, Product } from '../api/client'
import { CartContext } from './CartContext'

import {
  readGuestCart,
  saveGuestCart,
  clearGuestCart,
  addGuestProduct,
  updateGuestQuantity,
  guestCartQuantity,
  guestCartTotal,
} from './guestCart'

import {
  fetchCart,
  addCartProduct,
  updateCartProduct,
  removeCartProduct,
  clearServerCart,
  mergeGuestCart,
} from './cartApi'

export default function CartProvider({
  children,
}: {
  children: ReactNode
}) {
  const auth = useAuth()
  const username = auth.user?.username ?? null

  const [guestItems, setGuestItems] =
    useState(readGuestCart)

  const [serverCart, setServerCart] =
    useState<Cart | null>(null)

  const [loadedUser, setLoadedUser] =
    useState<string | null>(null)

  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  const busy = useRef(false)
  const currentUser = useRef(username)
  useEffect(() => {
    currentUser.current = username
  }, [username])

  const initialization = useRef<{
    username: string
    promise: Promise<Cart>
  } | null>(null)

  useEffect(() => {
    if (auth.isLoading) return

    let active = true

    if (!username) {
      initialization.current = null

      queueMicrotask(() => {
        if (!active) return

        setServerCart(null)
        setLoadedUser(null)
        setGuestItems(readGuestCart())
        setIsLoading(false)
        setError('')
      })

      return () => {
        active = false
      }
    }

    queueMicrotask(() => {
      if (!active) return

      setIsLoading(true)
      setError('')
    })

    if (initialization.current?.username !== username) {
      const promise = async () => {
        const guest = readGuestCart()

        if (guest.length > 0) {
          const cart = await mergeGuestCart(guest)

          if (currentUser.current === username) {
            clearGuestCart()
          }

          return cart
        }

        return fetchCart()
      }

      initialization.current = {
        username,
        promise: promise(),
      }
    }

    initialization.current.promise
      .then((cart) => {
        if (!active) return

        setServerCart(cart)
        setLoadedUser(username)
        setGuestItems(readGuestCart())
      })
      .catch((err: unknown) => {
        if (!active) return

        setError(
          err instanceof Error
            ? err.message
            : 'Не удалось загрузить корзину',
        )
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [username, auth.isLoading])

  const ready =
    !auth.isLoading &&
    !isLoading &&
    (!username || loadedUser === username)

  async function perform(
    action: () => Promise<void>,
  ) {
    if (!ready || busy.current) {
      throw new Error('Корзина пока недоступна')
    }

    busy.current = true
    setIsLoading(true)
    setError('')

    try {
      await action()
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Ошибка корзины'

      setError(message)
      throw err
    } finally {
      busy.current = false
      setIsLoading(false)
    }
  }

  function updateGuest(
    items: ReturnType<typeof readGuestCart>,
  ) {
    saveGuestCart(items)
    setGuestItems(items)
  }

  async function applyServerCart(
    promise: Promise<Cart>,
  ) {
    const cart = await promise

    if (currentUser.current === username) {
      setServerCart(cart)
    }
  }

  async function addProduct(
    product: Product,
    quantity = 1,
  ) {
    await perform(async () => {
      if (username) {
        await applyServerCart(
          addCartProduct(product.id, quantity),
        )
      } else {
        updateGuest(
          addGuestProduct(
            readGuestCart(),
            product,
            quantity,
          ),
        )
      }
    })
  }

  async function updateQuantity(
    productId: number,
    quantity: number,
  ) {
    await perform(async () => {
      if (username) {
        const previousCart = serverCart

        if (previousCart) {
          const items = previousCart.items
            .map((item) =>
              item.product_id === productId
                ? { ...item, quantity }
                : item,
            )
            .filter((item) => item.quantity > 0)

          const totalCents = items.reduce(
            (sum, item) =>
              sum + Math.round(Number(item.price) * 100) * item.quantity,
            0,
          )

          setServerCart({
            ...previousCart,
            items,
            total: (totalCents / 100).toFixed(2),
            total_quantity: items.reduce(
              (sum, item) => sum + item.quantity,
              0,
            ),
          })
        }

        try {
          await applyServerCart(
            updateCartProduct(productId, quantity),
          )
        } catch (error) {
          if (currentUser.current === username) {
            setServerCart(previousCart)
          }

          throw error
        }
      } else {
        updateGuest(
          updateGuestQuantity(
            readGuestCart(),
            productId,
            quantity,
          ),
        )
      }
    })
  }

  async function removeProduct(productId: number) {
    await perform(async () => {
      if (username) {
        await applyServerCart(
          removeCartProduct(productId),
        )
      } else {
        updateGuest(
          readGuestCart().filter(
            (item) => item.product_id !== productId,
          ),
        )
      }
    })
  }

  async function clearCart() {
    await perform(async () => {
      if (username) {
        await applyServerCart(clearServerCart())
      } else {
        updateGuest([])
      }
    })
  }

  async function refreshCart() {
    await perform(async () => {
      if (username) {
        await applyServerCart(fetchCart())
      } else {
        setGuestItems(readGuestCart())
      }
    })
  }

  const personalCart =
    username && loadedUser === username
      ? serverCart
      : null

  const items = username
    ? personalCart?.items ?? []
    : guestItems

  const total = username
    ? personalCart?.total ?? '0.00'
    : guestCartTotal(guestItems)

  const totalQuantity = username
    ? personalCart?.total_quantity ?? 0
    : guestCartQuantity(guestItems)

  return (
    <CartContext.Provider
      value={{
        items,
        total,
        totalQuantity,
        isLoading:
          auth.isLoading ||
          isLoading ||
          Boolean(username && loadedUser !== username && !error),
        error,
        addProduct,
        updateQuantity,
        removeProduct,
        clearCart,
        refreshCart,
      }}
    >
      {children}
    </CartContext.Provider>
  )
}
