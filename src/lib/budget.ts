export type BudgetStatus = 'ok' | 'warning' | 'over'

export interface BudgetProgress {
  spent: number
  limit: number
  /** limite − gasto (negativo quando estourou) */
  remaining: number
  /** gasto / limite em % (pode passar de 100) */
  pct: number
  status: BudgetStatus
}

/** Aviso a partir de 80% do limite; "over" só quando passa do limite. Tudo em centavos. */
export function budgetProgress(spent: number, limit: number): BudgetProgress {
  // multiplica antes de dividir: evita erros como 125.49999999999999
  const pct = limit > 0 ? (spent * 100) / limit : 0
  const status: BudgetStatus = spent > limit ? 'over' : pct >= 80 ? 'warning' : 'ok'
  return { spent, limit, remaining: limit - spent, pct, status }
}
