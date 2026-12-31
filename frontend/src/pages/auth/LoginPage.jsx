import Brand from '../../components/common/Brand.jsx'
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
        <div className="login-banner"><Brand banner /></div>
        <section className="login-panel">
          <h1>Welcome back</h1>
          <p className="login-copy">Sign in to your Jara Power account.</p>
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
