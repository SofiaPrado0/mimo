import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { Button, Tap } from '@/components/Button'
import { ConfirmSheet } from '@/components/ConfirmSheet'
import { AmountField, Field, ErrorMessage } from '@/components/Fields'
import { Icon } from '@/components/Icon'
import { Sheet } from '@/components/Sheet'
import { Typography } from '@/components/Typography'
import { categories } from '@/domain/categories'
import { displayDate, monthOf } from '@/domain/dates'
import { Calendar } from '@/features/calendar/Calendar'
import type { TransactionRoute } from '@/navigation/routes'
import { useTheme } from '@/theme/ThemeProvider'
import { ExpenseCategory, IncomeCategories, TypeSwitch } from './EntryChoices'
import { AccountChoices, MethodChoices } from './AccountChoices'
import { TransferDetails } from './TransferDetails'
import { ExpenseImpact } from './ExpenseImpact'
import { useTransactionForm } from './useTransactionForm'

export function TransactionSheet({ route }: { route: TransactionRoute }) {
  const { colors } = useTheme()
  const form = useTransactionForm(route)
  const [deleting, setDeleting] = useState(false)
  const [dateCursor, setDateCursor] = useState<string>()
  const { entry } = route

  if (entry && deleting)
    return (
      <ConfirmSheet
        title="Excluir lançamento?"
        message={`“${entry.description}” será removido do extrato. Os saldos serão recalculados.`}
        action="Excluir lançamento"
        onCancel={() => setDeleting(false)}
        onConfirm={form.remove}
      />
    )

  if (dateCursor)
    return (
      <Sheet title="Data do lançamento" onBack={() => setDateCursor(undefined)}>
        <Calendar
          month={dateCursor}
          selected={form.date}
          onMonthChange={setDateCursor}
          onDay={(date) => {
            form.setDate(date)
            setDateCursor(undefined)
          }}
        />
        <Button
          title="Voltar ao lançamento"
          kind="secondary"
          onPress={() => setDateCursor(undefined)}
        />
      </Sheet>
    )

  return (
    <Sheet title={entry ? 'Editar lançamento' : 'Novo lançamento'}>
      {entry && (
        <Button title="Excluir lançamento" kind="danger" onPress={() => setDeleting(true)} />
      )}
      <TypeSwitch selected={form.type} onChange={form.switchType} />
      <AmountField value={form.value} onChangeText={form.setValue} />
      {form.transfer && <TransferDetails form={form} />}
      {form.incoming && <IncomeCategories selected={form.category} onChange={form.setCategory} />}
      <Field
        label={form.incoming || form.transfer ? 'Descrição (opcional)' : 'Descrição'}
        value={form.description}
        maxLength={60}
        onChangeText={form.setDescription}
        placeholder={
          form.transfer
            ? 'Transferência'
            : form.incoming
              ? categories[form.category].label
              : 'Ex. Cinema'
        }
      />
      {form.type === 'expense' && (
        <ExpenseCategory selected={form.category} onChange={form.setCategory} />
      )}
      <View style={styles.date}>
        <Typography variant="label">Data</Typography>
        <Tap
          accessibilityLabel={'Data, ' + displayDate(form.date)}
          onPress={() => setDateCursor(monthOf(form.date))}
          style={[styles.dateField, { borderColor: colors.line, backgroundColor: colors.surface }]}
        >
          <Typography variant="bold">{displayDate(form.date)}</Typography>
          <Icon name="cal" size={18} />
        </Tap>
      </View>
      {!form.transfer && (
        <>
          <AccountChoices
            label={form.incoming ? 'Onde entrou?' : 'De onde saiu?'}
            selected={form.account}
            onChange={form.changeAccount}
          />
          <MethodChoices
            incoming={form.incoming}
            selected={form.method}
            onChange={form.setMethod}
          />
        </>
      )}
      {form.type === 'expense' && <ExpenseImpact draft={form.draft} onToggle={form.toggleBill} />}
      <ErrorMessage message={form.error} />
      <Button
        disabled={form.saving || (form.transfer && !form.destination)}
        title={
          form.saving
            ? 'Salvando…'
            : entry
              ? 'Salvar alterações'
              : form.transfer
                ? 'Registrar transferência'
                : 'Salvar lançamento'
        }
        onPress={form.save}
      />
    </Sheet>
  )
}

const styles = StyleSheet.create({
  date: { gap: 6 },
  dateField: {
    minHeight: 48,
    borderWidth: 1.4,
    borderRadius: 14,
    paddingHorizontal: 13,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
})
