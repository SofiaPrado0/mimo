import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { Button, Tap } from '@/components/Button'
import { ConfirmSheet } from '@/components/ConfirmSheet'
import { AmountField, Field, ErrorMessage } from '@/components/Fields'
import { Icon } from '@/components/Icon'
import { Sheet } from '@/components/Sheet'
import { Typography } from '@/components/Typography'
import { displayDate, monthOf } from '@/domain/dates'
import { Calendar } from '@/features/calendar/Calendar'
import type { TransactionRoute } from '@/navigation/routes'
import { useCategories } from '@/state/CategoriesProvider'
import { useTheme } from '@/theme/ThemeProvider'
import { ExpenseCategory, IncomeCategories, PaymentOptions, TypeSwitch } from './EntryChoices'
import { ExpenseImpact } from './ExpenseImpact'
import { useTransactionForm } from './useTransactionForm'

export function TransactionSheet({ route }: { route: TransactionRoute }) {
  const { colors } = useTheme()
  const { labelFor } = useCategories()
  const form = useTransactionForm(route)
  const [deleting, setDeleting] = useState(false)
  const [dateCursor, setDateCursor] = useState<string>()
  const { entry } = route

  if (entry && deleting)
    return (
      <ConfirmSheet
        title={entry.installmentGroupId ? 'Excluir compra parcelada?' : 'Excluir lançamento?'}
        message={
          entry.installmentGroupId
            ? `“${entry.description}” e todas as ${entry.installmentCount} parcelas serão removidas.`
            : `“${entry.description}” será removido do extrato e dos totais do mês.`
        }
        action={entry.installmentGroupId ? 'Excluir compra' : 'Excluir lançamento'}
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
    <Sheet
      title={
        entry?.installmentGroupId
          ? 'Editar compra parcelada'
          : entry
            ? 'Editar lançamento'
            : 'Novo lançamento'
      }
    >
      {!entry?.installmentGroupId && (
        <TypeSwitch selected={form.incoming ? 'income' : 'expense'} onChange={form.switchType} />
      )}
      <AmountField value={form.value} onChangeText={form.setValue} />
      {form.incoming && <IncomeCategories selected={form.category} onChange={form.setCategory} />}
      <Field
        label={form.incoming ? 'Descrição (opcional)' : 'Descrição'}
        value={form.description}
        maxLength={60}
        onChangeText={form.setDescription}
        placeholder={form.incoming ? labelFor(form.category) : 'Ex. Cinema'}
      />
      {!form.incoming && <ExpenseCategory selected={form.category} onChange={form.setCategory} />}
      <View style={styles.date}>
        <Typography variant="label">{form.inInstallmentPurchase ? 'Data da compra' : 'Data'}</Typography>
        <Tap
          accessibilityLabel={'Data, ' + displayDate(form.date)}
          onPress={() => setDateCursor(monthOf(form.date))}
          style={[styles.dateField, { borderColor: colors.line, backgroundColor: colors.surface }]}
        >
          <Typography variant="bold">{displayDate(form.date)}</Typography>
          <Icon name="cal" size={18} />
        </Tap>
      </View>
      <PaymentOptions selected={form.payment} onChange={form.setPayment} incoming={form.incoming} />
      {form.creditCard && (
        <View style={styles.installments}>
          <Field
            label="Quantidade de parcelas"
            value={form.installmentCount}
            onChangeText={form.setInstallmentCount}
            keyboardType="number-pad"
            maxLength={3}
            placeholder="1"
          />
          <Typography variant="caption">
            Use 1 para compra à vista ou de 2 a 120 para parcelar sem juros.
          </Typography>
        </View>
      )}
      {!form.incoming && !form.inInstallmentPurchase && (
        <ExpenseImpact draft={form.draft} onToggle={form.toggleBill} />
      )}
      <ErrorMessage message={form.error} />
      <Button
        title={
          form.inInstallmentPurchase
            ? entry
              ? 'Salvar compra parcelada'
              : 'Registrar compra parcelada'
            : entry
              ? 'Salvar alterações'
              : 'Salvar lançamento'
        }
        onPress={form.save}
      />
      {entry && (
        <Button title="Excluir lançamento" kind="danger" onPress={() => setDeleting(true)} />
      )}
    </Sheet>
  )
}

const styles = StyleSheet.create({
  installments: { gap: 5 },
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
