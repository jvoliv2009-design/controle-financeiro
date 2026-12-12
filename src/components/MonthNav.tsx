import { ChevronLeft, ChevronRight } from 'lucide-react'
import { addMonths, monthLong, type MonthKey } from '@/lib/dates'

export default function MonthNav({ month, onChange }: { month: MonthKey; onChange: (m: MonthKey) => void }) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-1.5">
      <button className="flex h-11 w-11 items-center justify-center rounded-xl hover:bg-slate-100" aria-label="Mês anterior" onClick={() => onChange(addMonths(month, -1))}>
        <ChevronLeft className="h-5 w-5" />
      </button>
      <span className="text-center text-sm font-semibold capitalize text-slate-900">{monthLong(month)}</span>
      <button className="flex h-11 w-11 items-center justify-center rounded-xl hover:bg-slate-100" aria-label="Próximo mês" onClick={() => onChange(addMonths(month, 1))}>
        <ChevronRight className="h-5 w-5" />
      </button>
    </div>
  )
}
