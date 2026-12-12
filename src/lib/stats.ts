import type { Transaction } from '@/types'
import { monthOf, type MonthKey } from './dates'

export interface Summary {
  income: number
  expense: number
  result: number
  count: number
}

export function summarize(txs: Transaction[]): Summary {
  let income = 0
  let expense = 0
  for (const t of txs) {
    if (t.type === 'income') income += t.amount_cents
    else expense += t.amount_cents
  }
  return { income, expense, result: income - expense, count: txs.length }
}

export interface MonthPoint extends Summary {
  month: MonthKey
  /** saldo acumulado ao fim do mês, partindo de `openingBalance` */
  balance: number
}

/** Série mensal. `openingBalance` = saldo antes do primeiro mês da série. */
export function monthlySeries(txs: Transaction[], months: MonthKey[], openingBalance = 0): MonthPoint[] {
  const buckets = new Map<MonthKey, Transaction[]>(months.map((m) => [m, []]))
  for (const t of txs) buckets.get(monthOf(t.occurred_on))?.push(t)
  let running = openingBalance
  return months.map((month) => {
    const s = summarize(buckets.get(month) ?? [])
    running += s.result
    return { month, ...s, balance: running }
  })
}

export interface CategoryTotal {
  name: string
  total: number
  share: number // 0..1
}

export function byCategory(txs: Transaction[], type: 'income' | 'expense'): CategoryTotal[] {
  const totals = new Map<string, number>()
  for (const t of txs) {
    if (t.type !== type) continue
    const name = t.category?.name ?? 'Sem categoria'
    totals.set(name, (totals.get(name) ?? 0) + t.amount_cents)
  }
  const sum = [...totals.values()].reduce((a, b) => a + b, 0)
  return [...totals.entries()]
    .map(([name, total]) => ({ name, total, share: sum ? total / sum : 0 }))
    .sort((a, b) => b.total - a.total)
}

/** Variação percentual; null quando não há base de comparação (anterior = 0). */
export function percentChange(current: number, previous: number): number | null {
  if (previous === 0) return null
  return ((current - previous) / Math.abs(previous)) * 100
}
