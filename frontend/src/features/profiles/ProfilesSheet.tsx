import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { Button, Tap } from '@/components/Button'
import { Field, ErrorMessage } from '@/components/Fields'
import { Icon } from '@/components/Icon'
import { Sheet } from '@/components/Sheet'
import { Typography } from '@/components/Typography'
import { isNameTaken } from '@/domain/text'
import { useFamily } from '@/state/FamilyProvider'
import { useWorkspace } from '@/state/WorkspaceProvider'
import { useTheme } from '@/theme/ThemeProvider'
import { themes } from '@/theme/themes'
import { Avatar } from './Avatar'

export function ProfilesSheet() {
  const { profile, createProfile, close } = useWorkspace()
  const { family, dispatch } = useFamily()
  const { colors } = useTheme()
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(profile.name)
  const [error, setError] = useState('')

  async function rename() {
    const clean = name.trim().replace(/\s+/g, ' ')
    if (!clean) return setError('Informe um nome ou apelido.')
    if (isNameTaken(family.profiles, clean, profile.id))
      return setError('Esse nome já está em uso.')
    if (await dispatch({ type: 'renameProfile', name: clean })) close()
  }

  if (editing)
    return (
      <Sheet title="Alterar meu nome" onBack={() => setEditing(false)}>
        <Field
          label="Nome ou apelido"
          value={name}
          maxLength={28}
          onChangeText={setName}
          onSubmitEditing={rename}
        />
        <ErrorMessage message={error} />
        <Button title="Salvar nome" onPress={rename} />
      </Sheet>
    )

  return (
    <Sheet title="Perfis da família">
      <Typography>Você está usando o perfil de {profile.name}.</Typography>
      <View style={styles.list}>
        {family.profiles.map((person) => {
          const active = person.id === profile.id
          return (
            <Tap
              key={person.id}
              onPress={() => {
                close()
                void dispatch({ type: 'selectProfile', id: person.id })
              }}
              accessibilityLabel={person.name}
              accessibilityState={{ selected: active }}
              style={[
                styles.item,
                {
                  backgroundColor: active ? colors.soft : colors.surface,
                  borderColor: active ? colors.strong : colors.line,
                },
              ]}
            >
              <Avatar profile={person} size={42} />
              <View style={styles.text}>
                <Typography variant="bold" numberOfLines={1}>
                  {person.name}
                </Typography>
                <Typography variant="caption">{themes[person.themeId].title}</Typography>
              </View>
              <Icon name={active ? 'check' : 'next'} />
            </Tap>
          )
        })}
      </View>
      <Button title="Criar outro perfil" icon="plus" onPress={createProfile} />
      <Button title="Alterar meu nome" icon="edit" kind="link" onPress={() => setEditing(true)} />
      <Typography variant="caption">
        Cada perfil tem seus próprios cartões, lançamentos, tema e metas. Todos podem trocar de
        perfil sem senha neste aparelho.
      </Typography>
    </Sheet>
  )
}

const styles = StyleSheet.create({
  list: { gap: 9 },
  item: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 17,
    borderWidth: 1.5,
  },
  text: { flex: 1 },
})
