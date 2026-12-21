import { useEffect, useState } from 'react'
import { View } from 'react-native'
import { Button } from '@/components/Button'
import { Typography } from '@/components/Typography'
import { loadLocal } from '@/data/userStorage'
import type { Profile } from '@/domain/models'
import { isNameTaken } from '@/domain/text'
import { useUsers } from '@/state/UsersProvider'

export function ImportLocal({ onFinish }: { onFinish: () => void }) {
  const { users, saving, dispatch } = useUsers()
  const [available, setAvailable] = useState<Profile[]>([])
  const [selected, setSelected] = useState<Profile>()
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    loadLocal()
      .then(({ profiles }) => setAvailable(profiles))
      .catch(() => setFailed(true))
  }, [])

  const options = available.filter((p) => !users.profiles.some((u) => u.id === p.id))
  if (failed)
    return (
      <Typography variant="caption">Não foi possível consultar os dados deste aparelho.</Typography>
    )
  if (!options.length) return null
  if (!selected)
    return (
      <View>
        {options.map((p) => (
          <Button
            key={p.id}
            title={'Importar do aparelho • ' + p.name}
            onPress={() => setSelected(p)}
            kind="link"
          />
        ))}
      </View>
    )

  const conflict = isNameTaken(users.profiles, selected.name)
  return (
    <View style={{ gap: 8 }}>
      <Typography variant="caption">
        {conflict
          ? 'Esse apelido já existe no banco. Altere um dos nomes antes de importar.'
          : 'Copiar os cartões, saldos iniciais, metas e ' +
            selected.transactions.length +
            ' lançamento(s) de ' +
            selected.name +
            ' para o banco? Os dados locais serão mantidos.'}
      </Typography>
      {!conflict && (
        <Button
          disabled={saving}
          title="Confirmar importação"
          kind="secondary"
          onPress={async () => {
            if (await dispatch({ type: 'addProfile', profile: selected })) onFinish()
          }}
        />
      )}
      <Button title="Cancelar" kind="link" onPress={() => setSelected(undefined)} />
    </View>
  )
}
