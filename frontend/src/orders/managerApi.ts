import { api } from '../api/client'
import type { components } from '../api/schema'

export type OrderStatus = components['schemas']['OrderStatusEnum']

export const statusLabels: Record<OrderStatus, string> = {
  new: 'Новый',
  confirmed: 'Подтверждён',
  shipped: 'Отправлен',
  delivered: 'Доставлен',
  cancelled: 'Отменён',
}

export async function getManagerOrders(
  page = 1,
  status?: OrderStatus,
) {
  const { data, error } = await api.GET(
    '/api/manager/orders/',
    {
      params: {
        query: { page, status },
      },
    },
  )

  if (error || !data) {
    throw new Error('Не удалось загрузить заказы')
  }

  return data
}

export async function getManagerOrder(id: number) {
  const { data, error } = await api.GET(
    '/api/manager/orders/{id}/',
    {
      params: {
        path: { id },
      },
    },
  )

  if (error || !data) {
    throw new Error('Не удалось загрузить заказ')
  }

  return data
}

export async function changeOrderStatus(
  id: number,
  status: OrderStatus,
  comment: string,
) {
  const { data, error } = await api.POST(
    '/api/manager/orders/{id}/status/',
    {
      params: {
        path: { id },
      },
      body: { status, comment },
    },
  )

  if (error || !data) {
    throw new Error('Не удалось изменить статус заказа')
  }

  return data
}
