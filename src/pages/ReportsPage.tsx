import { useMemo, useState } from 'react'
import { Download } from 'lucide-react'
import { currentMonth, lastMonths, monthRange } from '@/lib/dates'
import { byCategory, monthlySeries, summarize } from '@/lib/stats'
import { downloadCSV, transactionsToCSV } from '@/lib/csv'
import { formatBRL } from '@/lib/money'
import { listCategories, listTransactions } from '@/services/transactions'
import { useAsync } from '@/hooks/useAsync'
import Spinner from '@/components/Spinner'
import ErrorBox from '@/components/ErrorBox'
import TransactionList from '@/components/TransactionList'
import { CategoryChart, Empty, IncomeExpenseChart } from '@/components/charts/charts'
import type { TransactionType } from '@/types'

const MONTH_NAMES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro']

export default function ReportsPage() {
  const now = currentMonth()
  const [year, setYear] = useState(Number(now.slice(0, 4)))
  const [monthFilter, setMonthFilter] = useState(0) // 0 = ano inteiro
  const [type, setType] = useState<TransactionType | ''>('')
  const [categoryId, setCategoryId] = useState('')

  const years = useMemo(() => {
    const y = Number(now.slice(0, 4))
    return Array.from({ length: 6 }, (_, i) => y - i)
  }, [now])

  const { data, error, loading, reload } = useAsync(async () => {
    const from = monthFilter ? monthRange(`${year}-${String(monthFilter).padStart(2, '0')}`).from : `${year}-01-01`
    const to = monthFilter ? monthRange(`${year}-${String(monthFilter).padStart(2, '0')}`).to : `${year}-12-31`
    const [txs, categories] = await Promise.all([listTransactions({ from, to, type, categoryId: categoryId || undefined }), listCategories()])
    return { txs, categories }
  }, [year, monthFilter, type, categoryId])

  const view = useMemo(() => {
    if (!data) return null
    const months = lastMonths(`${year}-12`, 12)
    return {
      sum: summarize(data.txs),
      series: monthlySeries(data.txs, months),
      expenses: byCategory(data.txs, 'expense'),
      incomes: byCategory(data.txs, 'income'),
    }
  }, [data, year])

  const categoryOptions = (data?.categories ?? []).filter((c) => !type || c.type === type)

  function exportCSV() {
    if (!data) return
    const suffix = monthFilter ? `${year}-${String(monthFilter).padStart(2, '0')}` : String(year)
    downloadCSV(`relatorio-financeiro-${suffix}.csv`, transactionsToCSV([...data.txs].reverse()))
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-900">Relatórios</h1>
        <button className="btn-secondary" disabled={!data || data.txs.length === 0} onClick={exportCSV}><Download className="h-4 w-4" /> CSV</button>
      </div>

      <section className="card grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Filtros">
        <div>
          <label className="label" htmlFor="f-year">Ano</label>
          <select id="f-year" className="input" value={year} onChange={(e) => setYear(Number(e.target.value))}>
            {years.map((y) => <option key={y}>{y}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="f-month">Mês</label>
          <select id="f-month" className="input" value={monthFilter} onChange={(e) => setMonthFilter(Number(e.target.value))}>
            <option value={0}>Ano todo</option>
            {MONTH_NAMES.map((n, i) => <option key={n} value={i + 1}>{n}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="f-type">Tipo</label>
          <select id="f-type" className="input" value={type} onChange={(e) => { setType(e.target.value as TransactionType | ''); setCategoryId('') }}>
            <option value="">Todos</option>
            <option value="income">Receitas</option>
            <option value="expense">Despesas</option>
          </select>
        </div>
        <div>
          <label className="label" htmlFor="f-cat">Categoria</label>
          <select id="f-cat" className="input" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
            <option value="">Todas</option>
            {categoryOptions.map((c) => <option key={c.id} value={c.id}>{c.name}{!type ? ` (${c.type === 'income' ? 'receita' : 'despesa'})` : ''}</option>)}
          </select>
        </div>
      </section>

      {loading && !data ? <Spinner /> : error ? <ErrorBox message={error} onRetry={() => void reload()} /> : view && data && (
        <>
          <section className="grid grid-cols-3 gap-2 text-center text-xs sm:text-sm">
            <div className="card !p-3"><p className="text-slate-500">Receitas</p><p className="font-bold text-income-600 tabular-nums">{formatBRL(view.sum.income)}</p></div>
            <div className="card !p-3"><p className="text-slate-500">Despesas</p><p className="font-bold text-expense-600 tabular-nums">{formatBRL(view.sum.expense)}</p></div>
            <div className="card !p-3"><p className="text-slate-500">Resultado</p><p className={`font-bold tabular-nums ${view.sum.result >= 0 ? 'text-income-600' : 'text-expense-600'}`}>{formatBRL(view.sum.result)}</p></div>
          </section>

          {data.txs.length === 0 ? (
            <div className="card"><Empty text="Nenhum lançamento com esses filtros." /></div>
          ) : (
            <>
              {!monthFilter && (
                <section className="card min-w-0">
                  <h2 className="mb-3 font-semibold text-slate-900">Receitas × despesas em {year}</h2>
                  <IncomeExpenseChart data={view.series} />
                </section>
              )}
              <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {type !== 'income' && <div className="card min-w-0"><h2 className="mb-3 font-semibold text-slate-900">Despesas por categoria</h2><CategoryChart data={view.expenses} /></div>}
                {type !== 'expense' && <div className="card min-w-0"><h2 className="mb-3 font-semibold text-slate-900">Receitas por categoria</h2><CategoryChart data={view.incomes} /></div>}
              </section>
              <section className="card">
                <h2 className="mb-1 font-semibold text-slate-900">Lançamentos ({data.txs.length})</h2>
                <TransactionList items={data.txs.slice(0, 100)} />
                {data.txs.length > 100 && <p className="pt-2 text-center text-xs text-slate-500">Mostrando 100 de {data.txs.length}. O CSV contém todos.</p>}
              </section>
            </>
          )}
        </>
      )}
    </div>
  )
}
