import { BarChart3, CalendarDays, LayoutDashboard, PiggyBank, Receipt, Repeat, Tags, type LucideIcon } from 'lucide-react'

export interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  end?: boolean
}

/** Sempre visíveis (menu inferior no celular). */
export const PRIMARY_NAV: NavItem[] = [
  { to: '/', label: 'Início', icon: LayoutDashboard, end: true },
  { to: '/lancamentos', label: 'Lançamentos', icon: Receipt },
  { to: '/mensal', label: 'Mensal', icon: CalendarDays },
  { to: '/orcamentos', label: 'Orçamentos', icon: PiggyBank },
]

/** No celular ficam dentro de "Mais"; no desktop aparecem no menu lateral. */
export const SECONDARY_NAV: NavItem[] = [
  { to: '/relatorios', label: 'Relatórios', icon: BarChart3 },
  { to: '/recorrentes', label: 'Recorrentes', icon: Repeat },
  { to: '/categorias', label: 'Categorias', icon: Tags },
]
