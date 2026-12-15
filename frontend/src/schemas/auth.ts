import { z } from '../lib/zod'

export const loginSchema = z.object({
  username: z.string().trim().min(
    1,
    'Введите имя пользователя',
  ),
  password: z.string().min(
    1,
    'Введите пароль',
  ),
})

export const registerSchema = z.object({
  username: z.string().trim().min(
    3,
    'Минимум 3 символа',
  ).max(150),
  email: z.string().trim().email(
    'Введите корректную электронную почту',
  ),
  password: z.string().min(
    8,
    'Пароль должен содержать минимум 8 символов',
  ),
  confirmPassword: z.string(),
}).refine(
  (data) => data.password === data.confirmPassword,
  {
    message: 'Пароли не совпадают',
    path: ['confirmPassword'],
  },
)

export type LoginFormData = z.infer<typeof loginSchema>

export type RegisterFormData = z.infer<typeof registerSchema>
