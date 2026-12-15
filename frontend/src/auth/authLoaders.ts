import { redirect } from 'react-router'
import type { LoaderFunctionArgs } from 'react-router'
import { api } from '../api/client'
import { tokenStorage } from './tokenStorage'

export async function requireAuth({
  request,
}: LoaderFunctionArgs) {
  const url = new URL(request.url)

  const loginUrl = `/login?next=${encodeURIComponent(
    url.pathname + url.search,
  )}`

  if (
    !tokenStorage.getAccess() &&
    !tokenStorage.getRefresh()
  ) {
    throw redirect(loginUrl)
  }

  const { data, response } = await api.GET('/api/auth/me/')

  if (response.status === 401) {
    throw redirect(loginUrl)
  }

  if (!data) {
    throw new Response(
      'Не удалось проверить авторизацию',
      { status: response.status },
    )
  }

  return data
}

export async function requireManager(
  args: LoaderFunctionArgs,
) {
  const user = await requireAuth(args)

  if (!user.is_manager) {
    throw redirect('/forbidden')
  }

  return user
}
