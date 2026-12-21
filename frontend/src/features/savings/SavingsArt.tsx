import { Image, StyleSheet, View } from 'react-native'
import { Backdrop } from '@/components/Banner'
import { useTheme } from '@/theme/ThemeProvider'

export function SavingsArt({ size, editor = false }: { size: number; editor?: boolean }) {
  const { id, dark, portrait, savingsIcon } = useTheme()
  const partial = !portrait && (editor || id === 'kitty')
  return (
    <>
      {partial ? (
        <View style={[styles.decoration, { width: editor ? '48%' : '58%' }]}>
          <Backdrop opacity={editor ? 0.15 : 0.12} />
        </View>
      ) : (
        <Backdrop opacity={dark ? 0.8 : portrait ? 0.09 : 0.25} />
      )}
      <Image source={savingsIcon} resizeMode="contain" style={{ width: size, height: size }} />
    </>
  )
}

const styles = StyleSheet.create({
  decoration: { position: 'absolute', top: 0, bottom: 0, right: 0 },
})
