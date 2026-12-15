import {
  Link,
  isRouteErrorResponse,
  useRouteError,
  useRevalidator,
} from 'react-router'

export default function RouteErrorBoundary() {
  const error = useRouteError()
  const revalidator = useRevalidator()

  const notFound =
    isRouteErrorResponse(error) && error.status === 404

  return (
    <main className="container">
      <div className="error-message" role="alert">
        <h1>
          {notFound ? 'Товар не найден' : 'Произошла ошибка'}
        </h1>

        <p>
          {notFound
            ? 'Запрашиваемый товар отсутствует.'
            : 'Не удалось загрузить страницу. Попробуйте ещё раз.'}
        </p>

        {!notFound && (
          <button
            onClick={() => revalidator.revalidate()}
            disabled={revalidator.state === 'loading'}
          >
            Повторить попытку
          </button>
        )}

        <p>
          <Link to="/">Вернуться в каталог</Link>
        </p>
      </div>
    </main>
  )
}
