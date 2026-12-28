import { useEffect, useState } from 'react'
import './App.css'

function App() {
  const [status, setStatus] = useState('checking')
  const [user, setUser] = useState(null)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    fetch('/api/me', { credentials: 'include' })
      .then(async (response) => {
        if (!response.ok) {
          setStatus('signed-out')
          return
        }
        const data = await response.json()
        setUser(data.user)
        setStatus('signed-in')
      })
      .catch(() => setStatus('signed-out'))
  }, [])

  async function handleLogin(event) {
    event.preventDefault()
    setError('')

    try {
      const response = await fetch('/api/login', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      })
      const data = await response.json()

      if (!response.ok) {
        setError(data.error || 'Login failed.')
        return
      }

      setUser(data.user)
      setPassword('')
      setStatus('signed-in')
    } catch {
      setError('Unable to connect. Try again.')
    }
  }

  async function handleLogout() {
    setError('')
    try {
      const response = await fetch('/api/logout', {
        method: 'POST',
        credentials: 'include',
      })
      if (!response.ok) {
        setError('Logout failed.')
        return
      }
      setUser(null)
      setStatus('signed-out')
    } catch {
      setError('Unable to connect. Try again.')
    }
  }

  if (status === 'checking') {
    return <main className="login-shell"><p>Checking session...</p></main>
  }

  if (status === 'signed-in') {
    return (
      <main className="login-shell">
        <section className="login-panel signed-in-panel">
          <p className="eyebrow">Site Proxy</p>
          <h1>Signed in</h1>
          <p className="account-name">{user.username}</p>
          <p className="account-role">{user.role}</p>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button type="button" className="secondary-button" onClick={handleLogout}>
            Sign out
          </button>
        </section>
      </main>
    )
  }

  return (
    <main className="login-shell">
      <section className="login-panel">
        <p className="eyebrow">Site Proxy</p>
        <h1>Worker sign in</h1>
        <p className="login-copy">Use your Site Proxy account.</p>
        <form onSubmit={handleLogin}>
          <label htmlFor="username">Username</label>
          <input
            id="username"
            name="username"
            type="text"
            autoComplete="username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            required
          />

          <label htmlFor="password">Password</label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />

          {error && <p className="form-error" role="alert">{error}</p>}
          <button type="submit">Sign in</button>
        </form>
      </section>
    </main>
  )
}

export default App
