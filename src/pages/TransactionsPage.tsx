import { useMemo, useState } from 'react'
import { Plus, Search } from 'lucide-react'
import { currentMonth, monthRange, type MonthKey } from '@/lib/dates'
import { summarize } from '@/lib/stats'
import { matchesText } from '@/lib/search'
import { formatBRL } from '@/lib/money'
import { listCategories, listTransactions } from '@/services/transactions'
import { useAsync } from '@/hooks/useAsync'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useTransactionEditor } from '@/hooks/useTransactionEditor'
import MonthNav from '@/components/MonthNav'
import Spinner from '@/components/Spinner'
import ErrorBox from '@/components/ErrorBox'
import TransactionList from '@/components/TransactionList'
import type { TransactionType } from '@/types'

export default function TransactionsPage() {
  const [month, setMonth] = useState<MonthKey>(currentMonth())
  const [type, setType] = useState<TransactionType | ''>('')
  const [query, setQuery] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [allMonths, setAllMonths] = useState(false)

  // Em "todos os meses" a busca é feita no banco (com atraso para não consultar a cada tecla).
  // Dentro de um mês, o texto filtra na hora, sem nova consulta.
  const debouncedQuery = useDebouncedValue(query)
  const serverSearch = allMonths ? debouncedQuery : ''

  const { data, error, loading, reload } = useAsync(async () => {
    const range = allMonths ? {} : monthRange(month)
    const [txs, categories] = await Promise.all([
      listTransactions({ ...range, type, categoryId: categoryId || undefined, search: serverSearch }),
      listCategories(),
    ])
    return { txs, categories }
  }, [month, type, categoryId, allMonths, serverSearch])

  const editor = useTransactionEditor(data?.categories ?? [], () => void reload())

  const items = useMemo(() => (data ? (allMonths ? data.txs : data.txs.filter((t) => matchesText(t, query))) : []), [data, allMonths, query])
  const sum = data ? summarize(items) : null
  const filtering = query.trim() !== '' || categoryId !== ''
  const categoryOptions = (data?.categories ?? []).filter((c) => !type || c.type === type)

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-900">Lançamentos</h1>
        <div className="flex gap-2">
          <button className="btn-secondary text-income-700" onClick={() => editor.create('income')}><Plus className="h-4 w-4" /> Receita</button>
          <button className="btn-primary" onClick={() => editor.create('expense')}><Plus className="h-4 w-4" /> Despesa</button>
        </div>
      </div>

      {allMonths ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-3 text-center text-sm font-semibold text-slate-900">Todos os meses</div>
      ) : (
        <MonthNav month={month} onChange={setMonth} />
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            aria-label="Buscar lançamentos"
            placeholder="Buscar por descrição ou categoria"
            className="input pl-9"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <select aria-label="Filtrar por categoria" className="input" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
          <option value="">Todas as categorias</option>
          {categoryOptions.map((c) => (
            <option key={c.id} value={c.id}>{c.name}{!type ? ` (${c.type === 'income' ? 'receita' : 'despesa'})` : ''}</option>
          ))}
        </select>
      </div>

      <label className="flex min-h-[44px] cursor-pointer items-center gap-2 text-sm text-slate-700">
        <input type="checkbox" className="h-5 w-5 rounded border-slate-300" checked={allMonths} onChange={(e) => setAllMonths(e.target.checked)} />
        Buscar em todos os meses
      </label>

      <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1" role="group" aria-label="Filtrar por tipo">
        {([['', 'Todos'], ['income', 'Receitas'], ['expense', 'Despesas']] as const).map(([v, l]) => (
          <button
            key={v}
            onClick={() => { setType(v); setCategoryId('') }}
            className={`min-h-[44px] rounded-lg text-sm font-semibold ${type === v ? 'bg-white text-brand-700 shadow-sm' : 'text-slate-600'}`}
          >
            {l}
          </button>
        ))}
      </div>

      {sum && (
        <div className="grid grid-cols-3 gap-2 text-center text-xs sm:text-sm">
          <div className="card !p-3"><p className="text-slate-500">Receitas</p><p className="font-bold text-income-600 tabular-nums">{formatBRL(sum.income)}</p></div>
          <div className="card !p-3"><p className="text-slate-500">Despesas</p><p className="font-bold text-expense-600 tabular-nums">{formatBRL(sum.expense)}</p></div>
          <div className="card !p-3"><p className="text-slate-500">Resultado</p><p className={`font-bold tabular-nums ${sum.result >= 0 ? 'text-income-600' : 'text-expense-600'}`}>{formatBRL(sum.result)}</p></div>
        </div>
      )}

      <div className="card">
        {loading && !data ? <Spinner /> : error ? <ErrorBox message={error} onRetry={() => void reload()} /> : data && (
          <>
            <TransactionList
              items={items}
              onEdit={editor.edit}
              onDelete={editor.remove}
              emptyText={filtering ? 'Nenhum lançamento encontrado com esses filtros.' : 'Nenhum lançamento encontrado.'}
            />
            {allMonths && data.txs.length >= 5000 && <p className="pt-2 text-center text-xs text-slate-500">Mostrando os 5.000 lançamentos mais recentes. Refine a busca.</p>}
          </>
        )}
      </div>
      {editor.modal}
    </div>
  )
}
