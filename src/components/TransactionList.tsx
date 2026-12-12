import { Pencil, Trash2 } from 'lucide-react'
import type { Transaction } from '@/types'
import { formatBRL } from '@/lib/money'
import { formatDateBR } from '@/lib/dates'

interface Props {
  items: Transaction[]
  onEdit?: (t: Transaction) => void
  onDelete?: (t: Transaction) => void
  emptyText?: string
}

export default function TransactionList({ items, onEdit, onDelete, emptyText = 'Nenhum lançamento encontrado.' }: Props) {
  if (items.length === 0) return <p className="py-8 text-center text-sm text-slate-500">{emptyText}</p>

  return (
    <ul className="divide-y divide-slate-100">
      {items.map((t) => {
        const income = t.type === 'income'
        return (
          <li key={t.id} className="flex items-center gap-3 py-3">
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium text-slate-900">{t.description}</p>
              <p className="truncate text-xs text-slate-500">
                {formatDateBR(t.occurred_on)} · {t.category?.name ?? 'Sem categoria'}
                {t.expense_kind ? ` · ${t.expense_kind === 'fixed' ? 'Fixa' : 'Variável'}` : ''}
                {t.payment_method ? ` · ${t.payment_method}` : ''}
                {t.recurring_id ? ' · Recorrente' : ''}
              </p>
            </div>
            <span className={`shrink-0 text-sm font-semibold tabular-nums ${income ? 'text-income-600' : 'text-expense-600'}`}>
              {income ? '+' : '−'} {formatBRL(t.amount_cents)}
            </span>
            {(onEdit || onDelete) && (
              <div className="flex shrink-0">
                {onEdit && (
                  <button className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100" aria-label={`Editar ${t.description}`} onClick={() => onEdit(t)}>
                    <Pencil className="h-4 w-4" />
                  </button>
                )}
                {onDelete && (
                  <button className="flex h-11 w-11 items-center justify-center rounded-xl text-expense-600 hover:bg-expense-50" aria-label={`Excluir ${t.description}`} onClick={() => onDelete(t)}>
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            )}
          </li>
        )
      })}
    </ul>
  )
}
