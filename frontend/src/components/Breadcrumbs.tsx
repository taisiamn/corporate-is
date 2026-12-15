import { Link } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { categoriesQuery } from '../api/queries'
import type { Category } from '../api/client'

interface BreadcrumbsProps {
  category: Category
  productName: string
}

export default function Breadcrumbs({
  category,
  productName,
}: BreadcrumbsProps) {
  const { data: categories = [] } = useQuery(
    categoriesQuery(),
  )

  const chain: Category[] = [category]
  const visited = new Set([category.slug])

  let parent = category.parent

  while (parent && !visited.has(parent)) {
    const item = categories.find(
      (category) => category.slug === parent,
    )

    if (!item) break

    chain.unshift(item)
    visited.add(item.slug)
    parent = item.parent
  }

  return (
    <nav
      className="breadcrumbs"
      aria-label="Хлебные крошки"
    >
      <Link to="/">Каталог</Link>

      {chain.map((item) => (
        <span key={item.slug}>
          <span className="breadcrumb-separator"> / </span>

          <Link
            to={`/?category=${encodeURIComponent(item.slug)}`}
          >
            {item.name}
          </Link>
        </span>
      ))}

      <span className="breadcrumb-separator"> / </span>

      <span aria-current="page">
        {productName}
      </span>
    </nav>
  )
}
