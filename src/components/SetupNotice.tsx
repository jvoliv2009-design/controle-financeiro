import { KeyRound } from 'lucide-react'

export default function SetupNotice() {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl items-center px-4">
      <div className="card w-full">
        <KeyRound className="mb-3 h-8 w-8 text-brand-600" />
        <h1 className="text-xl font-bold text-slate-900">Configuração do Supabase pendente</h1>
        <p className="mt-2 text-slate-600">
          Crie o arquivo <code className="rounded bg-slate-100 px-1">.env.local</code> na raiz do projeto com as variáveis abaixo e reinicie o{' '}
          <code className="rounded bg-slate-100 px-1">npm run dev</code>:
        </p>
        <pre className="mt-3 overflow-x-auto rounded-xl bg-slate-900 p-3 text-xs text-slate-100">
{`VITE_SUPABASE_URL=https://SEU-PROJETO.supabase.co
VITE_SUPABASE_ANON_KEY=sua-chave-anon`}
        </pre>
        <p className="mt-3 text-sm text-slate-500">Passo a passo completo no README.md.</p>
      </div>
    </main>
  )
}
