import { z } from '../lib/zod'

export const checkoutSchema = z.object({
  full_name: z.string()
    .trim()
    .min(3, 'Укажите ФИО получателя')
    .max(200),

  phone: z.string()
    .min(1, 'Укажите номер телефона')
    .max(20)
    .refine(
      (value) => /^[78]\d{10}$/.test(value.replace(/\D/g, '')),
      'Введите корректный номер телефона',
    ),

  email: z.string()
    .email('Введите корректную электронную почту'),

  delivery_method: z.enum(['pickup', 'courier']),

  address: z.string().max(300),

  comment: z.string(),

  promo_code: z.string().max(30),
}).superRefine((data, ctx) => {
  if (
    data.delivery_method === 'courier' &&
    !data.address.trim()
  ) {
    ctx.addIssue({
      code: 'custom',
      path: ['address'],
      message: 'Укажите адрес доставки',
    })
  }
})

export type CheckoutFormData = z.infer<typeof checkoutSchema>
