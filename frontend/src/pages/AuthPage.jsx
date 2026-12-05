import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

export default function AuthPage({ mode }) {
  const isRegister = mode === 'register'
  const { login, register } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from || '/'

  const [form, setForm] = useState({ name: '', email: '', password: '', college: '', location: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const set = (field) => (event) => setForm((f) => ({ ...f, [field]: event.target.value }))

  async function submit(event) {
    event.preventDefault()
    setError('')
    if (isRegister && form.password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    setBusy(true)
    try {
      const user = isRegister ? await register(form) : await login(form.email, form.password)
      toast.success(isRegister ? `Welcome to ReUseHub, ${user.name}!` : `Welcome back, ${user.name}!`)
      navigate(from, { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="container section">
      <div className="auth-card">
        <h1>{isRegister ? 'Create your account' : 'Welcome back'}</h1>
        <p className="muted">{isRegister ? 'Join your local reuse community.' : 'Log in to list items and send requests.'}</p>

        <form className="form" onSubmit={submit}>
          {isRegister && (
            <>
              <label>Full name
                <input className="input" value={form.name} onChange={set('name')} required autoComplete="name" />
              </label>
              <label>College (optional)
                <input className="input" value={form.college} onChange={set('college')} autoComplete="organization" />
              </label>
              <label>Your locality / city
                <input className="input" value={form.location} onChange={set('location')} placeholder="e.g. Koramangala, Bengaluru" />
              </label>
            </>
          )}
          <label>Email
            <input className="input" type="email" value={form.email} onChange={set('email')} required autoComplete="email" />
          </label>
          <label>Password
            <input
              className="input"
              type="password"
              value={form.password}
              onChange={set('password')}
              required
              minLength={isRegister ? 8 : undefined}
              autoComplete={isRegister ? 'new-password' : 'current-password'}
            />
          </label>
          {error && <p className="error-text">{error}</p>}
          <button className="btn btn-primary btn-lg" disabled={busy}>
            {busy ? 'Please wait...' : isRegister ? 'Sign up' : 'Log in'}
          </button>
        </form>

        <p className="muted center">
          {isRegister ? 'Already have an account? ' : 'New here? '}
          <Link to={isRegister ? '/login' : '/register'} state={location.state}>
            {isRegister ? 'Log in' : 'Create an account'}
          </Link>
        </p>
      </div>
    </div>
  )
}
