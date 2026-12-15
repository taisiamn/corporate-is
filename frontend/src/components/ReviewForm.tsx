import { useState } from 'react'
import { Link } from 'react-router'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'

import { useAuth } from '../auth/AuthContext'
import { api } from '../api/client'
import { reviewSchema } from '../schemas/review'
import type { ReviewFormData } from '../schemas/review'
import StarRating from './StarRating'

interface ReviewFormProps {
  slug: string
}

export default function ReviewForm({
  slug,
}: ReviewFormProps) {
  const auth = useAuth()
  const queryClient = useQueryClient()
  const [success, setSuccess] = useState(false)

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ReviewFormData>({
    resolver: zodResolver(reviewSchema),
    defaultValues: {
      rating: 0,
      text: '',
    },
  })

  async function onSubmit(data: ReviewFormData) {
    setSuccess(false)

    try {
      const result = await api.POST(
        '/api/catalog/products/{slug}/reviews/',
        {
          params: {
            path: { slug },
          },
          body: data,
        },
      )

      if (!result.response.ok) {
        const error: unknown = result.error

        let message = 'Не удалось отправить отзыв'

        if (result.response.status === 400) {
          message = 'Проверьте данные отзыва'

          if (Array.isArray(error)) {
            message = error.map(String).join(' ')
          } else if (error && typeof error === 'object') {
            if ('rating' in error) {
              setError('rating', {
                message: String(error.rating),
              })
            }

            if ('text' in error) {
              setError('text', {
                message: String(error.text),
              })
            }

            if ('detail' in error) {
              message = String(error.detail)
            } else if ('non_field_errors' in error) {
              message = String(error.non_field_errors)
            }
          }
        }

        if (result.response.status === 401) {
          message = 'Войдите в аккаунт повторно'
        }

        if (result.response.status === 403) {
          message = 'Недостаточно прав для добавления отзыва'
        }

        setError('root', { message })
        return
      }

      reset()
      setSuccess(true)

      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['reviews', slug],
        }),
        queryClient.invalidateQueries({
          queryKey: ['product', slug],
        }),
        queryClient.invalidateQueries({
          queryKey: ['products'],
        }),
      ])
    } catch {
      setError('root', {
        message: 'Не удалось отправить отзыв. Повторите попытку.',
      })
    }
  }

  if (auth.isLoading) {
    return <p>Загрузка...</p>
  }

  if (!auth.isAuthenticated) {
    return (
      <div className="review-login-message">
        Чтобы оставить отзыв,{' '}
        <Link to="/login">войдите в аккаунт</Link>
        {' '}или{' '}
        <Link to="/register">зарегистрируйтесь</Link>.
      </div>
    )
  }

  return (
    <form
      className="review-form"
      onSubmit={handleSubmit(onSubmit)}
      noValidate
    >
      <h3>Оставить отзыв</h3>

      <p className="review-form-description">
        Поделитесь своим мнением о товаре.
      </p>

      {errors.root && (
        <div className="review-form-error" role="alert">
          {errors.root.message}
        </div>
      )}

      <label>Ваша оценка</label>

      <Controller
        name="rating"
        control={control}
        render={({ field }) => (
          <StarRating
            value={field.value}
            onChange={field.onChange}
            disabled={isSubmitting}
          />
        )}
      />

      {errors.rating && (
        <span className="field-error">
          {errors.rating.message}
        </span>
      )}

      <label htmlFor="review-text">
        Ваш отзыв
      </label>

      <textarea
        id="review-text"
        {...register('text')}
        placeholder="Расскажите о достоинствах и недостатках товара..."
        rows={5}
        disabled={isSubmitting}
      />

      {errors.text && (
        <span className="field-error">
          {errors.text.message}
        </span>
      )}

      {success && (
        <div className="review-form-success" role="status">
          Спасибо! Ваш отзыв успешно отправлен.
        </div>
      )}

      <button
        type="submit"
        className="review-submit"
        disabled={isSubmitting}
      >
        {isSubmitting
          ? 'Отправляем...'
          : 'Отправить отзыв'}
      </button>
    </form>
  )
}
