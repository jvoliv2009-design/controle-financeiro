import type { LucideIcon } from 'lucide-react'
import { ArrowDownRight, ArrowUpRight } from 'lucide-react'
import { formatBRL } from '@/lib/money'

type Tone = 'neutral' | 'income' | 'expense'

interface Props {
  label: string
  cents?: number
  value?: string
  icon: LucideIcon
  tone?: Tone
  /** variação % em relação ao mês anterior; null = sem base de comparação */
  change?: number | null
  /** true quando subir é ruim (ex.: despesas) */
  invertChange?: boolean
}

const TONE: Record<Tone, string> = {
  neutral: 'bg-brand-50 text-brand-700',
  income: 'bg-income-50 text-income-700',
  expense: 'bg-expense-50 text-expense-700',
}

export default function StatCard({ label, cents, value, icon: Icon, tone = 'neutral', change, invertChange }: Props) {
  const amountColor = cents !== undefined && tone === 'neutral' ? (cents < 0 ? 'text-expense-600' : 'text-slate-900') : tone === 'income' ? 'text-income-600' : tone === 'expense' ? 'text-expense-600' : 'text-slate-900'
  const good = change !== undefined && change !== null ? (invertChange ? change <= 0 : change >= 0) : true

  return (
    <div className="card min-w-0">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium text-slate-500">{label}</span>
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${TONE[tone]}`}>
          <Icon className="h-5 w-5" />
        </span>
      </div>
      <p className={`mt-2 truncate text-2xl font-bold tabular-nums ${amountColor}`}>{value ?? formatBRL(cents ?? 0)}</p>
      {change !== undefined && (
        <p className={`mt-1 flex items-center gap-1 text-xs font-medium ${change === null ? 'text-slate-400' : good ? 'text-income-600' : 'text-expense-600'}`}>
          {change === null ? (
            'Sem dados no mês anterior'
          ) : (
            <>
              {change >= 0 ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}
              {Math.abs(change).toFixed(1).replace('.', ',')}% vs. mês anterior
            </>
          )}
        </p>
      )}
    </div>
  )
}
