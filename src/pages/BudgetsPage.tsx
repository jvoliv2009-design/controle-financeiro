import { useMemo, useState } from 'react'
import { Check, Pencil, X } from 'lucide-react'
import { currentMonth, monthRange, type MonthKey } from '@/lib/dates'
import { budgetProgress, type BudgetStatus } from '@/lib/budget'
import { centsToInput, formatBRL, parseBRLToCents } from '@/lib/money'
import { listBudgets, removeBudget, saveBudget } from '@/services/budgets'
import { listCategories, listTransactions } from '@/services/transactions'
import { useAsync } from '@/hooks/useAsync'
import MonthNav from '@/components/MonthNav'
import Spinner from '@/components/Spinner'
import ErrorBox from '@/components/ErrorBox'

const BAR: Record<BudgetStatus, string> = { ok: 'bg-income-600', warning: 'bg-amber-500', over: 'bg-expense-600' }

function Bar({ pct, status, label }: { pct: number; status: BudgetStatus; label: string }) {
  const width = Math.min(pct, 100)
  return (
    <div
      className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(width)}
    >
      <div className={`h-full rounded-full transition-all ${BAR[status]}`} style={{ width: `${width}%` }} />
    </div>
  )
}

export default function BudgetsPage() {
  const [month, setMonth] = useState<MonthKey>(currentMonth())
  const [editingId, setEditingId] = useState<string | null>(null)
  const [value, setValue] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const { data, error, loading, reload } = useAsync(async () => {
    const { from, to } = monthRange(month)
    const [categories, budgets, txs] = await Promise.all([listCategories(), listBudgets(), listTransactions({ from, to, type: 'expense' })])
    return { categories: categories.filter((c) => c.type === 'expense'), budgets, txs }
  }, [month])

  const view = useMemo(() => {
    if (!data) return null
    const limits = new Map(data.budgets.map((b) => [b.category_id, b.amount_cents]))
    const spent = new Map<string, number>()
    for (const t of data.txs) spent.set(t.category_id, (spent.get(t.category_id) ?? 0) + t.amount_cents)

    const rows = data.categories.map((c) => {
      const limit = limits.get(c.id) ?? null
      const spentCents = spent.get(c.id) ?? 0
      return { category: c, limit, spent: spentCents, progress: limit ? budgetProgress(spentCents, limit) : null }
    })
    // com orçamento primeiro (mais comprometidos no topo); depois os sem limite, por gasto
    rows.sort((a, b) => {
      if (a.progress && b.progress) return b.progress.pct - a.progress.pct
      if (a.progress) return -1
      if (b.progress) return 1
      return b.spent - a.spent
    })
    const budgeted = rows.filter((r) => r.limit)
    const totalLimit = budgeted.reduce((s, r) => s + (r.limit ?? 0), 0)
    const totalSpent = budgeted.reduce((s, r) => s + r.spent, 0)
    return { rows, totalLimit, totalSpent, total: totalLimit ? budgetProgress(totalSpent, totalLimit) : null, overCount: budgeted.filter((r) => r.progress?.status === 'over').length }
  }, [data])

  function startEdit(categoryId: string, limit: number | null) {
    setEditingId(categoryId)
    setValue(limit ? centsToInput(limit) : '')
    setFormError(null)
  }

  async function save(categoryId: string) {
    setFormError(null)
    const text = value.trim()
    setBusy(true)
    try {
      if (!text) {
        await removeBudget(categoryId)
      } else {
        const cents = parseBRLToCents(text)
        if (cents === null || cents <= 0) {
          setFormError('Informe um valor válido, maior que zero (ex.: 800,00).')
          return
        }
        await saveBudget(categoryId, cents)
      }
      setEditingId(null)
      await reload()
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'Não foi possível salvar.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Orçamentos</h1>
        <p className="text-sm text-slate-500">Defina um limite mensal por categoria de despesa. O limite vale para todos os meses. Deixe vazio para remover.</p>
      </div>

      <MonthNav month={month} onChange={setMonth} />

      {loading && !data ? <Spinner /> : error ? <ErrorBox message={error} onRetry={() => void reload()} /> : view && (
        <>
          {view.total && (
            <section className="card">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-semibold text-slate-900">Total orçado no mês</h2>
                <p className="text-sm tabular-nums text-slate-600">
                  <span className={`font-bold ${view.total.status === 'over' ? 'text-expense-600' : 'text-slate-900'}`}>{formatBRL(view.totalSpent)}</span> de {formatBRL(view.totalLimit)}
                </p>
              </div>
              <div className="mt-3"><Bar pct={view.total.pct} status={view.total.status} label="Total orçado" /></div>
              <p className="mt-2 text-xs text-slate-500">
                {view.overCount > 0
                  ? `${view.overCount} ${view.overCount === 1 ? 'categoria estourou' : 'categorias estouraram'} o limite.`
                  : view.total.remaining >= 0 ? `Restam ${formatBRL(view.total.remaining)} no total.` : ''}
              </p>
            </section>
          )}

          {view.rows.length === 0 ? (
            <div className="card text-center text-sm text-slate-500">Nenhuma categoria de despesa cadastrada.</div>
          ) : (
            <section className="card !p-0">
              <ul className="divide-y divide-slate-100">
                {view.rows.map(({ category, limit, spent, progress }) => (
                  <li key={category.id} className="p-4">
                    <div className="flex items-center gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium text-slate-900">{category.name}</p>
                        <p className="text-xs tabular-nums text-slate-500">
                          Gasto {formatBRL(spent)}{limit ? ` de ${formatBRL(limit)}` : ' · sem limite definido'}
                        </p>
                      </div>
                      {editingId !== category.id && (
                        <button className="btn-secondary shrink-0" onClick={() => startEdit(category.id, limit)} aria-label={`${limit ? 'Editar' : 'Definir'} limite de ${category.name}`}>
                          <Pencil className="h-4 w-4" /> {limit ? 'Editar' : 'Definir limite'}
                        </button>
                      )}
                    </div>

                    {editingId === category.id && (
                      <div className="mt-3">
                        <div className="flex gap-2">
                          <input
                            autoFocus
                            inputMode="decimal"
                            placeholder="Limite mensal (R$)"
                            aria-label={`Limite mensal de ${category.name}`}
                            className="input min-w-0 flex-1"
                            value={value}
                            onChange={(e) => setValue(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') void save(category.id)
                              if (e.key === 'Escape') setEditingId(null)
                            }}
                          />
                          <button className="btn-primary shrink-0" disabled={busy} aria-label="Salvar limite" onClick={() => void save(category.id)}><Check className="h-4 w-4" /></button>
                          <button className="btn-secondary shrink-0" aria-label="Cancelar" onClick={() => setEditingId(null)}><X className="h-4 w-4" /></button>
                        </div>
                        {formError && <p role="alert" className="error-text">{formError}</p>}
                      </div>
                    )}

                    {progress && (
                      <div className="mt-3">
                        <Bar pct={progress.pct} status={progress.status} label={`Uso do orçamento de ${category.name}`} />
                        <p className={`mt-1 text-xs font-medium ${progress.status === 'over' ? 'text-expense-600' : progress.status === 'warning' ? 'text-amber-600' : 'text-slate-500'}`}>
                          {progress.status === 'over'
                            ? `Estourou em ${formatBRL(-progress.remaining)} (${progress.pct.toFixed(0)}% do limite)`
                            : `${progress.pct.toFixed(0)}% usado · restam ${formatBRL(progress.remaining)}`}
                        </p>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  )
}
