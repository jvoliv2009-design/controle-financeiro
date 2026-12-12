import { supabase } from '@/lib/supabase'
import type { TransactionType } from '@/types'
import { fail } from './errors'

export async function createCategory(name: string, type: TransactionType): Promise<void> {
  const { data: auth } = await supabase.auth.getUser()
  if (!auth.user) throw new Error('Sessão expirada. Entre novamente.')
  const { error } = await supabase.from('categories').insert({ user_id: auth.user.id, name: name.trim(), type })
  fail(error)
}

export async function renameCategory(id: string, name: string): Promise<void> {
  const { error } = await supabase.from('categories').update({ name: name.trim() }).eq('id', id)
  fail(error)
}

/** Falha com mensagem amigável se a categoria tiver lançamentos ou recorrências. */
export async function deleteCategory(id: string): Promise<void> {
  const { error } = await supabase.from('categories').delete().eq('id', id)
  fail(error)
}
