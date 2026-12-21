import { BalancesSheet } from '@/features/home/BalancesSheet'
import { CalendarSheet } from '@/features/calendar/CalendarSheet'
import { CardEditorSheet } from '@/features/cards/CardEditorSheet'
import { ProfilesSheet } from '@/features/profiles/ProfilesSheet'
import { SavingsSheet } from '@/features/savings/SavingsSheet'
import { SettingsSheet } from '@/features/settings/SettingsSheet'
import { TransactionSheet } from '@/features/transactions/TransactionSheet'
import { useWorkspace } from '@/state/WorkspaceProvider'

export function SheetRouter() {
  const { sheet } = useWorkspace()
  if (!sheet) return null
  switch (sheet.name) {
    case 'balances':
      return <BalancesSheet />
    case 'profiles':
      return <ProfilesSheet />
    case 'theme':
      return <SettingsSheet />
    case 'card':
      return <CardEditorSheet card={sheet.card} />
    case 'calendar':
      return <CalendarSheet />
    case 'savings':
      return <SavingsSheet />
    case 'transaction':
      return <TransactionSheet route={sheet} />
  }
}
