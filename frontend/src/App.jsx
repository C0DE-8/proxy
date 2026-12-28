import { useEffect, useState } from 'react'
import { getMe, logout } from './api/auth.api.js'
import AdminDashboardPage from './pages/admin/AdminDashboardPage.jsx'
import LoginPage from './pages/auth/LoginPage.jsx'
import ProfilePage from './pages/profile/ProfilePage.jsx'
import './App.css'

function App() {
  const [status, setStatus] = useState('checking')
  const [view, setView] = useState('dashboard')
  const [user, setUser] = useState(null)

  useEffect(() => {
    getMe()
      .then((data) => {
        setUser(data.user)
        setStatus('signed-in')
      })
      .catch(() => setStatus('signed-out'))
  }, [])

  function handleLogin(nextUser) {
    setUser(nextUser)
    setView(nextUser.role === 'admin' ? 'dashboard' : 'profile')
    setStatus('signed-in')
  }

  async function handleLogout() {
    try {
      await logout()
    } finally {
      setUser(null)
      setStatus('signed-out')
    }
  }

  if (status === 'checking') {
    return <main className="login-shell"><p>Checking session...</p></main>
  }

  if (status === 'signed-in' && user.role === 'admin' && view === 'dashboard') {
    return (
      <AdminDashboardPage
        user={user}
        onOpenProfile={() => setView('profile')}
        onLogout={handleLogout}
      />
    )
  }

  if (status === 'signed-in') {
    return (
      <ProfilePage
        user={user}
        onProfileUpdated={setUser}
        onBack={user.role === 'admin' ? () => setView('dashboard') : null}
        onLogout={handleLogout}
      />
    )
  }

  return <LoginPage onLogin={handleLogin} />
}

export default App
