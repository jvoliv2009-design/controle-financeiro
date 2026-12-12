import { supabase } from '@/lib/supabase'
import { escapeLike } from '@/lib/search'
import type { Category, Transaction, TransactionFilters, TransactionInput } from '@/types'
import { fail } from './errors'

const SELECT =
  'id,type,description,amount_cents,occurred_on,category_id,payment_method,expense_kind,notes,recurring_id,category:categories(name)'

export async function listTransactions(f: TransactionFilters = {}): Promise<Transaction[]> {
  let q = supabase.from('transactions').select(SELECT).order('occurred_on', { ascending: false }).order('created_at', { ascending: false })
  if (f.from) q = q.gte('occurred_on', f.from)
  if (f.to) q = q.lte('occurred_on', f.to)
  if (f.type) q = q.eq('type', f.type)
  if (f.categoryId) q = q.eq('category_id', f.categoryId)
  if (f.search?.trim()) q = q.ilike('description', `%${escapeLike(f.search.trim())}%`)
  const { data, error } = await q.limit(5000)
  fail(error)
  return (data ?? []) as unknown as Transaction[]
}

export async function createTransaction(input: TransactionInput): Promise<void> {
  const { data: auth } = await supabase.auth.getUser()
  if (!auth.user) throw new Error('Sessão expirada. Entre novamente.')
  const { error } = await supabase.from('transactions').insert({ ...input, user_id: auth.user.id })
  fail(error)
}

export async function updateTransaction(id: string, input: TransactionInput): Promise<void> {
  const { error } = await supabase.from('transactions').update(input).eq('id', id)
  fail(error)
}

export async function deleteTransaction(id: string): Promise<void> {
  const { error } = await supabase.from('transactions').delete().eq('id', id)
  fail(error)
}

export async function listCategories(): Promise<Category[]> {
  const { data, error } = await supabase.from('categories').select('id,name,type').order('name')
  fail(error)
  return (data ?? []) as Category[]
}

/** Saldo acumulado de todos os lançamentos (calculado no banco). */
export async function getBalanceCents(): Promise<number> {
  const { data, error } = await supabase.rpc('current_balance_cents')
  fail(error)
  return Number(data ?? 0)
}
