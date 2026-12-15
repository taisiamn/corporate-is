import { tokenStorage } from './tokenStorage'

let refreshPromise: Promise<string | null> | null = null

async function refreshAccess(): Promise<string | null> {
  const refresh = tokenStorage.getRefresh()

  if (!refresh) {
    return null
  }

  try {
    const response = await globalThis.fetch(
      '/api/auth/token/refresh/',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ refresh }),
        credentials: 'same-origin',
      },
    )

    if (tokenStorage.getRefresh() !== refresh) {
      return null
    }

    if (!response.ok) {
      if (response.status === 401 || response.status === 400) {
        tokenStorage.clear()
        window.dispatchEvent(new Event('auth:expired'))
      }

      return null
    }

    const data = await response.json()

    if (typeof data.access !== 'string') {
      return null
    }

    tokenStorage.setTokens(
      data.access,
      data.refresh ?? refresh,
    )

    return data.access
  } catch {
    return null
  }
}

export function refreshAccessToken(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = refreshAccess().finally(() => {
      refreshPromise = null
    })
  }

  return refreshPromise
}

export async function authFetch(
  request: Request,
): Promise<Response> {
  const pathname = new URL(request.url).pathname

  const publicAuthEndpoint = [
    '/api/auth/token/',
    '/api/auth/token/refresh/',
    '/api/auth/register/',
  ].includes(pathname)

  if (publicAuthEndpoint) {
    return globalThis.fetch(
      new Request(request, { credentials: 'same-origin' }),
    )
  }

  const original = request.clone()
  const headers = new Headers(request.headers)
  const access = tokenStorage.getAccess()

  if (access) {
    headers.set('Authorization', `Bearer ${access}`)
  }

  const response = await globalThis.fetch(
    new Request(request, {
      headers,
      credentials: 'same-origin',
    }),
  )

  if (
    response.status !== 401 ||
    !tokenStorage.getRefresh()
  ) {
    return response
  }

  const currentAccess = tokenStorage.getAccess()

  const newAccess =
    currentAccess && currentAccess !== access
      ? currentAccess
      : await refreshAccessToken()

  if (!newAccess) {
    return response
  }

  const retryHeaders = new Headers(original.headers)

  retryHeaders.set(
    'Authorization',
    `Bearer ${newAccess}`,
  )

  return globalThis.fetch(
    new Request(original, {
      headers: retryHeaders,
      credentials: 'same-origin',
    }),
  )
}
