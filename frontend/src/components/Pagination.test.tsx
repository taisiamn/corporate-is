import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import Pagination from './Pagination'

describe('Pagination', () => {
  it('отображает текущую страницу', () => {
    render(
      <Pagination
        page={2}
        hasNext={true}
        hasPrevious={true}
        onChange={vi.fn()}
      />,
    )

    expect(screen.getByText('Страница 2')).toBeInTheDocument()
  })

  it('переходит на следующую страницу', () => {
    const onChange = vi.fn()

    render(
      <Pagination
        page={1}
        hasNext={true}
        hasPrevious={false}
        onChange={onChange}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Далее →' }))

    expect(onChange).toHaveBeenCalledWith(2)
  })

  it('переходит на предыдущую страницу', () => {
    const onChange = vi.fn()

    render(
      <Pagination
        page={2}
        hasNext={true}
        hasPrevious={true}
        onChange={onChange}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: '← Назад' }))

    expect(onChange).toHaveBeenCalledWith(1)
  })

  it('блокирует переход назад на первой странице', () => {
    render(
      <Pagination
        page={1}
        hasNext={true}
        hasPrevious={false}
        onChange={vi.fn()}
      />,
    )

    expect(
      screen.getByRole('button', { name: '← Назад' }),
    ).toBeDisabled()
  })

  it('скрывается при отсутствии других страниц', () => {
    const { container } = render(
      <Pagination
        page={1}
        hasNext={false}
        hasPrevious={false}
        onChange={vi.fn()}
      />,
    )

    expect(container).toBeEmptyDOMElement()
  })
})
