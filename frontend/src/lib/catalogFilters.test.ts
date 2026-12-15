import { describe, it, expect } from 'vitest'
import { readFilters, writeFilters } from './catalogFilters'

describe('Фильтры каталога', () => {
  it('читает параметры из URL', () => {
    const filters = readFilters(
      '?category=laptops&price_min=10000&page=2',
    )

    expect(filters.category).toBe('laptops')
    expect(filters.price_min).toBe(10000)
    expect(filters.page).toBe(2)
  })

  it('сохраняет фильтры в URL', () => {
    const search = writeFilters({
      category: 'smartphones',
      price_max: 50000,
      in_stock: true,
    })

    const params = new URLSearchParams(search)

    expect(params.get('category')).toBe('smartphones')
    expect(params.get('price_max')).toBe('50000')
    expect(params.get('in_stock')).toBe('true')
  })

  it('игнорирует некорректные значения', () => {
    const filters = readFilters(
      '?price_min=-100&price_max=abc&page=-1',
    )

    expect(filters.price_min).toBeUndefined()
    expect(filters.price_max).toBeUndefined()
    expect(filters.page).toBeUndefined()
  })

  it('сбрасывает все параметры', () => {
    expect(writeFilters({})).toBe('')
  })
})

it('игнорирует недопустимую сортировку', () => {
  expect(
    readFilters('?ordering=invalid'),
  ).toEqual({})
})

it('не сохраняет первую страницу в URL', () => {
  expect(
    writeFilters({ page: 1 }),
  ).toBe('')
})
