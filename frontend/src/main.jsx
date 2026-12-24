import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import LoginPage from './LoginPage.jsx'
import AdminLoginPage from './AdminLoginPage.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {window.location.pathname === '/login'
      ? <LoginPage />
      : window.location.pathname === '/admin-login'
        ? <AdminLoginPage />
        : <App />}
  </StrictMode>,
)
