import { Navigate, Route, Routes } from 'react-router-dom'
import { isSupabaseConfigured } from '@/lib/supabase'
import { ProtectedRoute, PublicOnlyRoute } from '@/components/RouteGuards'
import AppLayout from '@/components/AppLayout'
import SetupNotice from '@/components/SetupNotice'
import LoginPage from '@/pages/LoginPage'
import RegisterPage from '@/pages/RegisterPage'
import ForgotPasswordPage from '@/pages/ForgotPasswordPage'
import ResetPasswordPage from '@/pages/ResetPasswordPage'
import DashboardPage from '@/pages/DashboardPage'
import TransactionsPage from '@/pages/TransactionsPage'
import MonthlyPage from '@/pages/MonthlyPage'
import ReportsPage from '@/pages/ReportsPage'
import BudgetsPage from '@/pages/BudgetsPage'
import RecurringPage from '@/pages/RecurringPage'
import CategoriesPage from '@/pages/CategoriesPage'
import MorePage from '@/pages/MorePage'

export default function App() {
  if (!isSupabaseConfigured) return <SetupNotice />

  return (
    <Routes>
      <Route element={<PublicOnlyRoute />}>
        <Route path="/entrar" element={<LoginPage />} />
        <Route path="/cadastro" element={<RegisterPage />} />
        <Route path="/esqueci-senha" element={<ForgotPasswordPage />} />
      </Route>
      <Route path="/redefinir-senha" element={<ResetPasswordPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/lancamentos" element={<TransactionsPage />} />
          <Route path="/mensal" element={<MonthlyPage />} />
          <Route path="/relatorios" element={<ReportsPage />} />
          <Route path="/orcamentos" element={<BudgetsPage />} />
          <Route path="/recorrentes" element={<RecurringPage />} />
          <Route path="/categorias" element={<CategoriesPage />} />
          <Route path="/mais" element={<MorePage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
