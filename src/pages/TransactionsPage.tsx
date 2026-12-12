import { useState } from 'react'
import { Plus } from 'lucide-react'
import { currentMonth, monthRange, type MonthKey } from '@/lib/dates'
import { summarize } from '@/lib/stats'
import { formatBRL } from '@/lib/money'
import { listCategories, listTransactions } from '@/services/transactions'
import { useAsync } from '@/hooks/useAsync'
import { useTransactionEditor } from '@/hooks/useTransactionEditor'
import MonthNav from '@/components/MonthNav'
import Spinner from '@/components/Spinner'
import ErrorBox from '@/components/ErrorBox'
import TransactionList from '@/components/TransactionList'
import type { TransactionType } from '@/types'

export default function TransactionsPage() {
  const [month, setMonth] = useState<MonthKey>(currentMonth())
  const [type, setType] = useState<TransactionType | ''>('')

  const { data, error, loading, reload } = useAsync(async () => {
    const { from, to } = monthRange(month)
    const [txs, categories] = await Promise.all([listTransactions({ from, to, type }), listCategories()])
    return { txs, categories }
  }, [month, type])

  const editor = useTransactionEditor(data?.categories ?? [], () => void reload())
  const sum = data ? summarize(data.txs) : null

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-900">Lançamentos</h1>
        <div className="flex gap-2">
          <button className="btn-secondary text-income-700" onClick={() => editor.create('income')}><Plus className="h-4 w-4" /> Receita</button>
          <button className="btn-primary" onClick={() => editor.create('expense')}><Plus className="h-4 w-4" /> Despesa</button>
        </div>
      </div>

      <MonthNav month={month} onChange={setMonth} />

      <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1" role="group" aria-label="Filtrar por tipo">
        {([['', 'Todos'], ['income', 'Receitas'], ['expense', 'Despesas']] as const).map(([v, l]) => (
          <button key={v} onClick={() => setType(v)} className={`min-h-[44px] rounded-lg text-sm font-semibold ${type === v ? 'bg-white text-brand-700 shadow-sm' : 'text-slate-600'}`}>{l}</button>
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
          <TransactionList items={data.txs} onEdit={editor.edit} onDelete={editor.remove} />
        )}
      </div>
      {editor.modal}
    </div>
  )
}
