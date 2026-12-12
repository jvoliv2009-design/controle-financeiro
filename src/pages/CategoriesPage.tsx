import { useState, type FormEvent } from 'react'
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react'
import type { Category, TransactionType } from '@/types'
import { listCategories } from '@/services/transactions'
import { createCategory, deleteCategory, renameCategory } from '@/services/categories'
import { useAsync } from '@/hooks/useAsync'
import ConfirmDialog from '@/components/ConfirmDialog'
import ErrorBox from '@/components/ErrorBox'
import Spinner from '@/components/Spinner'

interface SectionProps {
  type: TransactionType
  title: string
  items: Category[]
  onChanged: () => void
  onDelete: (c: Category) => void
}

function Section({ type, title, items, onChanged, onDelete }: SectionProps) {
  const [newName, setNewName] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function run(action: () => Promise<void>) {
    setError(null)
    setBusy(true)
    try {
      await action()
      onChanged()
      return true
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível concluir.')
      return false
    } finally {
      setBusy(false)
    }
  }

  async function add(e: FormEvent) {
    e.preventDefault()
    if (!newName.trim()) return setError('Informe o nome da categoria.')
    if (await run(() => createCategory(newName, type))) setNewName('')
  }

  async function saveEdit(c: Category) {
    if (!editName.trim()) return setError('O nome não pode ficar vazio.')
    if (editName.trim() === c.name) return setEditingId(null)
    if (await run(() => renameCategory(c.id, editName))) setEditingId(null)
  }

  return (
    <section className="card min-w-0">
      <h2 className={`mb-3 font-semibold ${type === 'income' ? 'text-income-700' : 'text-expense-700'}`}>{title}</h2>

      <ul className="divide-y divide-slate-100">
        {items.map((c) => (
          <li key={c.id} className="flex items-center gap-2 py-2">
            {editingId === c.id ? (
              <>
                <input
                  autoFocus
                  aria-label={`Novo nome para ${c.name}`}
                  className="input min-w-0 flex-1"
                  maxLength={60}
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void saveEdit(c)
                    if (e.key === 'Escape') setEditingId(null)
                  }}
                />
                <button className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-income-700 hover:bg-income-50" aria-label="Salvar nome" disabled={busy} onClick={() => void saveEdit(c)}>
                  <Check className="h-5 w-5" />
                </button>
                <button className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100" aria-label="Cancelar edição" onClick={() => setEditingId(null)}>
                  <X className="h-5 w-5" />
                </button>
              </>
            ) : (
              <>
                <span className="min-w-0 flex-1 truncate font-medium text-slate-800">{c.name}</span>
                <button
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
                  aria-label={`Renomear ${c.name}`}
                  onClick={() => { setEditingId(c.id); setEditName(c.name); setError(null) }}
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-expense-600 hover:bg-expense-50" aria-label={`Excluir ${c.name}`} onClick={() => onDelete(c)}>
                  <Trash2 className="h-4 w-4" />
                </button>
              </>
            )}
          </li>
        ))}
      </ul>

      <form onSubmit={add} className="mt-3 flex gap-2" noValidate>
        <input aria-label={`Nova categoria de ${type === 'income' ? 'receita' : 'despesa'}`} className="input min-w-0 flex-1" maxLength={60} placeholder="Nova categoria" value={newName} onChange={(e) => setNewName(e.target.value)} />
        <button className="btn-primary shrink-0" disabled={busy}><Plus className="h-4 w-4" /> Adicionar</button>
      </form>
      {error && <p role="alert" className="error-text">{error}</p>}
    </section>
  )
}

export default function CategoriesPage() {
  const { data, error, loading, reload } = useAsync(listCategories, [])
  const [toDelete, setToDelete] = useState<Category | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)

  async function confirmDelete() {
    if (!toDelete) return
    setDeleting(true)
    setDeleteError(null)
    try {
      await deleteCategory(toDelete.id)
      setToDelete(null)
      await reload()
    } catch (e) {
      setDeleteError(e instanceof Error ? e.message : 'Não foi possível excluir.')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Categorias</h1>
        <p className="text-sm text-slate-500">Renomear uma categoria atualiza todos os lançamentos dela. Só dá para excluir categorias sem lançamentos.</p>
      </div>

      {loading && !data ? <Spinner /> : error ? <ErrorBox message={error} onRetry={() => void reload()} /> : data && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Section type="expense" title="Despesas" items={data.filter((c) => c.type === 'expense')} onChanged={() => void reload()} onDelete={(c) => { setToDelete(c); setDeleteError(null) }} />
          <Section type="income" title="Receitas" items={data.filter((c) => c.type === 'income')} onChanged={() => void reload()} onDelete={(c) => { setToDelete(c); setDeleteError(null) }} />
        </div>
      )}

      {toDelete && (
        <ConfirmDialog
          title="Excluir categoria?"
          message={`“${toDelete.name}” será removida. Se houver orçamento dela, ele também será removido.`}
          busy={deleting}
          error={deleteError}
          onConfirm={() => void confirmDelete()}
          onCancel={() => setToDelete(null)}
        />
      )}
    </div>
  )
}
