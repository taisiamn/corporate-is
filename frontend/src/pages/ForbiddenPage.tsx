import { Link } from 'react-router'

export default function ForbiddenPage() {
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
