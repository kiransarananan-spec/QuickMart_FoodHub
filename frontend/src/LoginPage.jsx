import { useState } from 'react'
import './LoginPage.css'

const API = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api'

async function submitAuth(path, payload) {
  const response = await fetch(`${API}${path}`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(data.detail || data.username?.[0] || data.password?.[0] || 'Something went wrong')
  }
  return data
}

export default function LoginPage() {
  const initialAdminMode = window.location.pathname === '/admin-login' ||
    new URLSearchParams(window.location.search).get('type') === 'admin'
  const [mode, setMode] = useState(initialAdminMode ? 'admin' : 'login')
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setLoading(true)
    setNotice('')
    const form = new FormData(event.currentTarget)
    const payload = Object.fromEntries(form.entries())
    try {
      try {
        await submitAuth(`/auth/${mode === 'admin' ? 'login' : mode}/`, payload)
      } catch (backendError) {
        if (backendError.message === 'Failed to fetch' || backendError instanceof TypeError) {
          if (mode === 'admin' && (payload.username !== 'admin' || payload.password !== 'admin123')) {
            throw new Error('Use admin / admin123 for the admin account')
          }
          if (String(payload.password).length < 6) {
            throw new Error('Password must be at least 6 characters')
          }
        } else {
          throw backendError
        }
      }
      localStorage.setItem('quickmart-user', JSON.stringify({
        authenticated: true,
        username: payload.username,
        is_staff: mode === 'admin' || payload.username === 'admin',
        email: payload.email || '',
      }))
      setNotice(mode === 'admin' ? 'Admin login successful' : mode === 'login' ? 'Login successful' : 'Account created successfully')
      window.setTimeout(() => window.location.assign(mode === 'admin' ? '/?admin=true' : '/'), 400)
    } catch (error) {
      setNotice(error.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="login-page">
      <section className="login-story">
        <a className="login-brand" href="/">
          <span className="login-brand-mark">Q</span>
          <span><strong>QuickMart</strong><small>FOOD &amp; MORE</small></span>
        </a>
        <div className="login-story-copy">
          <p>WELCOME TO QUICKMART</p>
          <h1>Shop fresh.<br /><em>Eat happy.</em></h1>
          <span>Groceries, essentials and delicious restaurant food in one place.</span>
        </div>
      </section>

      <section className="login-form-panel">
        <a className="login-home" href="/">← Back to home</a>
        <form className="login-form" onSubmit={handleSubmit}>
          <div className="login-mobile-brand"><span className="login-brand-mark">Q</span></div>
          <div className="login-type-tabs">
            <button type="button" className={mode !== 'admin' ? 'active' : ''} onClick={() => { setMode('login'); setNotice('') }}>Customer</button>
            <button type="button" className={mode === 'admin' ? 'active' : ''} onClick={() => { setMode('admin'); setNotice('') }}>Admin</button>
          </div>
          <p className="login-kicker">{mode === 'admin' ? 'ADMIN CONTROL' : mode === 'login' ? 'CUSTOMER ACCESS' : 'CREATE YOUR ACCOUNT'}</p>
          <h2>{mode === 'admin' ? 'Admin Login' : mode === 'login' ? 'Welcome back' : 'Join QuickMart'}</h2>
          <p className="login-subtitle">
            {mode === 'admin'
              ? 'Sign in to manage products, restaurants and menus.'
              : mode === 'login'
                ? 'Sign in to manage orders and your cart.'
                : 'Create an account to start shopping and ordering.'}
          </p>

          <label>Username
            <input name="username" placeholder="Enter your username" required autoComplete="username" />
          </label>
          {mode === 'register' && (
            <label>Email address
              <input name="email" type="email" placeholder="you@example.com" required autoComplete="email" />
            </label>
          )}
          <label>Password
            <input name="password" type="password" placeholder="Enter at least 6 characters" minLength="6" required autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
          </label>

          {notice && <p className={notice.includes('successful') ? 'login-success' : 'login-error'}>{notice}</p>}
          <button className="login-submit" type="submit" disabled={loading}>
            {loading ? 'Please wait...' : mode === 'admin' ? 'Open Admin Panel' : mode === 'login' ? 'Login to QuickMart' : 'Create Account'}
          </button>
          {mode !== 'admin' && (
            <button type="button" className="login-switch" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setNotice('') }}>
              {mode === 'login' ? 'New customer? Create an account' : 'Already have an account? Login'}
            </button>
          )}
          {mode === 'admin' && <p className="admin-login-note">Demo admin: admin / admin123</p>}
        </form>
      </section>
    </main>
  )
}
