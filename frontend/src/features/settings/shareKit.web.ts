import { Asset } from 'expo-asset'

export async function shareKit() {
  const asset = Asset.fromModule(require('../../../assets/design/kit-mimo.svg'))
  const response = await fetch(asset.uri)
  if (!response.ok) throw new Error('Kit indisponível.')
  const url = URL.createObjectURL(await response.blob())
  const link = document.createElement('a')
  link.href = url
  link.download = 'kit-mimo.svg'
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}
