import AddToCartButton from './AddToCartButton'
import { Link } from 'react-router'
import { queryClient } from '../api/queryClient'
import { productQuery } from '../api/queries'
import type { Product } from '../api/client'
import { formatPrice } from '../lib/format'

interface ProductCardProps {
  product: Product
}

export default function ProductCard({ product }: ProductCardProps) {
  const image = product.image
    ? new URL(product.image, window.location.origin).pathname
    : null

  return (
    <article className="product-card-wrapper">
    <Link
      to={`/products/${product.slug}`}
      className="product-card product-link"
      onMouseEnter={() => {
        void queryClient.prefetchQuery(productQuery(product.slug))
      }}
      onFocus={() => {
        void queryClient.prefetchQuery(productQuery(product.slug))
      }}
    >
      <div className="product-image">
        {image ? (
          <img
            src={image}
            alt={product.name}
            loading="lazy"
          />
        ) : (
          <div className="image-placeholder">Нет фотографии</div>
        )}

        {product.discount_percent > 0 && (
          <span className="discount">
            −{product.discount_percent}%
          </span>
        )}
      </div>

      <div className="product-content">
        <span className="product-category">
          {product.category.name}
        </span>

        <h3>{product.name}</h3>

        <div className="rating">
          <span>★</span>
          {product.rating !== null
            ? product.rating.toFixed(1)
            : 'Нет оценок'}
          <small>({product.reviews_count})</small>
        </div>

        <div className="price-row">
          <strong>{formatPrice(product.price)}</strong>

          {product.old_price &&
            Number(product.old_price) > Number(product.price) && (
              <del>{formatPrice(product.old_price)}</del>
            )}
        </div>

        <div className={product.in_stock ? 'stock' : 'out-of-stock'}>
          {product.in_stock ? '● В наличии' : '● Нет в наличии'}
        </div>
      </div>
    </Link>
      <AddToCartButton product={product} />
    </article>
  )
}
