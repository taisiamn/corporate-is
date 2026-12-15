import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import { useAuth } from '../auth/AuthContext'
import { registerSchema } from '../schemas/auth'
import type { RegisterFormData } from '../schemas/auth'

export default function RegisterPage() {
  const auth = useAuth()
  const navigate = useNavigate()
  const [serverError, setServerError] = useState('')

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
  })

  async function onSubmit(data: RegisterFormData) {
    setServerError('')

    try {
      await auth.register({
        username: data.username,
        email: data.email,
        password: data.password,
      })

      navigate('/', { replace: true })
    } catch (error) {
      setServerError(
        error instanceof Error
          ? error.message
          : 'Ошибка регистрации',
      )
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          Tech<span>Store</span>
        </div>

        <h1>Создание аккаунта</h1>

        <p className="auth-description">
          Зарегистрируйтесь, чтобы делать покупки
          в TechStore.
        </p>

        {serverError && (
          <div className="auth-error" role="alert">
            {serverError}
          </div>
        )}

        <form
          className="auth-form"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
        >
          <label>
            Имя пользователя
            <input
              {...register('username')}
              placeholder="Придумайте логин"
              autoComplete="username"
            />
            {errors.username && (
              <span className="field-error">
                {errors.username.message}
              </span>
            )}
          </label>

          <label>
            Электронная почта
            <input
              {...register('email')}
              type="email"
              placeholder="example@mail.ru"
              autoComplete="email"
            />
            {errors.email && (
              <span className="field-error">
                {errors.email.message}
              </span>
            )}
          </label>

          <label>
            Пароль
            <input
              {...register('password')}
              type="password"
              placeholder="Минимум 8 символов"
              autoComplete="new-password"
            />
            {errors.password && (
              <span className="field-error">
                {errors.password.message}
              </span>
            )}
          </label>

          <label>
            Повторите пароль
            <input
              {...register('confirmPassword')}
              type="password"
              placeholder="Повторите пароль"
              autoComplete="new-password"
            />
            {errors.confirmPassword && (
              <span className="field-error">
                {errors.confirmPassword.message}
              </span>
            )}
          </label>

          <button
            className="auth-submit"
            disabled={isSubmitting}
            type="submit"
          >
            {isSubmitting
              ? 'Создаём аккаунт...'
              : 'Зарегистрироваться'}
          </button>
        </form>

        <p className="auth-bottom">
          Уже есть аккаунт?{' '}
          <Link to="/login">Войти</Link>
        </p>

        <Link className="auth-back" to="/">
          ← Вернуться в каталог
        </Link>
      </div>
    </main>
  )
}
