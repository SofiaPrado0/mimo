export const categories = {
  food: { label: 'Alimentação', type: 'expense', color: '#ffac74', background: '#ffe1c3' },
  market: { label: 'Mercado', type: 'expense', color: '#f596ba', background: '#fddeeb' },
  ride: { label: 'Transporte', type: 'expense', color: '#8db9f6', background: '#dcecff' },
  fun: { label: 'Lazer', type: 'expense', color: '#b99ceb', background: '#eee4ff' },
  shopping: { label: 'Compras', type: 'expense', color: '#ff91a4', background: '#ffdeea' },
  home: { label: 'Moradia', type: 'expense', color: '#f1c968', background: '#ffeab5' },
  care: { label: 'Saúde', type: 'expense', color: '#ff8782', background: '#ffdedd' },
  study: { label: 'Estudos', type: 'expense', color: '#8fd0eb', background: '#dbeffd' },
  other: { label: 'Outros', type: 'expense', color: '#cbb39f', background: '#f0e6dd' },
  salary: { label: 'Salário', type: 'income', color: '#81cbae', background: '#d6f4df' },
  freelance: { label: 'Freelance', type: 'income', color: '#ac98ef', background: '#e6e3ff' },
  sales: { label: 'Vendas', type: 'income', color: '#fab463', background: '#ffe8c4' },
  refund: { label: 'Reembolso', type: 'income', color: '#80c4df', background: '#ddf2ff' },
  benefits: { label: 'Benefícios', type: 'income', color: '#ff7898', background: '#ffe0e6' },
  returns: { label: 'Rendimentos', type: 'income', color: '#5fcdbb', background: '#d4f4ed' },
  bonus: { label: 'Bônus', type: 'income', color: '#f4c64c', background: '#fff2bb' },
  gift: { label: 'Presentes', type: 'income', color: '#ef8686', background: '#ffdede' },
  otherIn: { label: 'Outros', type: 'income', color: '#cbb39f', background: '#f0e6dd' },
} as const

export type CategoryId = keyof typeof categories
export type EntryType = (typeof categories)[CategoryId]['type']

export function categoriesFor(type: EntryType) {
  return (Object.keys(categories) as CategoryId[]).filter((id) => categories[id].type === type)
}
