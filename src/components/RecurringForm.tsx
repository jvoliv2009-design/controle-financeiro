import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { X } from 'lucide-react'
import type { Category, ExpenseKind, RecurringInput, RecurringRule, TransactionType } from '@/types'
import { centsToInput, parseBRLToCents } from '@/lib/money'
import { todayISO } from '@/lib/dates'

const PAYMENT_METHODS = ['Dinheiro', 'Pix', 'Cartão de débito', 'Cartão de crédito', 'Transferência', 'Boleto', 'Outro']

interface Props {
  categories: Category[]
  initial?: RecurringRule | null
  onSubmit: (input: RecurringInput) => Promise<void>
  onClose: () => void
}

export default function RecurringForm({ categories, initial, onSubmit, onClose }: Props) {
  const [type, setType] = useState<TransactionType>(initial?.type ?? 'expense')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [amount, setAmount] = useState(initial ? centsToInput(initial.amount_cents) : '')
  const [day, setDay] = useState(String(initial?.day_of_month ?? new Date().getDate()))
  const [startOn, setStartOn] = useState(initial?.start_on ?? todayISO())
  const [categoryId, setCategoryId] = useState(initial?.category_id ?? '')
  const [method, setMethod] = useState(initial?.payment_method ?? '')
  const [kind, setKind] = useState<ExpenseKind>(initial?.expense_kind ?? 'fixed')
  const [notes, setNotes] = useState(initial?.notes ?? '')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const options = useMemo(() => categories.filter((c) => c.type === type), [categories, type])

  useEffect(() => {
    if (!options.some((c) => c.id === categoryId)) setCategoryId(options[0]?.id ?? '')
  }, [options, categoryId])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    const cents = parseBRLToCents(amount)
    const dayNum = Number(day)
    if (!description.trim()) return setError('Informe uma descrição.')
    if (cents === null || cents <= 0) return setError('Informe um valor válido, maior que zero (ex.: 1.234,56).')
    if (!Number.isInteger(dayNum) || dayNum < 1 || dayNum > 31) return setError('O dia do mês deve estar entre 1 e 31.')
    if (!/^\d{4}-\d{2}-\d{2}$/.test(startOn)) return setError('Informe uma data inicial válida.')
    if (!categoryId) return setError('Selecione uma categoria.')
    setBusy(true)
    try {
      await onSubmit({
        type,
        description: description.trim(),
        amount_cents: cents,
        day_of_month: dayNum,
        start_on: startOn,
        category_id: categoryId,
        payment_method: method || null,
        expense_kind: type === 'expense' ? kind : null,
        notes: notes.trim() || null,
      })
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível salvar.')
      setBusy(false)
    }
  }

  const isIncome = type === 'income'

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-slate-900/50 sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form
        onSubmit={handleSubmit}
        noValidate
        role="dialog"
        aria-modal="true"
        aria-labelledby="rec-title"
        className="max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 shadow-xl sm:max-w-lg sm:rounded-3xl"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 id="rec-title" className="text-lg font-bold text-slate-900">{initial ? 'Editar recorrência' : 'Nova recorrência'}</h2>
          <button type="button" className="flex h-11 w-11 items-center justify-center rounded-xl hover:bg-slate-100" aria-label="Fechar" onClick={onClose}>
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mb-4 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1" role="group" aria-label="Tipo">
          {(['expense', 'income'] as const).map((t) => (
            <button
              key={t}
              type="button"
              disabled={!!initial && initial.type !== t}
              onClick={() => setType(t)}
              className={`min-h-[44px] rounded-lg text-sm font-semibold transition disabled:opacity-40 ${
                type === t ? (t === 'income' ? 'bg-income-600 text-white' : 'bg-expense-600 text-white') : 'text-slate-600'
              }`}
            >
              {t === 'income' ? 'Receita' : 'Despesa'}
            </button>
          ))}
        </div>

        <div className="space-y-4">
          <div>
            <label className="label" htmlFor="rec-desc">Descrição</label>
            <input id="rec-desc" className="input" maxLength={140} placeholder={isIncome ? 'Ex.: Salário' : 'Ex.: Aluguel'} value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="rec-amount">Valor (R$)</label>
              <input id="rec-amount" inputMode="decimal" placeholder="0,00" className="input" value={amount} onChange={(e) => setAmount(e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="rec-day">Dia do mês</label>
              <input id="rec-day" inputMode="numeric" className="input" value={day} onChange={(e) => setDay(e.target.value.replace(/\D/g, '').slice(0, 2))} />
            </div>
            <div>
              <label className="label" htmlFor="rec-start">Gerar a partir de</label>
              <input id="rec-start" type="date" className="input" value={startOn} onChange={(e) => setStartOn(e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="rec-cat">Categoria</label>
              <select id="rec-cat" className="input" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                {options.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="rec-method">{isIncome ? 'Forma de recebimento' : 'Forma de pagamento'}</label>
              <select id="rec-method" className="input" value={method} onChange={(e) => setMethod(e.target.value)}>
                <option value="">Não informar</option>
                {PAYMENT_METHODS.map((m) => <option key={m}>{m}</option>)}
              </select>
            </div>
          </div>
          <p className="-mt-2 text-xs text-slate-500">
            Dia 29, 30 ou 31 em meses mais curtos usa o último dia do mês. Os lançamentos dos meses já vencidos desde a data inicial são criados automaticamente.
          </p>
          {!isIncome && (
            <div>
              <span className="label">Tipo de despesa</span>
              <div className="grid grid-cols-2 gap-2">
                {([['fixed', 'Fixa'], ['variable', 'Variável']] as const).map(([v, l]) => (
                  <label key={v} className={`flex min-h-[44px] cursor-pointer items-center justify-center rounded-xl border text-sm font-medium ${kind === v ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-slate-300 text-slate-600'}`}>
                    <input type="radio" name="rec-kind" className="sr-only" checked={kind === v} onChange={() => setKind(v)} /> {l}
                  </label>
                ))}
              </div>
            </div>
          )}
          <div>
            <label className="label" htmlFor="rec-notes">Observações (opcional)</label>
            <textarea id="rec-notes" rows={2} maxLength={500} className="input py-2" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
          {error && <p role="alert" className="error-text">{error}</p>}
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <button type="button" className="btn-secondary" onClick={onClose}>Cancelar</button>
          <button className="btn-primary" disabled={busy}>{busy ? 'Salvando…' : 'Salvar'}</button>
        </div>
      </form>
    </div>
  )
}
