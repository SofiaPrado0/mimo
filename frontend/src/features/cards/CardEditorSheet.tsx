import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { Button } from '@/components/Button'
import { ConfirmSheet } from '@/components/ConfirmSheet'
import { Field, ErrorMessage } from '@/components/Fields'
import { Sheet } from '@/components/Sheet'
import { Select } from '@/components/Select'
import { Typography } from '@/components/Typography'
import { styleIds, type CardStyleId } from '@/domain/cardStyles'
import { createId, type Card, type CardType } from '@/domain/models'
import { isNameTaken } from '@/domain/text'
import { useFamily } from '@/state/FamilyProvider'
import { useWorkspace } from '@/state/WorkspaceProvider'
import { cardStyles } from '@/theme/cardStyles'
import { BankCard } from './BankCard'

function Gallery({
  onSelect,
  onBack,
}: {
  onSelect: (id: CardStyleId) => void
  onBack?: () => void
}) {
  return (
    <Sheet title="Escolher cartão" onBack={onBack}>
      <Typography variant="caption">
        Escolha um visual para lembrar qual cartão usou. Nenhum dado bancário é necessário.
      </Typography>
      <View style={styles.gallery}>
        {styleIds.map((id) => (
          <View key={id} style={styles.option}>
            <BankCard styleId={id} onPress={() => onSelect(id)} />
          </View>
        ))}
      </View>
    </Sheet>
  )
}

export function CardEditorSheet({ card }: { card?: Card }) {
  const { profile, showCard, close } = useWorkspace()
  const { dispatch } = useFamily()
  const [styleId, setStyleId] = useState(card?.styleId)
  const [name, setName] = useState(card?.name ?? '')
  const [type, setType] = useState<CardType>(card?.type ?? 'debit')
  const [closingDay, setClosingDay] = useState(card?.closingDay?.toString() ?? '')
  const [dueDay, setDueDay] = useState(card?.dueDay?.toString() ?? '')
  const [gallery, setGallery] = useState(!card)
  const [removing, setRemoving] = useState(false)
  const [error, setError] = useState('')

  function select(id: CardStyleId) {
    if (!name || (!card && styleId && name === cardStyles[styleId].name)) {
      const base = cardStyles[id].name
      let suggested = base
      let n = 2
      while (isNameTaken(profile.cards, suggested)) suggested = base + ' ' + n++
      setName(suggested)
    }
    setStyleId(id)
    setGallery(false)
  }

  async function save() {
    const trimmed = name.trim()
    if (!trimmed || trimmed.replace(/\D/g, '').length >= 7)
      return setError('Use um apelido curto, sem dados bancários.')
    if (isNameTaken(profile.cards, trimmed, card?.id))
      return setError('Escolha outro apelido para diferenciar os cartões.')
    const closing = Number(closingDay)
    const due = Number(dueDay)
    if (
      type === 'credit' &&
      (!Number.isInteger(closing) ||
        closing < 1 ||
        closing > 28 ||
        !Number.isInteger(due) ||
        due < 1 ||
        due > 28)
    )
      return setError('Informe fechamento e vencimento entre os dias 1 e 28.')
    if (!styleId) return
    const id = card?.id ?? createId()
    if (
      await dispatch({
        type: 'saveCard',
        card: {
          id,
          name: trimmed,
          styleId,
          type,
          closingDay: type === 'credit' ? closing : undefined,
          dueDay: type === 'credit' ? due : undefined,
        },
      })
    )
      showCard(id)
  }

  if (!styleId || gallery)
    return <Gallery onSelect={select} onBack={styleId ? () => setGallery(false) : undefined} />
  if (card && removing)
    return (
      <ConfirmSheet
        title="Remover cartão?"
        message="As compras continuarão no extrato com a indicação “Sem cartão”."
        action="Remover cartão"
        onCancel={() => setRemoving(false)}
        onConfirm={async () => {
          if (await dispatch({ type: 'removeCard', id: card.id })) close()
        }}
      />
    )

  return (
    <Sheet
      title={card ? 'Editar cartão' : 'Meu cartão'}
      onBack={!card ? () => setGallery(true) : undefined}
    >
      <BankCard styleId={styleId} name={name} large />
      <Button kind="link" title="Trocar visual" icon="paint" onPress={() => setGallery(true)} />
      <Field
        label="Apelido do cartão"
        value={name}
        maxLength={22}
        onChangeText={setName}
        placeholder="Ex. Compras"
        onSubmitEditing={save}
      />
      <Select<CardType>
        label="Tipo do cartão"
        selected={type}
        options={[
          { value: 'debit', label: 'Débito' },
          { value: 'credit', label: 'Crédito' },
        ]}
        onChange={setType}
      />
      {type === 'credit' && (
        <View style={styles.days}>
          <Field
            label="Fecha no dia"
            value={closingDay}
            onChangeText={setClosingDay}
            keyboardType="number-pad"
            maxLength={2}
            placeholder="Ex. 20"
          />
          <Field
            label="Vence no dia"
            value={dueDay}
            onChangeText={setDueDay}
            keyboardType="number-pad"
            maxLength={2}
            placeholder="Ex. 5"
          />
        </View>
      )}
      <Typography variant="caption">
        Use apenas um apelido. Não informe o número do cartão. Cartões de crédito precisam de dia
        de fechamento e vencimento.
      </Typography>
      <ErrorMessage message={error} />
      <Button title={card ? 'Salvar alterações' : 'Usar este cartão'} onPress={save} />
      {card && <Button kind="danger" title="Remover cartão" onPress={() => setRemoving(true)} />}
    </Sheet>
  )
}

const styles = StyleSheet.create({
  gallery: { flexWrap: 'wrap', flexDirection: 'row', justifyContent: 'space-between', rowGap: 12 },
  option: { width: '48.5%' },
  days: { flexDirection: 'row', gap: 12 },
})
