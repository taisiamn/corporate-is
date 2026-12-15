import {
  beforeEach,
  afterEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'

import { authFetch } from './authFetch'
import { tokenStorage } from './tokenStorage'

function createRequest() {
  return new Request(
    `${window.location.origin}/api/auth/me/`,
  )
}

describe('JWT authentication', () => {
  beforeEach(() => {
    tokenStorage.clear()
  })

  afterEach(() => {
    tokenStorage.clear()
    vi.unstubAllGlobals()
  })

  it('stores access and refresh tokens', () => {
    tokenStorage.setTokens('access-token', 'refresh-token')

    expect(tokenStorage.getAccess()).toBe('access-token')
    expect(tokenStorage.getRefresh()).toBe('refresh-token')
  })

  it('clears tokens on logout', () => {
    tokenStorage.setTokens('access-token', 'refresh-token')
    tokenStorage.clear()

    expect(tokenStorage.getAccess()).toBeNull()
    expect(tokenStorage.getRefresh()).toBeNull()
  })

  it('adds authorization header to API requests', async () => {
    tokenStorage.setTokens('access-token', 'refresh-token')

    const fetchMock = vi.fn(async () =>
      new Response('{}', { status: 200 }),
    )

    vi.stubGlobal('fetch', fetchMock)

    await authFetch(createRequest())

    const request = fetchMock.mock.calls[0] as unknown as [Request]

    expect(request[0].headers.get('Authorization'))
      .toBe('Bearer access-token')
  })

  it('refreshes an expired access token and retries request', async () => {
    tokenStorage.setTokens('old-access', 'refresh-token')

    const fetchMock = vi.fn()
      .mockResolvedValueOnce(
        new Response('{}', { status: 401 }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ access: 'new-access' }),
          {
            status: 200,
            headers: {
              'Content-Type': 'application/json',
            },
          },
        ),
      )
      .mockResolvedValueOnce(
        new Response('{}', { status: 200 }),
      )

    vi.stubGlobal('fetch', fetchMock)

    const response = await authFetch(createRequest())

    expect(response.status).toBe(200)
    expect(tokenStorage.getAccess()).toBe('new-access')
    expect(fetchMock).toHaveBeenCalledTimes(3)

    expect(fetchMock.mock.calls[1][0])
      .toBe('/api/auth/token/refresh/')

    const retriedRequest = fetchMock.mock.calls[2][0] as Request

    expect(retriedRequest.headers.get('Authorization'))
      .toBe('Bearer new-access')
  })

  it('clears tokens when refresh token is invalid', async () => {
    tokenStorage.setTokens('old-access', 'invalid-refresh')

    const fetchMock = vi.fn()
      .mockResolvedValueOnce(
        new Response('{}', { status: 401 }),
      )
      .mockResolvedValueOnce(
        new Response('{}', { status: 401 }),
      )

    vi.stubGlobal('fetch', fetchMock)

    const response = await authFetch(createRequest())

    expect(response.status).toBe(401)
    expect(tokenStorage.getAccess()).toBeNull()
    expect(tokenStorage.getRefresh()).toBeNull()
  })
})
