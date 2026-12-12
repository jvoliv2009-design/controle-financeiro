import type { Transaction } from '@/types'
import { formatDateBR } from './dates'
import { centsToInput } from './money'

function cell(value: string): string {
  // Neutraliza injeção de fórmulas em planilhas (=, +, -, @) e escapa aspas/;/quebras de linha.
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value
  return /[";\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe
}

/** CSV no padrão brasileiro: separador ";" e decimal ",", com BOM para o Excel. */
export function transactionsToCSV(txs: Transaction[]): string {
  const header = ['Data', 'Tipo', 'Descrição', 'Categoria', 'Valor (R$)', 'Forma', 'Fixa/Variável', 'Observações']
  const rows = txs.map((t) => [
    formatDateBR(t.occurred_on),
    t.type === 'income' ? 'Receita' : 'Despesa',
    t.description,
    t.category?.name ?? '',
    (t.type === 'expense' ? '-' : '') + centsToInput(t.amount_cents),
    t.payment_method ?? '',
    t.expense_kind === 'fixed' ? 'Fixa' : t.expense_kind === 'variable' ? 'Variável' : '',
    t.notes ?? '',
  ])
  return '﻿' + [header, ...rows].map((r) => r.map(cell).join(';')).join('\r\n')
}

export function downloadCSV(filename: string, content: string): void {
  const url = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
