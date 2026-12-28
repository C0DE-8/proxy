import { useState } from 'react'
import { login } from '../../api/auth.api.js'
import LoginForm from '../../components/auth/LoginForm.jsx'

function LoginPage({ onLogin }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    try {
      const data = await login(username, password)
      setPassword('')
      onLogin(data.user)
    } catch (loginError) {
      setError(loginError.message)
    }
  }

  return (
    <main className="login-shell">
      <section className="login-panel">
        <p className="eyebrow">Site Proxy</p>
        <h1>Worker sign in</h1>
        <p className="login-copy">Use your Site Proxy account.</p>
        <LoginForm
          username={username}
          password={password}
          error={error}
          onUsernameChange={setUsername}
          onPasswordChange={setPassword}
          onSubmit={handleSubmit}
        />
      </section>
    </main>
  )
}

export default LoginPage
