import { useEffect, useState } from 'react'
import { getMe, logout } from './api/auth.api.js'
import AdminDashboardPage from './pages/admin/AdminDashboardPage.jsx'
import LoginPage from './pages/auth/LoginPage.jsx'
import ProfilePage from './pages/profile/ProfilePage.jsx'
import Releases from './pages/Releases.jsx'
import Devices from './pages/Devices.jsx'
import DashboardLayout from './components/layout/DashboardLayout.jsx'
import './App.css'

export default function App() {
  const [user, setUser] = useState()
  const [view, setView] = useState('')
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    function expire() {
      setUser(null)
      setView('')
      setError('')
    }
    window.addEventListener('session-ended', expire)
    getMe().then(data => {
      if (active) setUser(data.user)
    }).catch(() => { if (active) expire() })
    return () => {
      active = false
      window.removeEventListener('session-ended', expire)
    }
  }, [])

  async function handleLogout() {
    try {
      await logout()
      setUser(null)
      setView('')
      setError('')
    } catch {
      setError('Could not sign out. Check your connection and try again.')
    }
  }

  if (user === undefined) return <main className="preload" role="status"><img src="/favicon.svg" width="64" alt="" />Opening Jara Power…</main>
  if (!user) return <LoginPage onLogin={setUser} />

  const current = view || (user.role === 'admin' ? 'Workers' : 'Devices')
  return (
    <DashboardLayout user={user} view={current} onNavigate={setView} onLogout={handleLogout}>
      {error && <p role="alert">{error}</p>}
      {current === 'Workers' && user.role === 'admin' && <AdminDashboardPage />}
      {current === 'Devices' && <Devices user={user} onHistory={() => setView('Releases')} />}
      {current === 'Releases' && <Releases user={user} />}
      {current === 'Profile' && <ProfilePage user={user} onProfileUpdated={setUser} />}
    </DashboardLayout>
  )
}
