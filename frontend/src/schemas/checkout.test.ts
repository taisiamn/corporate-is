import { describe, expect, it } from 'vitest'
import { checkoutSchema } from './checkout'

const validOrder = {
  full_name: 'Иванова Анна',
  phone: '+79991234567',
  email: 'customer1@example.com',
  delivery_method: 'pickup',
  address: '',
  comment: '',
  promo_code: 'TECH10',
}

describe('Checkout validation', () => {
  it('accepts a valid pickup order', () => {
    expect(checkoutSchema.safeParse(
      validOrder,
    ).success).toBe(true)
  })

  it('rejects an invalid phone number', () => {
    expect(checkoutSchema.safeParse({
      ...validOrder,
      phone: '123',
    }).success).toBe(false)
  })

  it('rejects courier delivery without address', () => {
    expect(checkoutSchema.safeParse({
      ...validOrder,
      delivery_method: 'courier',
      address: '',
    }).success).toBe(false)
  })

  it('accepts courier delivery with address', () => {
    expect(checkoutSchema.safeParse({
      ...validOrder,
      delivery_method: 'courier',
      address: 'ул. Ленина, д. 10',
    }).success).toBe(true)
  })
})
