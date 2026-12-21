import { useState } from 'react'
import { Image, StyleSheet, View } from 'react-native'
import { Button, Tap } from '@/components/Button'
import { ConfirmSheet } from '@/components/ConfirmSheet'
import { ErrorMessage } from '@/components/Fields'
import { Icon } from '@/components/Icon'
import { Sheet } from '@/components/Sheet'
import { Typography } from '@/components/Typography'
import { connected } from '@/data/userApi'
import { mockLedger } from '@/data/mockLedger'
import { monthOf } from '@/domain/dates'
import { emptyLedger } from '@/domain/models'
import { useUsers } from '@/state/UsersProvider'
import { useWorkspace } from '@/state/WorkspaceProvider'
import { useTheme } from '@/theme/ThemeProvider'
import { themeList } from '@/theme/themes'
import { shareKit } from './shareKit'

export function SettingsSheet() {
  const { close, changeMonth, navigate, today, profile } = useWorkspace()
  const { colors, id } = useTheme()
  const { dispatch } = useUsers()
  const [reset, setReset] = useState<'clear' | 'demo'>()
  const [error, setError] = useState('')

  async function replaceData() {
    if (
      !(await dispatch({
        type: 'replaceLedger',
        ledger: reset === 'clear' ? emptyLedger() : mockLedger(today),
      }))
    )
      return
    changeMonth(monthOf(today))
    navigate('home')
  }

  if (reset) {
    const clear = reset === 'clear'
    return (
      <ConfirmSheet
        title={clear ? 'Começar do zero?' : 'Restaurar exemplo?'}
        message={`Os saldos iniciais, cartões, lançamentos e metas de ${profile.name} serão ${clear ? 'apagados' : 'substituídos pelos exemplos'}. Esta ação não pode ser desfeita.`}
        onCancel={() => setReset(undefined)}
        onConfirm={replaceData}
        action={clear ? 'Apagar e recomeçar' : 'Restaurar exemplo'}
      />
    )
  }

  return (
    <Sheet title="Personalizar">
      <Typography>Escolha o tema da sua agenda financeira.</Typography>
      <View style={styles.list}>
        {themeList.map((theme) => {
          const selected = theme.id === id
          return (
            <Tap
              key={theme.id}
              accessibilityLabel={theme.title}
              accessibilityState={{ selected }}
              onPress={async () => {
                if (await dispatch({ type: 'changeTheme', themeId: theme.id })) close()
              }}
              style={[
                styles.item,
                {
                  borderColor: selected ? colors.strong : colors.line,
                  backgroundColor: selected ? colors.soft : colors.surface,
                },
              ]}
            >
              <View style={[styles.mascot, { backgroundColor: theme.colors.banner }]}>
                {theme.portrait && (
                  <Image source={theme.art.scene} resizeMode="cover" style={styles.background} />
                )}
                <Image
                  source={theme.art.mascot}
                  resizeMode="contain"
                  style={[styles.background, theme.portrait && { height: '155%' }]}
                />
              </View>
              <View style={styles.middle}>
                <Typography variant="bold" fit>
                  {theme.title}
                </Typography>
                <View style={styles.palette}>
                  {theme.art.palette.map((color) => (
                    <View key={color} style={[styles.dot, { backgroundColor: color }]} />
                  ))}
                </View>
              </View>
              {selected && <Icon name="check" />}
            </Tap>
          )
        })}
      </View>
      <Button
        title="Salvar elementos para o Figma (SVG)"
        icon="share"
        kind="secondary"
        onPress={() =>
          shareKit().catch(() => setError('O kit também está na pasta assets/design do projeto.'))
        }
      />
      <ErrorMessage message={error} />
      {connected ? (
        <Typography variant="caption">
          Os registros deste usuário são salvos no PostgreSQL.
        </Typography>
      ) : (
        <>
          <Typography variant="display">Modo local</Typography>
          <Typography variant="caption">
            As alterações ficam neste aparelho. Use dados fictícios para testar.
          </Typography>
          <View style={styles.links}>
            <Button title="Começar do zero" kind="link" onPress={() => setReset('clear')} />
            <Button title="Restaurar exemplo" kind="link" onPress={() => setReset('demo')} />
          </View>
        </>
      )}
    </Sheet>
  )
}

const styles = StyleSheet.create({
  list: { gap: 10 },
  item: { flexDirection: 'row', padding: 9, gap: 13, borderWidth: 1.5, borderRadius: 18 },
  mascot: { width: 78, height: 57, borderRadius: 12, overflow: 'hidden' },
  background: { width: '100%', height: '100%', position: 'absolute', top: 0 },
  middle: { gap: 6, flex: 1 },
  palette: { flexDirection: 'row', gap: 6 },
  dot: { width: 16, height: 16, borderRadius: 10, borderColor: '#321f27', borderWidth: 1 },
  links: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap' },
})
