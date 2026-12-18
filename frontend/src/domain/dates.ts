export const months = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
]

export const pad = (n: number) => String(n).padStart(2, '0')

export function monthOf(day: string) {
  return day.slice(0, 7)
}

export function monthName(month: string) {
  return months[Number(month.slice(5, 7)) - 1]
}

export function monthLabel(month: string) {
  return `${monthName(month)} de ${month.slice(0, 4)}`
}

export function localDate(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function shiftMonth(month: string, steps: number) {
  const [year, number] = month.split('-').map(Number)
  return monthOf(localDate(new Date(year, number - 1 + steps, 1)))
}

export function daysInMonth(month: string) {
  const [year, number] = month.split('-').map(Number)
  return new Date(year, number, 0).getDate()
}

export function calendarCells(month: string) {
  const [year, number] = month.split('-').map(Number)
  const offset = new Date(year, number - 1, 1).getDay()
  return Array.from({ length: offset + daysInMonth(month) }, (_, index) =>
    index < offset ? null : `${month}-${pad(index - offset + 1)}`,
  )
}

export function defaultDay(month: string, today: string) {
  const day = Math.min(Number(today.slice(-2)), daysInMonth(month))
  return `${month}-${pad(day)}`
}

export function shortDay(date: string, today: string) {
  if (date === today) return 'Hoje'
  const [year, month, day] = today.split('-').map(Number)
  if (date === localDate(new Date(year, month - 1, day - 1))) return 'Ontem'
  return `${date.slice(8)} ${monthName(date).slice(0, 3).toLowerCase()}`
}

export function displayDate(date: string) {
  return date.split('-').reverse().join('/')
}
