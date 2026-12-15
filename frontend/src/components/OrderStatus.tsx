interface Props {
  status?: string
  label: string
}

export default function OrderStatus({ status, label }: Props) {
  return (
    <span className={`order-status status-${status ?? 'new'}`}>
      {label}
    </span>
  )
}
