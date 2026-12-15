import { describe, it, expect } from 'vitest'
import { formatPrice, formatDate } from './format'

describe('Форматирование данных', () => {
  it('форматирует цену в рублях', () => {
    const result = formatPrice('2990.00')

    expect(result).toContain('₽')
    expect(result.replace(/\s/g, '')).toContain('2990')
  })

  it('принимает числовую цену', () => {
    expect(formatPrice(2990)).toBe(formatPrice('2990'))
  })

  it('форматирует дату на русском языке', () => {
    const result = formatDate('2026-12-15T12:00:00Z')

    expect(result).toContain('15')
    expect(result).toContain('декабря')
    expect(result).toContain('2026')
  })
})
