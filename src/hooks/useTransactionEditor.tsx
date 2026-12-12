import { useState, type ReactNode } from 'react'
import type { Category, Transaction, TransactionInput, TransactionType } from '@/types'
import TransactionForm from '@/components/TransactionForm'
import { createTransaction, deleteTransaction, updateTransaction } from '@/services/transactions'
import { formatBRL } from '@/lib/money'

/** Gerencia modal de criar/editar e confirmação de exclusão. Após salvar, chama `onChanged`. */
export function useTransactionEditor(categories: Category[], onChanged: () => void) {
  const [form, setForm] = useState<{ initial: Transaction | null; type: TransactionType } | null>(null)
  const [toDelete, setToDelete] = useState<Transaction | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)

  async function save(input: TransactionInput) {
    if (form?.initial) await updateTransaction(form.initial.id, input)
    else await createTransaction(input)
    onChanged()
  }

  async function confirmDelete() {
    if (!toDelete) return
    setDeleting(true)
    setDeleteError(null)
    try {
      await deleteTransaction(toDelete.id)
      setToDelete(null)
      onChanged()
    } catch (e) {
      setDeleteError(e instanceof Error ? e.message : 'Não foi possível excluir.')
    } finally {
      setDeleting(false)
    }
  }

  const modal: ReactNode = (
    <>
      {form && (
        <TransactionForm
          categories={categories}
          initial={form.initial}
          defaultType={form.type}
          onSubmit={save}
          onClose={() => setForm(null)}
        />
      )}
      {toDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div role="alertdialog" aria-modal="true" className="w-full max-w-sm rounded-3xl bg-white p-5 shadow-xl">
            <h2 className="text-lg font-bold text-slate-900">Excluir lançamento?</h2>
            <p className="mt-2 text-sm text-slate-600">
              “{toDelete.description}” ({formatBRL(toDelete.amount_cents)}) será removido definitivamente.
            </p>
            {deleteError && <p role="alert" className="error-text">{deleteError}</p>}
            <div className="mt-5 grid grid-cols-2 gap-3">
              <button className="btn-secondary" onClick={() => { setToDelete(null); setDeleteError(null) }}>Cancelar</button>
              <button className="btn-danger" disabled={deleting} onClick={() => void confirmDelete()}>{deleting ? 'Excluindo…' : 'Excluir'}</button>
            </div>
          </div>
        </div>
      )}
    </>
  )

  return {
    modal,
    create: (type: TransactionType = 'expense') => setForm({ initial: null, type }),
    edit: (t: Transaction) => setForm({ initial: t, type: t.type }),
    remove: (t: Transaction) => setToDelete(t),
  }
}
