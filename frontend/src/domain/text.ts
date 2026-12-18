export function normalize(text: string) {
  return text
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
}

export function isNameTaken(
  items: { id: string; name: string }[],
  name: string,
  exceptId?: string,
) {
  return items.some((item) => item.id !== exceptId && normalize(item.name) === normalize(name))
}
