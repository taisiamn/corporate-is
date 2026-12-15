import { act, renderHook } from '@testing-library/react'
import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
} from 'vitest'
import { useDebounce } from './useDebounce'

describe('useDebounce', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('возвращает начальное значение', () => {
    const { result } = renderHook(() =>
      useDebounce(10000, 400),
    )

    expect(result.current).toBe(10000)
  })

  it('обновляет значение только через 400 мс', () => {
    const { result, rerender } = renderHook(
      ({ value }) => useDebounce(value, 400),
      {
        initialProps: { value: 10000 },
      },
    )

    rerender({ value: 50000 })

    act(() => {
      vi.advanceTimersByTime(399)
    })

    expect(result.current).toBe(10000)

    act(() => {
      vi.advanceTimersByTime(1)
    })

    expect(result.current).toBe(50000)
  })

  it('отменяет предыдущий таймер при быстром вводе', () => {
    const { result, rerender } = renderHook(
      ({ value }) => useDebounce(value, 400),
      {
        initialProps: { value: 0 },
      },
    )

    rerender({ value: 5000 })

    act(() => {
      vi.advanceTimersByTime(200)
    })

    rerender({ value: 50000 })

    act(() => {
      vi.advanceTimersByTime(200)
    })

    expect(result.current).toBe(0)

    act(() => {
      vi.advanceTimersByTime(200)
    })

    expect(result.current).toBe(50000)
  })
})
