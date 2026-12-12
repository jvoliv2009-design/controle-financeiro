import { Link } from 'react-router-dom'
import { ChevronRight, LogOut } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { SECONDARY_NAV } from '@/components/navigation'

/** Tela "Mais" do menu inferior (celular). */
export default function MorePage() {
  const { user, signOut } = useAuth()
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-slate-900">Mais</h1>
      <nav className="card !p-0" aria-label="Mais opções">
        <ul className="divide-y divide-slate-100">
          {SECONDARY_NAV.map(({ to, label, icon: Icon }) => (
            <li key={to}>
              <Link to={to} className="flex min-h-[56px] items-center gap-3 px-4 text-slate-800 hover:bg-slate-50">
                <Icon className="h-5 w-5 text-brand-600" />
                <span className="flex-1 font-medium">{label}</span>
                <ChevronRight className="h-4 w-4 text-slate-400" />
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className="card">
        <p className="truncate text-sm text-slate-500">{user?.email}</p>
        <button className="btn-secondary mt-3 w-full" onClick={() => void signOut()}><LogOut className="h-4 w-4" /> Sair</button>
      </div>
    </div>
  )
}
