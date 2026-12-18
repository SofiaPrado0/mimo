import { Asset } from 'expo-asset'
import * as Sharing from 'expo-sharing'

export async function shareKit() {
  if (!(await Sharing.isAvailableAsync())) throw new Error('Compartilhamento indisponível.')
  const asset = await Asset.fromModule(
    require('../../../assets/design/kit-mimo.svg'),
  ).downloadAsync()
  if (!asset.localUri) throw new Error('Kit indisponível.')
  await Sharing.shareAsync(asset.localUri, {
    mimeType: 'image/svg+xml',
    UTI: 'public.svg-image',
    dialogTitle: 'Salvar elementos do Mimo',
  })
}
