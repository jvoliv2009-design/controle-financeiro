import { addMonths, monthRange } from './dates'

function clampedDay(month: string, day: number): number {
  const lastDay = Number(monthRange(month).to.slice(8))
  return Math.min(day, lastDay)
}

/**
 * Primeiro dia (YYYY-MM-01) do último mês cuja ocorrência já venceu em `today`.
 * Usado ao retomar uma recorrência pausada, para não gerar retroativos.
 */
export function lastDueMonth(day: number, today: string): string {
  const month = today.slice(0, 7)
  const dueThisMonth = Number(today.slice(8)) >= clampedDay(month, day)
  return `${dueThisMonth ? month : addMonths(month, -1)}-01`
}

/** Próxima data (>= `from`, YYYY-MM-DD) em que a recorrência cai. Dia 31 em mês curto vira o último dia. */
export function nextOccurrence(day: number, from: string): string {
  const month = from.slice(0, 7)
  const thisMonth = clampedDay(month, day)
  if (Number(from.slice(8)) <= thisMonth) return `${month}-${String(thisMonth).padStart(2, '0')}`
  const next = addMonths(month, 1)
  return `${next}-${String(clampedDay(next, day)).padStart(2, '0')}`
}
