import { useState } from 'react'
import { Pause, Pencil, Play, Plus, Trash2 } from 'lucide-react'
import type { RecurringInput, RecurringRule } from '@/types'
import { addDays, formatDateBR, todayISO } from '@/lib/dates'
import { lastDueMonth, nextOccurrence } from '@/lib/recurring'
import { formatBRL } from '@/lib/money'
import { listCategories } from '@/services/transactions'
import { createRecurring, deleteRecurring, listRecurring, setRecurringActive, syncRecurring, updateRecurring } from '@/services/recurring'
import { useAsync } from '@/hooks/useAsync'
import RecurringForm from '@/components/RecurringForm'
import ConfirmDialog from '@/components/ConfirmDialog'
import ErrorBox from '@/components/ErrorBox'
import Spinner from '@/components/Spinner'

export default function RecurringPage() {
  const { data, error, loading, reload } = useAsync(async () => {
    const [rules, categories] = await Promise.all([listRecurring(), listCategories()])
    return { rules, categories }
  }, [])

  const [form, setForm] = useState<{ initial: RecurringRule | null } | null>(null)
  const [toDelete, setToDelete] = useState<RecurringRule | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  async function save(input: RecurringInput) {
    if (form?.initial) await updateRecurring(form.initial.id, input)
    else await createRecurring(input)
    // gera já os lançamentos vencidos; se falhar, a regra continua salva e a geração roda no próximo acesso
    await syncRecurring().catch(() => 0)
    await reload()
  }

  async function toggle(rule: RecurringRule) {
    setActionError(null)
    setBusyId(rule.id)
    try {
      await setRecurringActive(rule.id, !rule.active, rule.active ? undefined : lastDueMonth(rule.day_of_month, todayISO()))
      await reload()
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'Não foi possível alterar.')
    } finally {
      setBusyId(null)
    }
  }

  async function confirmDelete() {
    if (!toDelete) return
    setBusyId(toDelete.id)
    setDeleteError(null)
    try {
      await deleteRecurring(toDelete.id)
      setToDelete(null)
      await reload()
    } catch (e) {
      setDeleteError(e instanceof Error ? e.message : 'Não foi possível excluir.')
    } finally {
      setBusyId(null)
    }
  }

  const today = todayISO()

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Recorrentes</h1>
          <p className="text-sm text-slate-500">Aluguel, assinaturas, salário… O lançamento é criado sozinho todo mês, no dia combinado.</p>
        </div>
        <button className="btn-primary shrink-0" onClick={() => setForm({ initial: null })}><Plus className="h-4 w-4" /> Nova</button>
      </div>

      {actionError && <ErrorBox message={actionError} />}

      {loading && !data ? <Spinner /> : error ? <ErrorBox message={error} onRetry={() => void reload()} /> : data && (
        data.rules.length === 0 ? (
          <div className="card text-center">
            <p className="font-semibold text-slate-900">Nenhuma recorrência ainda</p>
            <p className="mt-1 text-sm text-slate-500">Cadastre o que se repete todo mês e pare de digitar.</p>
            <button className="btn-primary mt-4" onClick={() => setForm({ initial: null })}><Plus className="h-4 w-4" /> Criar recorrência</button>
          </div>
        ) : (
          <ul className="space-y-3">
            {data.rules.map((r) => {
              const income = r.type === 'income'
              const from = r.start_on > today ? r.start_on : addDays(today, 1)
              return (
                <li key={r.id} className={`card flex flex-wrap items-center gap-3 ${r.active ? '' : 'opacity-70'}`}>
                  <div className="min-w-0 flex-1 basis-48">
                    <p className="flex items-center gap-2 font-medium text-slate-900">
                      <span className="truncate">{r.description}</span>
                      {!r.active && <span className="shrink-0 rounded-full bg-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-600">Pausada</span>}
                    </p>
                    <p className="text-xs text-slate-500">
                      Todo dia {r.day_of_month} · {r.category?.name ?? 'Sem categoria'}
                      {r.expense_kind ? ` · ${r.expense_kind === 'fixed' ? 'Fixa' : 'Variável'}` : ''}
                    </p>
                    <p className="text-xs text-slate-500">
                      {r.active ? `Próximo: ${formatDateBR(nextOccurrence(r.day_of_month, from))}` : 'Não gera lançamentos enquanto pausada'}
                    </p>
                  </div>
                  <span className={`shrink-0 text-base font-semibold tabular-nums ${income ? 'text-income-600' : 'text-expense-600'}`}>
                    {income ? '+' : '−'} {formatBRL(r.amount_cents)}
                  </span>
                  <div className="flex shrink-0">
                    <button
                      className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 disabled:opacity-50"
                      aria-label={r.active ? `Pausar ${r.description}` : `Retomar ${r.description}`}
                      title={r.active ? 'Pausar' : 'Retomar'}
                      disabled={busyId === r.id}
                      onClick={() => void toggle(r)}
                    >
                      {r.active ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                    </button>
                    <button className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100" aria-label={`Editar ${r.description}`} onClick={() => setForm({ initial: r })}>
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button className="flex h-11 w-11 items-center justify-center rounded-xl text-expense-600 hover:bg-expense-50" aria-label={`Excluir ${r.description}`} onClick={() => { setToDelete(r); setDeleteError(null) }}>
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
        )
      )}

      {data && <p className="text-xs text-slate-500">Alterar o valor de uma recorrência vale apenas para os próximos lançamentos; os já criados não mudam.</p>}

      {form && data && (
        <RecurringForm categories={data.categories} initial={form.initial} onSubmit={save} onClose={() => setForm(null)} />
      )}

      {toDelete && (
        <ConfirmDialog
          title="Excluir recorrência?"
          message={`“${toDelete.description}” deixará de ser lançada todo mês. Os lançamentos que já foram criados continuam nos seus registros.`}
          busy={busyId === toDelete.id}
          error={deleteError}
          onConfirm={() => void confirmDelete()}
          onCancel={() => setToDelete(null)}
        />
      )}
    </div>
  )
}
