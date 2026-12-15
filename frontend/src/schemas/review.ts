import { z } from '../lib/zod'

export const reviewSchema = z.object({
  rating: z.number()
    .int()
    .min(1, 'Выберите оценку от 1 до 5 звёзд')
    .max(5),

  text: z.string()
    .trim()
    .min(1, 'Напишите текст отзыва'),
})

export type ReviewFormData = z.infer<typeof reviewSchema>
