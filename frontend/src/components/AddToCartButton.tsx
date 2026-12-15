import { useState } from 'react'
import { useCart } from '../cart/CartContext'
import type { Product } from '../api/client'

export default function AddToCartButton({
  product,
}: {
  product: Product
}) {
  const cart = useCart()
  const [message, setMessage] = useState('')
  const [failed, setFailed] = useState(false)

  const quantity =
    cart.items.find(
      (item) => item.product_id === product.id,
    )?.quantity ?? 0

  const limitReached =
    quantity >= (product.stock ?? 0)

  async function handleAdd() {
    setMessage('')
    setFailed(false)

    try {
      await cart.addProduct(product)
      setMessage('Товар добавлен в корзину')
    } catch (error) {
      setFailed(true)
      setMessage(
        error instanceof Error
          ? error.message
          : 'Не удалось добавить товар',
      )
    }
  }

  return (
    <div className="add-to-cart">
      <button
        type="button"
        className="add-cart-button"
        disabled={
          !product.in_stock ||
          limitReached ||
          cart.isLoading
        }
        onClick={() => void handleAdd()}
      >
        {!product.in_stock
          ? 'Нет в наличии'
          : limitReached
            ? 'Достигнут лимит'
            : quantity > 0
              ? `В корзине: ${quantity} шт. — добавить`
              : 'В корзину'}
      </button>

      {message && (
        <small
          role="status"
          className={
            failed ? 'cart-error' : 'cart-success'
          }
        >
          {message}
        </small>
      )}
    </div>
  )
}
