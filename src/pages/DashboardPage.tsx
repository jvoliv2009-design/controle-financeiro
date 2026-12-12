import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDownCircle, ArrowUpCircle, Hash, Plus, Scale, Wallet } from 'lucide-react'
import { currentMonth, addMonths, lastMonths, monthLong, monthOf, monthRange } from '@/lib/dates'
import { byCategory, monthlySeries, percentChange, summarize } from '@/lib/stats'
import { getBalanceCents, listCategories, listTransactions } from '@/services/transactions'
import { useAsync } from '@/hooks/useAsync'
import { useTransactionEditor } from '@/hooks/useTransactionEditor'
import StatCard from '@/components/StatCard'
import Spinner from '@/components/Spinner'
import ErrorBox from '@/components/ErrorBox'
import TransactionList from '@/components/TransactionList'
import { BalanceChart, CategoryChart, IncomeExpenseChart } from '@/components/charts/charts'

export default function DashboardPage() {
  const month = currentMonth()
  const months = useMemo(() => lastMonths(month, 6), [month])

  const { data, error, loading, reload } = useAsync(async () => {
    const [txs, balance, categories] = await Promise.all([
      listTransactions({ from: monthRange(months[0]).from }),
      getBalanceCents(),
      listCategories(),
    ])
    return { txs, balance, categories }
  }, [month])

  const editor = useTransactionEditor(data?.categories ?? [], () => void reload())

  const view = useMemo(() => {
    if (!data) return null
    const thisMonth = data.txs.filter((t) => monthOf(t.occurred_on) === month)
    const prevMonth = data.txs.filter((t) => monthOf(t.occurred_on) === addMonths(month, -1))
    const cur = summarize(thisMonth)
    const prev = summarize(prevMonth)
    // saldo no início da janela = saldo atual − resultado dos meses da janela
    const windowResult = summarize(data.txs).result
    const series = monthlySeries(data.txs, months, data.balance - windowResult)
    return { cur, prev, series, expensesByCat: byCategory(thisMonth, 'expense'), recent: thisMonth.slice(0, 5), hasPrev: prevMonth.length > 0 }
  }, [data, month, months])

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Início</h1>
          <p className="text-sm capitalize text-slate-500">{monthLong(month)}</p>
        </div>
        <button className="btn-primary" onClick={() => editor.create('expense')}><Plus className="h-4 w-4" /> Novo</button>
      </div>

      {loading && !data ? <Spinner /> : error ? <ErrorBox message={error} onRetry={() => void reload()} /> : data && view && (
        <>
          <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <StatCard label="Saldo atual" cents={data.balance} icon={Wallet} />
            <StatCard label="Receitas do mês" cents={view.cur.income} icon={ArrowUpCircle} tone="income" change={view.hasPrev ? percentChange(view.cur.income, view.prev.income) : null} />
            <StatCard label="Despesas do mês" cents={view.cur.expense} icon={ArrowDownCircle} tone="expense" change={view.hasPrev ? percentChange(view.cur.expense, view.prev.expense) : null} invertChange />
            <StatCard label="Resultado do mês" cents={view.cur.result} icon={Scale} tone={view.cur.result >= 0 ? 'income' : 'expense'} change={view.hasPrev ? percentChange(view.cur.result, view.prev.result) : null} />
            <StatCard label="Lançamentos no mês" value={String(view.cur.count)} icon={Hash} />
          </section>

          {data.txs.length === 0 && data.balance === 0 ? (
            <div className="card text-center">
              <p className="font-semibold text-slate-900">Você ainda não tem lançamentos</p>
              <p className="mt-1 text-sm text-slate-500">Registre sua primeira receita ou despesa para ver os gráficos.</p>
              <button className="btn-primary mt-4" onClick={() => editor.create('income')}><Plus className="h-4 w-4" /> Adicionar lançamento</button>
            </div>
          ) : (
            <>
              <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div className="card min-w-0">
                  <h2 className="mb-3 font-semibold text-slate-900">Receitas × despesas (6 meses)</h2>
                  <IncomeExpenseChart data={view.series} />
                </div>
                <div className="card min-w-0">
                  <h2 className="mb-3 font-semibold text-slate-900">Evolução do saldo</h2>
                  <BalanceChart data={view.series} />
                </div>
              </section>
              <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div className="card min-w-0">
                  <h2 className="mb-3 font-semibold text-slate-900">Despesas por categoria (mês)</h2>
                  <CategoryChart data={view.expensesByCat} />
                </div>
                <div className="card min-w-0">
                  <div className="mb-1 flex items-center justify-between">
                    <h2 className="font-semibold text-slate-900">Últimos lançamentos</h2>
                    <Link to="/lancamentos" className="text-sm font-medium text-brand-600 hover:underline">Ver todos</Link>
                  </div>
                  <TransactionList items={view.recent} onEdit={editor.edit} onDelete={editor.remove} emptyText="Nada lançado neste mês." />
                </div>
              </section>
            </>
          )}
        </>
      )}
      {editor.modal}
    </div>
  )
}
