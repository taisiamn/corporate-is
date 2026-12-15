import type { ReactNode } from 'react'
import { Link, Navigate } from 'react-router'
import { useAuth } from '../auth/AuthContext'

export default function ManagerGuard({
  children,
}: {
  children: ReactNode
}) {
  const auth = useAuth()

  if (auth.isLoading) {
    return (
      <main className="manager-page">
        <p>Проверка прав доступа...</p>
      </main>
    )
  }

  if (!auth.isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  if (!auth.isManager) {
    return (
      <main className="manager-page">
        <div className="manager-panel">
          <h1>Доступ запрещён</h1>
          <p>Этот раздел доступен только менеджерам.</p>
          <Link to="/">Вернуться в каталог</Link>
        </div>
      </main>
    )
  }

  return <>{children}</>
}
