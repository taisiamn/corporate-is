import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import CatalogToolbar from './CatalogToolbar'

describe('CatalogToolbar', () => {
  it('отображает поиск и сортировку', () => {
    render(
      <CatalogToolbar filters={{}} onChange={vi.fn()} />,
    )

    expect(
      screen.getByLabelText('Поиск товаров'),
    ).toBeInTheDocument()

    expect(
      screen.getByLabelText('Сортировка товаров'),
    ).toBeInTheDocument()
  })

  it('изменяет поисковый запрос', () => {
    const onChange = vi.fn()

    render(
      <CatalogToolbar filters={{}} onChange={onChange} />,
    )

    fireEvent.change(
      screen.getByLabelText('Поиск товаров'),
      { target: { value: 'ноутбук' } },
    )

    expect(onChange).toHaveBeenCalledWith({
      q: 'ноутбук',
      page: 1,
    })
  })

  it('сортирует товары по возрастанию цены', () => {
    const onChange = vi.fn()

    render(
      <CatalogToolbar filters={{}} onChange={onChange} />,
    )

    fireEvent.change(
      screen.getByLabelText('Сортировка товаров'),
      { target: { value: 'price' } },
    )

    expect(onChange).toHaveBeenCalledWith({
      ordering: ['price'],
      page: 1,
    })
  })

  it('сортирует товары по рейтингу', () => {
    const onChange = vi.fn()

    render(
      <CatalogToolbar filters={{}} onChange={onChange} />,
    )

    fireEvent.change(
      screen.getByLabelText('Сортировка товаров'),
      { target: { value: '-rating' } },
    )

    expect(onChange).toHaveBeenCalledWith({
      ordering: ['-rating'],
      page: 1,
    })
  })
})
