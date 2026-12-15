import { render, screen, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi } from 'vitest'
import { MemoryRouter } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { http, HttpResponse } from 'msw'

import { AuthContext } from '../auth/AuthContext'
import { server } from '../test/mocks/server'
import ReviewForm from './ReviewForm'

function renderForm(authenticated = true) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })

  return render(
    <MemoryRouter>
      <QueryClientProvider client={queryClient}>
        <AuthContext.Provider
          value={{
            user: null,
            isAuthenticated: authenticated,
            isManager: false,
            isLoading: false,
            login: vi.fn(),
            register: vi.fn(),
            logout: vi.fn(),
          }}
        >
          <ReviewForm slug="test-product" />
        </AuthContext.Provider>
      </QueryClientProvider>
    </MemoryRouter>,
  )
}

function fillReview() {
  fireEvent.click(
    screen.getByRole('button', {
      name: 'Оценка 5 из 5',
    }),
  )

  fireEvent.change(
    screen.getByLabelText('Ваш отзыв'),
    {
      target: {
        value: 'Отличный товар!',
      },
    },
  )
}

describe('ReviewForm', () => {
  it('предлагает гостю войти в аккаунт', () => {
    renderForm(false)

    expect(
      screen.getByRole('link', {
        name: 'войдите в аккаунт',
      }),
    ).toBeInTheDocument()
  })

  it('проверяет обязательные поля', async () => {
    renderForm()

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Отправить отзыв',
      }),
    )

    expect(
      await screen.findByText(
        'Выберите оценку от 1 до 5 звёзд',
      ),
    ).toBeInTheDocument()

    expect(
      screen.getByText('Напишите текст отзыва'),
    ).toBeInTheDocument()
  })

  it('позволяет выбрать оценку клавиатурой', async () => {
    renderForm()

    const user = userEvent.setup()

    const star = screen.getByRole('button', {
      name: 'Оценка 4 из 5',
    })

    star.focus()
    await user.keyboard('{Enter}')

    expect(star).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('успешно отправляет отзыв через API', async () => {
    server.use(
      http.post(
        '*/api/catalog/products/test-product/reviews/',
        async ({ request }) => {
          expect(await request.json()).toEqual({
            rating: 5,
            text: 'Отличный товар!',
          })

          return HttpResponse.json(
            {
              id: 1,
              rating: 5,
              text: 'Отличный товар!',
              author: 'customer1',
              created_at: '2026-12-15T10:00:00Z',
            },
            { status: 201 },
          )
        },
      ),
    )

    renderForm()
    fillReview()

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Отправить отзыв',
      }),
    )

    expect(
      await screen.findByText(
        'Спасибо! Ваш отзыв успешно отправлен.',
      ),
    ).toBeInTheDocument()
  })

  it('отображает ошибку повторного отзыва', async () => {
    server.use(
      http.post(
        '*/api/catalog/products/test-product/reviews/',
        () =>
          HttpResponse.json(
            ['Вы уже оставили отзыв на этот товар.'],
            { status: 400 },
          ),
      ),
    )

    renderForm()
    fillReview()

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Отправить отзыв',
      }),
    )

    expect(
      await screen.findByRole('alert'),
    ).toHaveTextContent(
      'Вы уже оставили отзыв на этот товар.',
    )
  })
})
