import ReviewForm from '../components/ReviewForm'
import AddToCartButton from '../components/AddToCartButton'
import Breadcrumbs from '../components/Breadcrumbs'
import { Link, useParams } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import {
  productQuery,
  reviewsQuery,
} from '../api/queries'
import type { Review } from '../api/client'
import { formatPrice, formatDate } from '../lib/format'

export default function ProductPage() {
  const { slug = '' } = useParams()

  const product = useQuery(productQuery(slug))
  const reviews = useQuery(reviewsQuery(slug))

  if (product.isPending) {
    return (
      <main className="container">
        <div className="empty-message">
          Загрузка товара...
        </div>
      </main>
    )
  }

  if (product.isError || !product.data) {
    return (
      <main className="container">
        <div className="error-message">
          <h2>Не удалось загрузить товар</h2>

          <button onClick={() => product.refetch()}>
            Повторить попытку
          </button>

          <p>
            <Link to="/">Вернуться в каталог</Link>
          </p>
        </div>
      </main>
    )
  }

  const item = product.data

  const image = item.image
    ? new URL(item.image, window.location.origin).pathname
    : null

  return (
    <main className="container">
      <Breadcrumbs
        category={item.category}
        productName={item.name}
      />

      <Link to="/" className="back-link">
        ← Вернуться в каталог
      </Link>

      <section className="product-detail">
        <div className="detail-image">
          {image ? (
            <img src={image} alt={item.name} />
          ) : (
            <div className="image-placeholder">
              Нет фотографии
            </div>
          )}

          {item.discount_percent > 0 && (
            <span className="discount">
              −{item.discount_percent}%
            </span>
          )}
        </div>

        <div className="detail-content">
          <span className="product-category">
            {item.category.name}
          </span>

          <h1>{item.name}</h1>

          <p className="product-sku">
            Артикул: {item.sku}
          </p>

          <div className="rating">
            <span>★</span>

            {item.rating !== null
              ? item.rating.toFixed(1)
              : 'Нет оценок'}

            <small>
              ({item.reviews_count} отзывов)
            </small>
          </div>

          <div className="detail-price">
            <strong>{formatPrice(item.price)}</strong>

            {item.old_price &&
              Number(item.old_price) > Number(item.price) && (
                <del>{formatPrice(item.old_price)}</del>
              )}
          </div>

          <p className={item.in_stock ? 'stock' : 'out-of-stock'}>
            {item.in_stock
              ? `● В наличии: ${item.stock ?? 0} шт.`
              : '● Нет в наличии'}
          </p>

          <AddToCartButton product={item} />

          <div className="detail-description">
            <h2>Описание товара</h2>
            <p>{item.description || 'Описание отсутствует'}</p>
          </div>

          <div className="detail-description">
            <h2>Характеристики</h2>

            <dl className="specifications">
              <dt>Артикул</dt>
              <dd>{item.sku}</dd>

              <dt>Категория</dt>
              <dd>{item.category.name}</dd>

              <dt>Наличие</dt>
              <dd>{item.in_stock ? 'В наличии' : 'Нет в наличии'}</dd>
            </dl>
          </div>
        </div>
      </section>

      <section className="reviews-section">
        <h2>Отзывы покупателей</h2>

        <ReviewForm key={slug} slug={slug} />

        {reviews.isPending && (
          <p>Загрузка отзывов...</p>
        )}

        {reviews.isError && (
          <div className="error-message">
            <p>Не удалось загрузить отзывы</p>

            <button onClick={() => reviews.refetch()}>
              Повторить попытку
            </button>
          </div>
        )}

        {reviews.data?.length === 0 && (
          <div className="empty-message">
            У этого товара пока нет отзывов.
          </div>
        )}

        {reviews.data?.map((review: Review) => (
          <article key={review.id} className="review-card">
            <div className="review-header">
              <strong>{review.author}</strong>

              <span className="review-date">
                {formatDate(review.created_at)}
              </span>
            </div>

            <div className="review-stars">
              {'★'.repeat(review.rating)}
              {'☆'.repeat(5 - review.rating)}
            </div>

            <p>{review.text}</p>
          </article>
        ))}
      </section>
    </main>
  )
}
