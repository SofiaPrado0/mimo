import type { PropsWithChildren } from 'react'
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTheme } from '@/theme/ThemeProvider'
import { useWorkspace } from '@/state/WorkspaceProvider'
import { useUsers } from '@/state/UsersProvider'
import { ErrorMessage } from './Fields'
import { CircleButton } from './Button'
import { Typography } from './Typography'
import { useFrameLayout } from './useFrameLayout'

interface SheetProps {
  title: string
  onBack?: () => void
}

export function Sheet({ title, onBack, children }: PropsWithChildren<SheetProps>) {
  const { colors, dark } = useTheme()
  const { warning, saving } = useUsers()
  const { close } = useWorkspace()
  const { bottom, top } = useSafeAreaInsets()
  const { wide, sheet } = useFrameLayout()
  const dismiss = () => {
    if (!saving) (onBack ?? close)()
  }
  return (
    <Modal transparent visible animationType="fade" statusBarTranslucent onRequestClose={dismiss}>
      <KeyboardAvoidingView
        style={[styles.shade, { backgroundColor: dark ? '#0009' : '#38132655' }]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable
          accessibilityLabel="Fechar janela"
          style={StyleSheet.absoluteFill}
          onPress={() => !saving && close()}
        />
        <View
          style={[
            styles.position,
            { paddingTop: top + 12 + sheet.top, paddingBottom: sheet.bottom },
          ]}
          pointerEvents="box-none"
        >
          <View
            style={[
              styles.surface,
              {
                maxWidth: sheet.maxWidth,
                backgroundColor: colors.paper,
                borderColor: colors.outline,
              },
              wide && styles.wide,
            ]}
          >
            <View style={styles.head}>
              {onBack && <CircleButton label="Voltar" icon="prev" size={33} onPress={dismiss} />}
              <Typography variant="title" style={styles.title} fit accessibilityRole="header">
                {title}
              </Typography>
              <CircleButton
                label="Fechar"
                icon="close"
                size={34}
                onPress={() => !saving && close()}
              />
            </View>
            {!!warning && (
              <View style={{ paddingHorizontal: 18, paddingBottom: 8 }}>
                <ErrorMessage message={warning} />
              </View>
            )}
            <ScrollView
              key={title}
              keyboardShouldPersistTaps="handled"
              automaticallyAdjustKeyboardInsets={false}
              style={styles.scroller}
              contentContainerStyle={[styles.body, { paddingBottom: Math.max(22, bottom + 14) }]}
            >
              {children}
            </ScrollView>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  )
}

const styles = StyleSheet.create({
  shade: { flex: 1, justifyContent: 'flex-end' },
  position: { alignItems: 'center', justifyContent: 'flex-end', flex: 1 },
  surface: {
    overflow: 'hidden',
    width: '100%',
    maxHeight: '100%',
    borderTopWidth: 1.75,
    borderTopLeftRadius: 27,
    borderTopRightRadius: 27,
  },
  wide: { borderWidth: 1.8, borderRadius: 28 },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingTop: 17,
    paddingBottom: 14,
    paddingHorizontal: 18,
  },
  title: { flex: 1 },
  scroller: { flexGrow: 0 },
  body: { paddingTop: 2, paddingHorizontal: 18, gap: 15 },
})
