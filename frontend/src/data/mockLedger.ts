import type { CategoryId } from '@/domain/categories'
import { monthOf, pad, shiftMonth } from '@/domain/dates'
import { walletId, type Ledger, type Transaction } from '@/domain/models'

export function mockLedger(today: string): Ledger {
  const month = monthOf(today)
  const previous = shiftMonth(month, -1)
  const daysAgo = (n: number) => month + '-' + pad(Math.max(1, Number(today.slice(-2)) - n))

  function entry(
    id: string,
    description: string,
    amountCents: number,
    categoryId: CategoryId,
    paymentId: string,
    date: string,
  ): Transaction {
    const method = paymentId === 'pix' || paymentId === 'cash' ? paymentId : undefined
    return {
      id,
      description,
      amountCents,
      categoryId,
      accountId: method ? walletId : paymentId,
      method,
      date,
    }
  }

  return {
    openingCents: 0,
    cards: [
      { id: 'purple', name: 'Roxinho', styleId: 'purple', openingCents: 0 },
      { id: 'black', name: 'Grafite', styleId: 'graphite', openingCents: 0 },
    ],
    plans: {},
    transactions: [
      entry('coffee', 'Café da manhã', 1850, 'food', 'purple', daysAgo(0)),
      entry('design', 'Freela de design', 70000, 'freelance', 'pix', daysAgo(0)),
      entry('market', 'Supermercado', 16340, 'market', 'black', daysAgo(1)),
      entry('ride', 'Corrida de app', 3400, 'ride', 'black', daysAgo(1)),
      entry('stream', 'Streaming', 3990, 'fun', 'purple', daysAgo(2)),
      entry('care', 'Farmácia', 8410, 'care', 'purple', daysAgo(3)),
      entry('dinner', 'Jantar com amigos', 13900, 'food', 'purple', daysAgo(4)),
      entry('books', 'Livraria', 12020, 'study', 'black', daysAgo(5)),
      entry('clothes', 'Roupas', 21460, 'shopping', 'purple', daysAgo(6)),
      entry('course', 'Curso de ilustração', 23500, 'study', 'purple', daysAgo(7)),
      entry('materials', 'Material de desenho', 11180, 'study', 'purple', daysAgo(8)),
      entry('rent', 'Aluguel', 119900, 'home', 'pix', daysAgo(9)),
      entry('salary', 'Salário', 450000, 'salary', 'pix', daysAgo(10)),
      entry('movie', 'Cinema', 6400, 'fun', 'purple', previous + '-25'),
      entry('last-market', 'Supermercado', 31490, 'market', 'black', previous + '-22'),
      entry('last-books', 'Livros', 11290, 'study', 'purple', previous + '-13'),
      entry('last-rent', 'Aluguel', 119900, 'home', 'pix', previous + '-08'),
      entry('last-salary', 'Salário', 450000, 'salary', 'pix', previous + '-05'),
    ],
  }
}
