import { useEffect, useState } from 'react'
import { getMe, logout } from './api/authApi.js'
import LoginPage from './pages/LoginPage.jsx'
import ProfilePage from './pages/ProfilePage.jsx'
import './App.css'

function App() {
  const [status, setStatus] = useState('checking')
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
    setStatus('signed-in')
  }

  async function handleLogout() {
    try {
      await logout()
      setUser(null)
      setStatus('signed-out')
    } catch {
      setStatus('signed-out')
    }
  }

  if (status === 'checking') {
    return <main className="login-shell"><p>Checking session...</p></main>
  }

  if (status === 'signed-in') {
    return (
      <ProfilePage
        user={user}
        onProfileUpdated={setUser}
        onLogout={handleLogout}
      />
    )
  }

  return <LoginPage onLogin={handleLogin} />
}

export default App
