import { useState } from 'react'
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native'
import { Backdrop } from '@/components/Banner'
import { Button, CircleButton } from '@/components/Button'
import { Field, ErrorMessage } from '@/components/Fields'
import { Frame } from '@/components/Frame'
import { Typography } from '@/components/Typography'
import { mockLedger } from '@/data/mockLedger'
import { localDate } from '@/domain/dates'
import { createId, emptyLedger, type Profile, type ThemeId } from '@/domain/models'
import { isNameTaken } from '@/domain/text'
import { useFamily } from '@/state/FamilyProvider'
import { ThemeProvider } from '@/theme/ThemeProvider'
import { themeList, themes } from '@/theme/themes'
import { ThemeTile } from './ThemeTile'

interface Props {
  current?: Profile
  onFinish: () => void
}

export function WelcomeScreen({ current, onFinish }: Props) {
  const { family, synchronizeRemote } = useFamily()
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [themeId, setThemeId] = useState<ThemeId>(current?.themeId ?? 'kitty')
  const { height } = useWindowDimensions()
  const compact = height < 770
  const { colors, art } = themes[themeId]

  async function create(demo = false) {
    if (saving) return
    const clean = demo ? 'Exemplo' : name.trim().replace(/\s+/g, ' ')
    if (!clean) return setError('Digite seu nome ou apelido.')
    if (isNameTaken(family.profiles, clean))
      return setError('Esse nome já está em uso. Tente outro apelido.')
    setSaving(true)
    setError('')
    const id = createId()
    try {
      const ledger = demo ? mockLedger(localDate()) : emptyLedger()
      const profile = { ...ledger, name: clean, themeId, id }
      const synchronized = await synchronizeRemote({
        ...family,
        activeId: id,
        profiles: [...family.profiles, profile],
      })
      if (synchronized) onFinish()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível salvar o perfil.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <ThemeProvider id={themeId}>
      <Frame>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.scroll}
            showsVerticalScrollIndicator={Platform.OS !== 'web'}
          >
            <View
              style={[
                styles.cover,
                {
                  height: compact ? 100 : Math.min(height * 0.172, 164),
                  backgroundColor: colors.cover,
                  borderColor: colors.outline,
                },
              ]}
            >
              <Backdrop />
              <Image
                source={art.brand}
                style={[styles.brand, { width: compact ? 122 : 152 }]}
                resizeMode="contain"
                accessibilityLabel="Mimo"
              />
              {current && (
                <View style={styles.close}>
                  <CircleButton label="Voltar ao meu perfil" icon="close" onPress={onFinish} />
                </View>
              )}
            </View>
            <View style={[styles.form, { gap: compact ? 10 : 16 }]}>
              <View style={styles.prompt}>
                <Typography center variant="title" style={{ fontSize: compact ? 25 : 28 }}>
                  {current ? 'Novo perfil' : 'Como você se chama?'}
                </Typography>
                <Typography center variant="caption" style={styles.lead}>
                  Cada pessoa da família tem sua própria agenda.
                </Typography>
              </View>
              <Field
                icon="user"
                value={name}
                placeholder="Seu nome ou apelido"
                maxLength={28}
                autoCapitalize="words"
                onChangeText={(value) => {
                  setName(value)
                  setError('')
                }}
                onSubmitEditing={() => void create()}
              />
              <View style={styles.options}>
                <Typography variant="heading">Escolha seu tema</Typography>
                <View style={styles.grid}>
                  {themeList.map((theme) => (
                    <ThemeTile
                      theme={theme}
                      key={theme.id}
                      onPress={() => setThemeId(theme.id)}
                      height={Math.round(Math.min(height * (compact ? 0.092 : 0.105), 100))}
                    />
                  ))}
                </View>
              </View>
              <ErrorMessage message={error} />
              <View style={styles.actions}>
                <Button
                  title={current ? 'Criar perfil' : 'Criar meu perfil'}
                  after="next"
                  disabled={saving}
                  onPress={() => void create()}
                />
                {!current && (
                  <Button
                    kind="link"
                    title="Explorar com exemplos"
                    disabled={saving}
                    onPress={() => void create(true)}
                  />
                )}
              </View>
              <Typography center variant="small" style={styles.note}>
                Perfil e tema são salvos na API ao criar. Ao conectar, cartões, lançamentos e metas
                também são sincronizados.
              </Typography>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </Frame>
    </ThemeProvider>
  )
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { flexGrow: 1 },
  cover: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 2,
    borderBottomLeftRadius: 42,
    borderBottomRightRadius: 42,
  },
  close: { position: 'absolute', top: 12, right: 12 },
  brand: { height: 57 },
  form: { flexGrow: 1, paddingVertical: 19, paddingHorizontal: 20, justifyContent: 'center' },
  prompt: { gap: 6 },
  lead: { fontSize: 14 },
  options: { gap: 6 },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -4,
    justifyContent: 'space-between',
    rowGap: 4,
  },
  actions: { gap: 5 },
  note: { maxWidth: 314, alignSelf: 'center', lineHeight: 17 },
})
