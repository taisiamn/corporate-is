import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import ProductFilters from './ProductFilters'

describe('ProductFilters', () => {
  it('отображает поля фильтрации', () => {
    render(
      <ProductFilters filters={{}} onChange={vi.fn()} />,
    )

    expect(screen.getByLabelText('Цена от, ₽')).toBeInTheDocument()
    expect(screen.getByLabelText('Цена до, ₽')).toBeInTheDocument()
    expect(screen.getByLabelText('Только в наличии')).toBeInTheDocument()
    expect(screen.getByLabelText('Товары со скидкой')).toBeInTheDocument()
  })

  it('изменяет минимальную цену', () => {
    const onChange = vi.fn()

    render(
      <ProductFilters filters={{}} onChange={onChange} />,
    )

    fireEvent.change(
      screen.getByLabelText('Цена от, ₽'),
      { target: { value: '10000' } },
    )

    expect(onChange).toHaveBeenCalledWith({
      price_min: 10000,
      page: 1,
    })
  })

  it('включает фильтр наличия', () => {
    const onChange = vi.fn()

    render(
      <ProductFilters filters={{}} onChange={onChange} />,
    )

    fireEvent.click(
      screen.getByLabelText('Только в наличии'),
    )

    expect(onChange).toHaveBeenCalledWith({
      in_stock: true,
      page: 1,
    })
  })

  it('включает фильтр скидок', () => {
    const onChange = vi.fn()

    render(
      <ProductFilters filters={{}} onChange={onChange} />,
    )

    fireEvent.click(
      screen.getByLabelText('Товары со скидкой'),
    )

    expect(onChange).toHaveBeenCalledWith({
      on_sale: true,
      page: 1,
    })
  })

  it('сбрасывает фильтры', () => {
    const onChange = vi.fn()

    render(
      <ProductFilters
        filters={{ price_min: 10000, in_stock: true }}
        onChange={onChange}
      />,
    )

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Сбросить фильтры',
      }),
    )

    expect(onChange).toHaveBeenCalledWith({})
  })
})
