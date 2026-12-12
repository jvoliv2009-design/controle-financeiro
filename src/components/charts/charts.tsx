import type { ReactElement } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { CategoryTotal, MonthPoint } from '@/lib/stats'
import { monthShort } from '@/lib/dates'
import { formatBRL } from '@/lib/money'

const GREEN = '#16a34a'
const RED = '#dc2626'
const NAVY = '#1e3a6e'
const PALETTE = ['#1e3a6e', '#0ea5e9', '#16a34a', '#f59e0b', '#8b5cf6', '#ec4899', '#14b8a6', '#64748b', '#f97316']

const axisCompact = (cents: number) => {
  const v = cents / 100
  return Math.abs(v) >= 1000 ? `${(v / 1000).toFixed(1).replace('.', ',')}k` : String(Math.round(v))
}
const tooltipMoney = (v: unknown) => formatBRL(Number(v))

function Frame({ children, height = 260 }: { children: ReactElement; height?: number }) {
  return (
    <div className="w-full min-w-0" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer>
    </div>
  )
}

export function Empty({ text = 'Sem dados para exibir no período.' }: { text?: string }) {
  return <p className="flex h-40 items-center justify-center text-center text-sm text-slate-500">{text}</p>
}

/** Receitas versus despesas por mês (também serve para "comparação entre meses"). */
export function IncomeExpenseChart({ data }: { data: MonthPoint[] }) {
  const rows = data.map((d) => ({ name: monthShort(d.month), Receitas: d.income, Despesas: d.expense }))
  return (
    <Frame>
      <BarChart data={rows} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
        <XAxis dataKey="name" tick={{ fontSize: 12 }} tickLine={false} />
        <YAxis tickFormatter={axisCompact} tick={{ fontSize: 12 }} tickLine={false} axisLine={false} width={44} />
        <Tooltip formatter={tooltipMoney} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Bar dataKey="Receitas" fill={GREEN} radius={[4, 4, 0, 0]} />
        <Bar dataKey="Despesas" fill={RED} radius={[4, 4, 0, 0]} />
      </BarChart>
    </Frame>
  )
}

export function BalanceChart({ data }: { data: MonthPoint[] }) {
  const rows = data.map((d) => ({ name: monthShort(d.month), Saldo: d.balance }))
  return (
    <Frame>
      <LineChart data={rows} margin={{ top: 8, right: 12, left: -8, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
        <XAxis dataKey="name" tick={{ fontSize: 12 }} tickLine={false} />
        <YAxis tickFormatter={axisCompact} tick={{ fontSize: 12 }} tickLine={false} axisLine={false} width={44} />
        <Tooltip formatter={tooltipMoney} />
        <Line type="monotone" dataKey="Saldo" stroke={NAVY} strokeWidth={2.5} dot={{ r: 3 }} />
      </LineChart>
    </Frame>
  )
}

export function CategoryChart({ data }: { data: CategoryTotal[] }) {
  if (data.length === 0) return <Empty />
  return (
    <div>
      <Frame height={220}>
        <PieChart>
          <Pie data={data} dataKey="total" nameKey="name" innerRadius="55%" outerRadius="85%" paddingAngle={2}>
            {data.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
          </Pie>
          <Tooltip formatter={tooltipMoney} />
        </PieChart>
      </Frame>
      <ul className="mt-2 space-y-1.5">
        {data.map((c, i) => (
          <li key={c.name} className="flex items-center gap-2 text-sm">
            <span className="h-3 w-3 shrink-0 rounded-sm" style={{ background: PALETTE[i % PALETTE.length] }} />
            <span className="min-w-0 flex-1 truncate text-slate-700">{c.name}</span>
            <span className="shrink-0 text-xs text-slate-500">{(c.share * 100).toFixed(0)}%</span>
            <span className="w-24 shrink-0 text-right font-medium tabular-nums">{formatBRL(c.total)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
