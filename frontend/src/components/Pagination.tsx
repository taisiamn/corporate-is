interface PaginationProps {
  page: number
  hasNext: boolean
  hasPrevious: boolean
  onChange: (page: number) => void
}

export default function Pagination({
  page,
  hasNext,
  hasPrevious,
  onChange,
}: PaginationProps) {
  if (!hasNext && !hasPrevious) {
    return null
  }

  return (
    <nav className="pagination" aria-label="Страницы каталога">
      <button
        disabled={!hasPrevious}
        onClick={() => onChange(page - 1)}
      >
        ← Назад
      </button>

      <span>Страница {page}</span>

      <button
        disabled={!hasNext}
        onClick={() => onChange(page + 1)}
      >
        Далее →
      </button>
    </nav>
  )
}
