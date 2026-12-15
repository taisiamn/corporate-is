import ProductSkeleton from './ProductSkeleton'

export default function RouteFallback() {
  return (
    <main className="container">
      <h2>Загрузка страницы...</h2>

      <div className="product-grid">
        {Array.from({ length: 6 }, (_, index) => (
          <ProductSkeleton key={index} />
        ))}
      </div>
    </main>
  )
}
