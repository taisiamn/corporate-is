import {
  useCallback,
  useEffect,
  useState,
} from 'react'
import type { ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'

import { api } from '../api/client'
import type { User } from '../api/client'
import { AuthContext } from './AuthContext'
import type { RegisterData } from './AuthContext'
import { tokenStorage } from './tokenStorage'

export default function AuthProvider({
  children,
}: {
  children: ReactNode
}) {
  const queryClient = useQueryClient()

  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const logout = useCallback(() => {
    tokenStorage.clear()
    setUser(null)

    void queryClient.cancelQueries()
    queryClient.clear()
  }, [queryClient])

  useEffect(() => {
    let active = true

    async function initialize() {
      try {
        if (
          !tokenStorage.getAccess() &&
          !tokenStorage.getRefresh()
        ) {
          return
        }

        const { data, response } = await api.GET(
          '/api/auth/me/',
        )

        if (!active) {
          return
        }

        if (data) {
          setUser(data)
        } else if (response.status === 401) {
          logout()
        }
      } catch {
        if (active) {
          setUser(null)
        }
      } finally {
        if (active) {
          setIsLoading(false)
        }
      }
    }

    window.addEventListener('auth:expired', logout)

    void initialize()

    return () => {
      active = false

      window.removeEventListener(
        'auth:expired',
        logout,
      )
    }
  }, [logout])

  async function login(
    username: string,
    password: string,
  ) {
    const { data } = await api.POST(
      '/api/auth/token/',
      {
        body: { username, password },
      },
    )

    if (!data?.access || !data?.refresh) {
      throw new Error(
        'Неверное имя пользователя или пароль.',
      )
    }

    tokenStorage.setTokens(
      data.access,
      data.refresh,
    )

    try {
      const result = await api.GET('/api/auth/me/')

      if (!result.data) {
        throw new Error(
          'Не удалось получить данные пользователя.',
        )
      }

      await queryClient.cancelQueries()
      queryClient.clear()

      setUser(result.data)
    } catch (error) {
      logout()
      throw error
    }
  }

  async function register(data: RegisterData) {
    const result = await api.POST(
      '/api/auth/register/',
      { body: data },
    )

    if (!result.response.ok) {
      throw new Error(
        'Не удалось зарегистрироваться. Проверьте введённые данные.',
      )
    }

    await login(data.username, data.password)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: user !== null,
        isManager: user?.is_manager ?? false,
        isLoading,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
