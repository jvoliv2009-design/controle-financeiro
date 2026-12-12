import { Loader2 } from 'lucide-react'

export default function Spinner({ fullScreen = false }: { fullScreen?: boolean }) {
  return (
    <div className={fullScreen ? 'flex min-h-screen items-center justify-center' : 'flex justify-center py-10'} role="status" aria-label="Carregando">
      <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
    </div>
  )
}
