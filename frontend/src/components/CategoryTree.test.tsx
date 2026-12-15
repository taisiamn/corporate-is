import { render, screen, within, fireEvent } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { describe, it, expect, vi } from 'vitest'
import CategoryTree from './CategoryTree'

describe('CategoryTree', () => {
  it('отображает вложенные категории и позволяет выбрать дочернюю', async () => {
    const client = new QueryClient({
      defaultOptions: {
        queries: {
          retry: false,
          gcTime: 0,
        },
      },
    })

    const onChange = vi.fn()

    render(
      <QueryClientProvider client={client}>
        <CategoryTree onChange={onChange} />
      </QueryClientProvider>,
    )

    const parent = await screen.findByRole('button', {
      name: 'Электроника',
    })

    const parentItem = parent.closest('.category-item')!

    const child = within(parentItem as HTMLElement).getByRole(
      'button',
      { name: 'Ноутбуки' },
    )

    expect(child).toBeInTheDocument()

    fireEvent.click(child)

    expect(onChange).toHaveBeenCalledWith('laptops')
  })
})
