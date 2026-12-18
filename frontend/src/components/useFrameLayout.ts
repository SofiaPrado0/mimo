import { Platform, useWindowDimensions } from 'react-native'

const margin = 20
const phone = { maxWidth: 453, maxHeight: 940, marginVertical: margin }
const aspectRatio = phone.maxWidth / 750

export function useFrameLayout() {
  const { width, height } = useWindowDimensions()
  if (Platform.OS !== 'web') {
    const wide = width > 540
    return {
      wide,
      frame: phone,
      sheet: { maxWidth: wide ? 456 : 540, top: 0, bottom: wide ? 22 : 0 },
    }
  }

  const wide = width > phone.maxWidth
  const inset = wide ? Math.max(margin, (height - phone.maxHeight) / 2) : 0
  // Em janelas baixas, preserve espaço para os controles e deixe o conteúdo rolar.
  const preferredWidth = Math.max(380, Math.round((height - 2 * inset) * aspectRatio))
  const maxWidth = wide
    ? Math.min(phone.maxWidth, width - 2 * margin, preferredWidth)
    : phone.maxWidth

  return {
    wide,
    frame: { ...phone, maxWidth },
    sheet: { maxWidth, top: inset, bottom: inset },
  }
}
