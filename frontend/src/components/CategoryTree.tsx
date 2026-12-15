import { useQuery } from '@tanstack/react-query'
import { categoriesQuery } from '../api/queries'
import type { Category } from '../api/client'

interface CategoryTreeProps {
  selected?: string
  onChange: (category?: string) => void
}

export default function CategoryTree({
  selected,
  onChange,
}: CategoryTreeProps) {
  const { data, isPending, isError } = useQuery(categoriesQuery())

  function renderTree(parent: string | null) {
    return data
      ?.filter((category: Category) => category.parent === parent)
      .map((category: Category) => (
        <div key={category.id} className="category-item">
          <button
            type="button"
            className={`category-button ${
              selected === category.slug ? 'active' : ''
            }`}
            onClick={() => onChange(category.slug)}
          >
            {category.name}
          </button>

          <div className="category-children">
            {renderTree(category.slug)}
          </div>
        </div>
      ))
  }

  return (
    <div className="category-panel">
      <h3>Категории</h3>

      {isPending && <p>Загрузка категорий...</p>}
      {isError && <p>Не удалось загрузить категории</p>}

      <button
        type="button"
        className={`category-button ${!selected ? 'active' : ''}`}
        onClick={() => onChange(undefined)}
      >
        Все товары
      </button>

      {renderTree(null)}
    </div>
  )
}
