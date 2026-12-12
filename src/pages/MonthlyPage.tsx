import { useMemo, useState } from 'react'
import { currentMonth, addMonths, lastMonths, monthLong, monthOf, monthRange, monthShort, type MonthKey } from '@/lib/dates'
import { byCategory, monthlySeries, percentChange, summarize } from '@/lib/stats'
import { formatBRL } from '@/lib/money'
import { getBalanceCents, listTransactions } from '@/services/transactions'
import { useAsync } from '@/hooks/useAsync'
import MonthNav from '@/components/MonthNav'
import StatCard from '@/components/StatCard'
import Spinner from '@/components/Spinner'
import ErrorBox from '@/components/ErrorBox'
import { ArrowDownCircle, ArrowUpCircle, Scale, Wallet } from 'lucide-react'
import { CategoryChart, IncomeExpenseChart } from '@/components/charts/charts'

const HISTORY = 12

export default function MonthlyPage() {
  const [month, setMonth] = useState<MonthKey>(currentMonth())
  const months = useMemo(() => lastMonths(month, HISTORY), [month])

  const { data, error, loading, reload } = useAsync(async () => {
    const [txs, balance] = await Promise.all([
      // Sem limite superior: o saldo final do mês depende de tudo que veio depois dele.
      listTransactions({ from: monthRange(months[0]).from }),
      getBalanceCents(),
    ])
    return { txs, balance }
  }, [month])

  const view = useMemo(() => {
    if (!data) return null
    const inMonth = data.txs.filter((t) => monthOf(t.occurred_on) === month)
    const prevTxs = data.txs.filter((t) => monthOf(t.occurred_on) === addMonths(month, -1))
    const cur = summarize(inMonth)
    const prev = summarize(prevTxs)
    // saldo ao fim do mês consultado = saldo atual − resultado de tudo que veio depois dele
    const after = summarize(data.txs.filter((t) => monthOf(t.occurred_on) > month)).result
    const closing = data.balance - after
    const windowTxs = data.txs.filter((t) => monthOf(t.occurred_on) <= month)
    const opening = closing - summarize(windowTxs).result
    const history = monthlySeries(windowTxs, months, opening)
    return { cur, prev, closing, history, topExpenses: byCategory(inMonth, 'expense'), incomes: byCategory(inMonth, 'income'), hasPrev: prevTxs.length > 0 }
  }, [data, month, months])

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-slate-900">Controle mensal</h1>
      <MonthNav month={month} onChange={setMonth} />

      {loading && !data ? <Spinner /> : error ? <ErrorBox message={error} onRetry={() => void reload()} /> : view && (
        <>
          <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Receitas" cents={view.cur.income} icon={ArrowUpCircle} tone="income" change={view.hasPrev ? percentChange(view.cur.income, view.prev.income) : null} />
            <StatCard label="Despesas" cents={view.cur.expense} icon={ArrowDownCircle} tone="expense" change={view.hasPrev ? percentChange(view.cur.expense, view.prev.expense) : null} invertChange />
            <StatCard label="Resultado" cents={view.cur.result} icon={Scale} tone={view.cur.result >= 0 ? 'income' : 'expense'} />
            <StatCard label="Saldo final do mês" cents={view.closing} icon={Wallet} />
          </section>

          <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="card min-w-0">
              <h2 className="mb-3 font-semibold text-slate-900">Maiores gastos do mês</h2>
              <CategoryChart data={view.topExpenses} />
            </div>
            <div className="card min-w-0">
              <h2 className="mb-3 font-semibold text-slate-900">Receitas por categoria</h2>
              <CategoryChart data={view.incomes} />
            </div>
          </section>

          <section className="card min-w-0">
            <h2 className="mb-3 font-semibold text-slate-900">Comparativo dos últimos {HISTORY} meses</h2>
            <IncomeExpenseChart data={view.history} />
          </section>

          <section className="card min-w-0">
            <h2 className="mb-3 font-semibold text-slate-900">Histórico</h2>
            <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
              <table className="w-full min-w-[480px] text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-xs text-slate-500">
                    <th className="py-2 font-medium">Mês</th>
                    <th className="py-2 text-right font-medium">Receitas</th>
                    <th className="py-2 text-right font-medium">Despesas</th>
                    <th className="py-2 text-right font-medium">Resultado</th>
                    <th className="py-2 text-right font-medium">Saldo</th>
                  </tr>
                </thead>
                <tbody>
                  {[...view.history].reverse().map((p) => (
                    <tr key={p.month} className={`border-b border-slate-100 ${p.month === month ? 'bg-brand-50' : ''}`}>
                      <td className="py-2 font-medium capitalize">
                        <button className="hover:underline" onClick={() => setMonth(p.month)} title={monthLong(p.month)}>{monthShort(p.month)}</button>
                      </td>
                      <td className="py-2 text-right tabular-nums text-income-600">{formatBRL(p.income)}</td>
                      <td className="py-2 text-right tabular-nums text-expense-600">{formatBRL(p.expense)}</td>
                      <td className={`py-2 text-right tabular-nums ${p.result >= 0 ? 'text-income-600' : 'text-expense-600'}`}>{formatBRL(p.result)}</td>
                      <td className="py-2 text-right tabular-nums">{formatBRL(p.balance)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  )
}
