import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import { useAuth } from '../auth/AuthContext'
import { loginSchema } from '../schemas/auth'
import type { LoginFormData } from '../schemas/auth'

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const requestedPage = searchParams.get('next')
  const next =
    requestedPage &&
    /^\/(checkout|orders(?:\/\d+)?|manager\/orders(?:\/\d+)?)(?:\?[^#]*)?$/.test(requestedPage)
      ? requestedPage
      : '/'
  const [serverError, setServerError] = useState('')

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  })

  async function onSubmit(data: LoginFormData) {
    setServerError('')

    try {
      await login(data.username, data.password)
      navigate(next, { replace: true })
    } catch (error) {
      setServerError(
        error instanceof Error
          ? error.message
          : 'Не удалось войти в аккаунт',
      )
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          Tech<span>Store</span>
        </div>

        <h1>Вход в аккаунт</h1>
        <p className="auth-description">
          Войдите, чтобы совершать покупки
          и отслеживать заказы.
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
              placeholder="Введите логин"
              autoComplete="username"
            />
            {errors.username && (
              <span className="field-error">
                {errors.username.message}
              </span>
            )}
          </label>

          <label>
            Пароль
            <input
              {...register('password')}
              type="password"
              placeholder="Введите пароль"
              autoComplete="current-password"
            />
            {errors.password && (
              <span className="field-error">
                {errors.password.message}
              </span>
            )}
          </label>

          <button
            className="auth-submit"
            disabled={isSubmitting}
            type="submit"
          >
            {isSubmitting ? 'Выполняется вход...' : 'Войти'}
          </button>
        </form>

        <p className="auth-bottom">
          Нет аккаунта?{' '}
          <Link to="/register">Зарегистрироваться</Link>
        </p>

        <Link className="auth-back" to="/">
          ← Вернуться в каталог
        </Link>
      </div>
    </main>
  )
}
