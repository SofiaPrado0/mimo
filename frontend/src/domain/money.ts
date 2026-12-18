export const maxAmountCents = 999_999_999

export function parseCents(text: string): number | null {
  let raw = text.trim().replace(/^R\$\s*/i, '')
  if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(raw)) raw = raw.replace(/\./g, '')
  if (!/^\d+([.,]\d{1,2})?$/.test(raw)) return null
  const [amount, fraction = ''] = raw.split(/[.,]/)
  const value = Number(amount) * 100 + Number(fraction.padEnd(2, '0'))
  return value <= maxAmountCents ? value : null
}

export function formatCents(cents: number) {
  const value = Math.abs(cents)
  const units = Math.floor(value / 100)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  const fraction = String(value % 100).padStart(2, '0')
  return `${cents < 0 ? '-' : ''}R$ ${units},${fraction}`
}

export function editableAmount(cents: number) {
  return (cents / 100).toFixed(2).replace('.', ',')
}

export const hideAmount = () => 'R$ ••••'
export type MoneyFormatter = (cents: number) => string
