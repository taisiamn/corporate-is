import { useState } from 'react'

interface StarRatingProps {
  value: number
  onChange: (value: number) => void
  disabled?: boolean
}

export default function StarRating({
  value,
  onChange,
  disabled = false,
}: StarRatingProps) {
  const [hovered, setHovered] = useState(0)

  const activeRating = hovered || value

  const labels = [
    'Очень плохо',
    'Плохо',
    'Нормально',
    'Хорошо',
    'Отлично',
  ]

  return (
    <div className="star-rating-field">
      <div
        className="interactive-stars"
        role="group"
        aria-label="Оценка товара"
        onMouseLeave={() => setHovered(0)}
      >
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            disabled={disabled}
            className={
              star <= activeRating
                ? 'star-button active'
                : 'star-button'
            }
            aria-label={`Оценка ${star} из 5`}
            aria-pressed={value === star}
            title={labels[star - 1]}
            onMouseEnter={() => setHovered(star)}
            onClick={() => onChange(star)}
          >
            {star <= activeRating ? '★' : '☆'}
          </button>
        ))}
      </div>

      <span className="star-rating-label">
        {activeRating
          ? labels[activeRating - 1]
          : 'Выберите оценку'}
      </span>
    </div>
  )
}
