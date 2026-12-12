import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { LogOut, Menu, Wallet } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { syncRecurring } from '@/services/recurring'
import { PRIMARY_NAV, SECONDARY_NAV } from './navigation'
import Spinner from './Spinner'

const SIDEBAR_NAV = [...PRIMARY_NAV, ...SECONDARY_NAV]
const MORE_PATHS = ['/mais', ...SECONDARY_NAV.map((n) => n.to)]

export default function AppLayout() {
  const { user, signOut } = useAuth()
  const { pathname } = useLocation()
  const [ready, setReady] = useState(false)

  // Cria os lançamentos recorrentes que venceram. Se falhar (ex.: migração 003 ainda não aplicada), o app segue normalmente.
  useEffect(() => {
    let alive = true
    syncRecurring()
      .catch(() => 0)
      .finally(() => alive && setReady(true))
    return () => {
      alive = false
    }
  }, [user?.id])

  const moreActive = MORE_PATHS.includes(pathname)

  return (
    <div className="min-h-screen md:flex">
      {/* Menu lateral (desktop/tablet) */}
      <aside className="hidden w-60 shrink-0 flex-col border-r border-slate-200 bg-white p-4 md:flex">
        <div className="mb-8 flex items-center gap-2 px-2 text-lg font-bold text-brand-700">
          <Wallet className="h-6 w-6" /> Finanças
        </div>
        <nav className="flex flex-col gap-1" aria-label="Principal">
          {SIDEBAR_NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex min-h-[44px] items-center gap-3 rounded-xl px-3 text-sm font-medium transition ${
                  isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100'
                }`
              }
            >
              <Icon className="h-5 w-5" /> {label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto border-t border-slate-200 pt-4">
          <p className="truncate px-2 text-xs text-slate-500">{user?.email}</p>
          <button className="btn-secondary mt-2 w-full" onClick={() => void signOut()}>
            <LogOut className="h-4 w-4" /> Sair
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Cabeçalho (mobile) */}
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur md:hidden">
          <div className="flex items-center gap-2 font-bold text-brand-700">
            <Wallet className="h-5 w-5" /> Finanças
          </div>
          <button className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100" aria-label="Sair" onClick={() => void signOut()}>
            <LogOut className="h-5 w-5" />
          </button>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-5 pb-28 sm:px-6 md:pb-8">
          {ready ? <Outlet /> : <Spinner />}
        </main>

        {/* Navegação inferior (mobile): 4 principais + "Mais" */}
        <nav
          className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-slate-200 bg-white md:hidden"
          style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
          aria-label="Principal"
        >
          {PRIMARY_NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
                  isActive ? 'text-brand-700' : 'text-slate-500'
                }`
              }
            >
              <Icon className="h-5 w-5" /> {label}
            </NavLink>
          ))}
          <Link
            to="/mais"
            className={`flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${moreActive ? 'text-brand-700' : 'text-slate-500'}`}
          >
            <Menu className="h-5 w-5" /> Mais
          </Link>
        </nav>
      </div>
    </div>
  )
}
