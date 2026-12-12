/** Mês é sempre representado como "YYYY-MM" para evitar problemas de fuso. */
export type MonthKey = string

export function monthOf(isoDate: string): MonthKey {
  return isoDate.slice(0, 7)
}

export function currentMonth(now = new Date()): MonthKey {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

export function todayISO(now = new Date()): string {
  return `${currentMonth(now)}-${String(now.getDate()).padStart(2, '0')}`
}

export function addMonths(key: MonthKey, delta: number): MonthKey {
  const [y, m] = key.split('-').map(Number)
  const idx = y * 12 + (m - 1) + delta
  return `${Math.floor(idx / 12)}-${String((idx % 12) + 1).padStart(2, '0')}`
}

export function monthRange(key: MonthKey): { from: string; to: string } {
  const [y, m] = key.split('-').map(Number)
  const last = new Date(y, m, 0).getDate()
  return { from: `${key}-01`, to: `${key}-${String(last).padStart(2, '0')}` }
}

/** Soma dias a uma data ISO (YYYY-MM-DD), sem depender do fuso do navegador. */
export function addDays(iso: string, delta: number): string {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + delta)).toISOString().slice(0, 10)
}

/** Últimos `count` meses terminando em `end` (inclusive), do mais antigo ao mais novo. */
export function lastMonths(end: MonthKey, count: number): MonthKey[] {
  return Array.from({ length: count }, (_, i) => addMonths(end, i - (count - 1)))
}

const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
const MONTHS_LONG = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']

export function monthShort(key: MonthKey): string {
  const [y, m] = key.split('-').map(Number)
  return `${MONTHS[m - 1]}/${String(y).slice(2)}`
}

export function monthLong(key: MonthKey): string {
  const [y, m] = key.split('-').map(Number)
  return `${MONTHS_LONG[m - 1]} de ${y}`
}

/** "2026-03-09" -> "09/03/2026" */
export function formatDateBR(iso: string): string {
  const [y, m, d] = iso.split('-')
  return `${d}/${m}/${y}`
}
