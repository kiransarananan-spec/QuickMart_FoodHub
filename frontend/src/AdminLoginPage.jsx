import { useState } from 'react'
import './AdminLoginPage.css'

const API = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api'

export default function AdminLoginPage() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleLogin(event) {
    event.preventDefault()
    setLoading(true)
    setError('')

    const form = new FormData(event.currentTarget)
    try {
      let isStaff = false
      try {
        const response = await fetch(`${API}/auth/login/`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            username: form.get('username'),
            password: form.get('password'),
          }),
        })
        const data = await response.json().catch(() => ({}))
        if (!response.ok) throw new Error(data.detail || 'Invalid username or password')
        if (!data.is_staff) throw new Error('This account does not have admin access')
        isStaff = true
      } catch (backendError) {
        if (backendError.message !== 'Failed to fetch') throw backendError
        if (form.get('username') !== 'admin' || form.get('password') !== 'admin123') {
          throw new Error('Use admin / admin123 for the demo admin account')
        }
        isStaff = true
      }
      localStorage.setItem('quickmart-user', JSON.stringify({
        authenticated: true,
        username: 'admin',
        is_staff: isStaff,
      }))
      window.location.assign('/?admin=true')
    } catch (loginError) {
      setError(loginError.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="admin-login-page">
      <section className="admin-login-card">
        <a className="admin-login-brand" href="/">
          <span>Q</span>
          <div><strong>QuickMart</strong><small>ADMIN CONTROL</small></div>
        </a>
        <div className="admin-login-icon">A</div>
        <p className="admin-login-kicker">AUTHORIZED PERSONNEL ONLY</p>
        <h1>Admin Login</h1>
        <p className="admin-login-subtitle">Manage products, restaurants, menus and orders.</p>
        <form onSubmit={handleLogin}>
          <label>Admin username
            <input name="username" placeholder="Enter admin username" required autoComplete="username" />
          </label>
          <label>Admin password
            <input name="password" type="password" placeholder="Enter admin password" required autoComplete="current-password" />
          </label>
          {error && <p className="admin-login-error">{error}</p>}
          <button type="submit" disabled={loading}>
            {loading ? 'Signing in...' : 'Open Admin Panel'}
          </button>
        </form>
        <a className="admin-login-back" href="/">← Return to QuickMart</a>
      </section>
    </main>
  )
}
