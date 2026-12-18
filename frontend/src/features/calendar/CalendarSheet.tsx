import { useState } from 'react'
import { Button } from '@/components/Button'
import { Sheet } from '@/components/Sheet'
import { monthOf } from '@/domain/dates'
import { useWorkspace } from '@/state/WorkspaceProvider'
import { Calendar } from './Calendar'

export function CalendarSheet() {
  const { month, today, changeMonth, navigate } = useWorkspace()
  const [cursor, setCursor] = useState(month)
  const current = monthOf(today)

  function selectDay(date: string) {
    changeMonth(monthOf(date))
    navigate('list', { date })
  }

  return (
    <Sheet title="Calendário">
      <Calendar month={cursor} onMonthChange={setCursor} onDay={selectDay} />
      <Button title="Ver o mês inteiro" onPress={() => changeMonth(cursor)} />
      {cursor !== current && (
        <Button kind="link" title="Voltar ao mês atual" onPress={() => changeMonth(current)} />
      )}
    </Sheet>
  )
}
