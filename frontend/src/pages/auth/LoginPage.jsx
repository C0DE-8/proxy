import { useState } from 'react'
import { login } from '../../api/auth.api.js'
import LoginForm from '../../components/auth/LoginForm.jsx'

function LoginPage({ onLogin }) {
  const [busy, setBusy] = useState(false)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    setBusy(true)
    try {
      const data = await login(username, password)
      setPassword('')
      onLogin(data.user)
    } catch (loginError) {
      setError(loginError.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="login-shell">
      <div className="login-card">
        <aside className="art">
          <div className="brand"><img src="/favicon.svg" width="40" alt="" />Site Proxy</div>
          <img className="station-art" src="/station.svg" alt="" />
          <div className="caption">
            <h2>Device operations</h2>
            <p>Monitor station status and availability across your network.</p>
          </div>
        </aside>
        <section className="login-panel">
          <h1>Welcome back</h1>
          <p className="login-copy">Sign in to your Site Proxy account.</p>
          <LoginForm
            busy={busy}
            username={username}
            password={password}
            error={error}
            onUsernameChange={setUsername}
            onPasswordChange={setPassword}
            onSubmit={handleSubmit}
          />
        </section>
      </div>
    </main>
  )
}

export default LoginPage
