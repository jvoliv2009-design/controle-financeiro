import { supabase } from '@/lib/supabase'
import type { Budget } from '@/types'
import { fail } from './errors'

export async function listBudgets(): Promise<Budget[]> {
  const { data, error } = await supabase.from('budgets').select('id,category_id,amount_cents')
  fail(error)
  return (data ?? []) as Budget[]
}

/** Cria ou atualiza o limite mensal de uma categoria de despesa. */
export async function saveBudget(categoryId: string, amountCents: number): Promise<void> {
  const { data: auth } = await supabase.auth.getUser()
  if (!auth.user) throw new Error('Sessão expirada. Entre novamente.')
  const { error } = await supabase
    .from('budgets')
    .upsert({ user_id: auth.user.id, category_id: categoryId, amount_cents: amountCents }, { onConflict: 'user_id,category_id' })
  fail(error)
}

export async function removeBudget(categoryId: string): Promise<void> {
  const { error } = await supabase.from('budgets').delete().eq('category_id', categoryId)
  fail(error)
}
