import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthShell from '@/components/AuthShell'
import { useAuth } from '@/contexts/AuthContext'

export default function RegisterPage() {
  const { signUp } = useAuth()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    if (name.trim().length < 2) return setError('Informe seu nome.')
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError('Informe um e-mail válido.')
    if (password.length < 8) return setError('A senha deve ter pelo menos 8 caracteres.')
    if (password !== confirm) return setError('As senhas não conferem.')
    setBusy(true)
    try {
      const { needsEmailConfirmation } = await signUp(name.trim(), email.trim(), password)
      if (needsEmailConfirmation) setNotice('Enviamos um link de confirmação para o seu e-mail. Confirme para entrar.')
      else navigate('/', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao cadastrar.')
    } finally {
      setBusy(false)
    }
  }

  if (notice)
    return (
      <AuthShell title="Quase lá!">
        <p className="text-slate-600">{notice}</p>
        <Link to="/entrar" className="btn-primary mt-4 w-full">Ir para o login</Link>
      </AuthShell>
    )

  return (
    <AuthShell title="Criar conta" subtitle="Comece a organizar suas finanças.">
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <div>
          <label className="label" htmlFor="name">Nome</label>
          <input id="name" autoComplete="name" className="input" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="email">E-mail</label>
          <input id="email" type="email" autoComplete="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="password">Senha (mín. 8 caracteres)</label>
          <input id="password" type="password" autoComplete="new-password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="confirm">Confirmar senha</label>
          <input id="confirm" type="password" autoComplete="new-password" className="input" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        </div>
        {error && <p role="alert" className="error-text">{error}</p>}
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Criando…' : 'Criar conta'}</button>
      </form>
      <p className="mt-4 text-center text-sm text-slate-500">Já tem conta? <Link to="/entrar" className="font-semibold text-brand-600 hover:underline">Entrar</Link></p>
    </AuthShell>
  )
}
