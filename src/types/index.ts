export type TransactionType = 'income' | 'expense'
export type ExpenseKind = 'fixed' | 'variable'

export interface Category {
  id: string
  name: string
  type: TransactionType
}

export interface Transaction {
  id: string
  type: TransactionType
  description: string
  amount_cents: number
  occurred_on: string // YYYY-MM-DD
  category_id: string
  payment_method: string | null
  expense_kind: ExpenseKind | null
  notes: string | null
  recurring_id?: string | null
  category?: { name: string } | null
}

export interface TransactionInput {
  type: TransactionType
  description: string
  amount_cents: number
  occurred_on: string
  category_id: string
  payment_method: string | null
  expense_kind: ExpenseKind | null
  notes: string | null
}

export interface TransactionFilters {
  from?: string
  to?: string
  type?: TransactionType | ''
  categoryId?: string
  /** busca por texto na descrição (feita no banco) */
  search?: string
}

export interface Budget {
  id: string
  category_id: string
  amount_cents: number
}

export interface RecurringRule {
  id: string
  type: TransactionType
  description: string
  amount_cents: number
  day_of_month: number
  start_on: string
  category_id: string
  payment_method: string | null
  expense_kind: ExpenseKind | null
  notes: string | null
  active: boolean
  last_generated_month: string | null
  category?: { name: string } | null
}

export interface RecurringInput {
  type: TransactionType
  description: string
  amount_cents: number
  day_of_month: number
  start_on: string
  category_id: string
  payment_method: string | null
  expense_kind: ExpenseKind | null
  notes: string | null
}
