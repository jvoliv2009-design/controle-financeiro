import { AlertCircle } from 'lucide-react'

export default function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border border-expense-600/30 bg-expense-50 p-3 text-sm text-expense-700">
      <AlertCircle className="h-5 w-5 shrink-0" />
      <span className="min-w-0 flex-1 break-words">{message}</span>
      {onRetry && <button className="btn-secondary" onClick={onRetry}>Tentar de novo</button>}
    </div>
  )
}
