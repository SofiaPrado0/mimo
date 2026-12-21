import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { Button } from '@/components/Button'
import { ConfirmSheet } from '@/components/ConfirmSheet'
import { Field, ErrorMessage, AmountField } from '@/components/Fields'
import { Sheet } from '@/components/Sheet'
import { Typography } from '@/components/Typography'
import { styleIds, type CardStyleId } from '@/domain/cardStyles'
import { createId, type Card } from '@/domain/models'
import { editableAmount, parseCents } from '@/domain/money'
import { removalError } from '@/domain/ledger'
import { isNameTaken } from '@/domain/text'
import { useUsers } from '@/state/UsersProvider'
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
  const { dispatch } = useUsers()
  const [styleId, setStyleId] = useState(card?.styleId)
  const [name, setName] = useState(card?.name ?? '')
  const [opening, setOpening] = useState(
    card?.openingCents ? editableAmount(card.openingCents) : '',
  )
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
    if (!styleId) return
    const id = card?.id ?? createId()
    const openingCents = opening.trim() ? parseCents(opening) : 0
    if (openingCents === null) return setError('Confira o valor do saldo inicial.')
    if (!(await dispatch({ type: 'saveCard', card: { id, name: trimmed, styleId, openingCents } })))
      return
    showCard(id)
  }

  if (!styleId || gallery)
    return <Gallery onSelect={select} onBack={styleId ? () => setGallery(false) : undefined} />
  if (card && removing)
    return (
      <ConfirmSheet
        title="Remover cartão?"
        message="As entradas e saídas deste cartão passarão para “Sem cartão”. Seu saldo total será mantido."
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
      <Typography variant="caption">
        Use apenas um apelido. Não informe o número do cartão.
      </Typography>
      <AmountField
        compact
        label="Saldo inicial (opcional)"
        value={opening}
        onChangeText={setOpening}
      />
      <Typography variant="caption">Quanto já havia neste cartão antes dos lançamentos.</Typography>
      <ErrorMessage message={error} />
      <Button title={card ? 'Salvar alterações' : 'Usar este cartão'} onPress={save} />
      {card && (
        <Button
          kind="danger"
          title="Remover cartão"
          onPress={() => {
            const reason = removalError(profile, card.id)
            if (reason) setError(reason)
            else setRemoving(true)
          }}
        />
      )}
    </Sheet>
  )
}

const styles = StyleSheet.create({
  gallery: { flexWrap: 'wrap', flexDirection: 'row', justifyContent: 'space-between', rowGap: 12 },
  option: { width: '48.5%' },
})
