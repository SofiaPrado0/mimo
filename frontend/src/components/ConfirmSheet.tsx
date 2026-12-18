import { Button } from './Button'
import { Sheet } from './Sheet'
import { Typography } from './Typography'

interface Props {
  title: string
  message: string
  action: string
  onCancel: () => void
  onConfirm: () => void
}

export function ConfirmSheet({ title, message, action, onCancel, onConfirm }: Props) {
  return (
    <Sheet title={title} onBack={onCancel}>
      <Typography>{message}</Typography>
      <Button title={action} onPress={onConfirm} />
      <Button title="Cancelar" kind="secondary" onPress={onCancel} />
    </Sheet>
  )
}
