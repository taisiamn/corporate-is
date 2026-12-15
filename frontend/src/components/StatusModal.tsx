import { useEffect, useRef, useState } from 'react'
import type { ManagerOrder } from '../api/client'
import {
  statusLabels,
  type OrderStatus,
} from '../orders/managerApi'

interface Props {
  order: ManagerOrder
  pending: boolean
  error: string
  onClose: () => void
  onSubmit: (status: OrderStatus, comment: string) => void
}

export default function StatusModal({
  order,
  pending,
  error,
  onClose,
  onSubmit,
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null)

  const [status, setStatus] = useState<OrderStatus | ''>(
    (order.allowed_statuses[0] as OrderStatus) || '',
  )

  const [comment, setComment] = useState('')

  useEffect(() => {
    const element = dialog.current
    element?.showModal()

    return () => {
      element?.close()
    }
  }, [])

  return (
    <dialog
      ref={dialog}
      className="status-modal"
      aria-labelledby="status-modal-title"
      onCancel={(event) => {
        event.preventDefault()
        if (!pending) onClose()
      }}
    >
      <h2 id="status-modal-title">
        Изменение статуса заказа №{order.id}
      </h2>

      <p>Текущий статус: {order.status_display}</p>

      <form
        onSubmit={(event) => {
          event.preventDefault()

          if (status && (status !== 'cancelled' || comment.trim())) {
            onSubmit(status, comment.trim())
          }
        }}
      >
        <label>
          Новый статус
          <select
            value={status}
            onChange={(event) =>
              setStatus(event.target.value as OrderStatus)
            }
            required
            disabled={pending}
          >
            {order.allowed_statuses.map((value) => (
              <option key={value} value={value}>
                {statusLabels[value as OrderStatus] || value}
              </option>
            ))}
          </select>
        </label>

        <label>
          Комментарий
          {status === 'cancelled' && ' (обязательно)'}
          <textarea
            value={comment}
            onChange={(event) =>
              setComment(event.target.value)
            }
            required={status === 'cancelled'}
            maxLength={300}
            rows={4}
            placeholder="Причина изменения статуса"
            disabled={pending}
          />
        </label>

        {error && (
          <p role="alert" className="manager-error">
            {error}
          </p>
        )}

        <div className="modal-actions">
          <button
            type="button"
            onClick={onClose}
            disabled={pending}
            className="manager-secondary"
          >
            Отмена
          </button>

          <button
            type="submit"
            disabled={pending || !status || (status === 'cancelled' && !comment.trim())}
            className="manager-primary"
          >
            {pending ? 'Сохранение...' : 'Сохранить'}
          </button>
        </div>
      </form>
    </dialog>
  )
}
