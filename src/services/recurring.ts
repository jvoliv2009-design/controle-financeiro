import { supabase } from '@/lib/supabase'
import type { RecurringInput, RecurringRule } from '@/types'
import { fail } from './errors'

const SELECT =
  'id,type,description,amount_cents,day_of_month,start_on,category_id,payment_method,expense_kind,notes,active,last_generated_month,category:categories(name)'

export async function listRecurring(): Promise<RecurringRule[]> {
  const { data, error } = await supabase.from('recurring_transactions').select(SELECT).order('description')
  fail(error)
  return (data ?? []) as unknown as RecurringRule[]
}

export async function createRecurring(input: RecurringInput): Promise<void> {
  const { data: auth } = await supabase.auth.getUser()
  if (!auth.user) throw new Error('Sessão expirada. Entre novamente.')
  const { error } = await supabase.from('recurring_transactions').insert({ ...input, user_id: auth.user.id })
  fail(error)
}

export async function updateRecurring(id: string, input: RecurringInput): Promise<void> {
  const { error } = await supabase.from('recurring_transactions').update(input).eq('id', id)
  fail(error)
}

/** Ao retomar, `lastGeneratedMonth` evita criar retroativos dos meses em que ficou pausada. */
export async function setRecurringActive(id: string, active: boolean, lastGeneratedMonth?: string): Promise<void> {
  const patch: { active: boolean; last_generated_month?: string } = { active }
  if (active && lastGeneratedMonth) patch.last_generated_month = lastGeneratedMonth
  const { error } = await supabase.from('recurring_transactions').update(patch).eq('id', id)
  fail(error)
}

/** Os lançamentos já gerados permanecem; só o modelo é removido. */
export async function deleteRecurring(id: string): Promise<void> {
  const { error } = await supabase.from('recurring_transactions').delete().eq('id', id)
  fail(error)
}

/** Gera os lançamentos recorrentes que já venceram. Idempotente; retorna quantos foram criados. */
export async function syncRecurring(): Promise<number> {
  const { data, error } = await supabase.rpc('generate_recurring_transactions')
  fail(error)
  return Number(data ?? 0)
}
