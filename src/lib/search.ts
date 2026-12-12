import type { Transaction } from '@/types'

/** Minúsculas e sem acentos: "Alimentação" casa com "alimentacao". */
export function normalizeText(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
}

/** Filtro local por texto (descrição, observações e categoria). Texto vazio = tudo. */
export function matchesText(t: Transaction, query: string): boolean {
  const q = normalizeText(query)
  if (!q) return true
  return [t.description, t.notes ?? '', t.category?.name ?? ''].some((f) => normalizeText(f).includes(q))
}

/** Escapa curingas do LIKE (% _ \) para o texto digitado ser buscado literalmente. */
export function escapeLike(s: string): string {
  return s.replace(/[\\%_]/g, (c) => `\\${c}`)
}
