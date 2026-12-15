import { Link } from 'react-router'

export default function NotFoundPage() {
  return (
    <main className="container">
      <div className="not-found">
        <strong>404</strong>
        <h1>Страница не найдена</h1>
        <p>Возможно, страница была удалена или перемещена.</p>

        <Link to="/" className="primary-button">
          Вернуться в каталог
        </Link>
      </div>
    </main>
  )
}
