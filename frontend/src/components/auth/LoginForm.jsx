import AlertMessage from '../common/AlertMessage.jsx'

function LoginForm({ username, password, error, onUsernameChange, onPasswordChange, onSubmit }) {
  return (
    <form onSubmit={onSubmit}>
      <label htmlFor="username">Username</label>
      <input
        id="username"
        name="username"
        type="text"
        autoComplete="username"
        value={username}
        onChange={(event) => onUsernameChange(event.target.value)}
        required
      />

      <label htmlFor="password">Password</label>
      <input
        id="password"
        name="password"
        type="password"
        autoComplete="current-password"
        value={password}
        onChange={(event) => onPasswordChange(event.target.value)}
        required
      />

      <AlertMessage>{error}</AlertMessage>
      <button type="submit">Sign in</button>
    </form>
  )
}

export default LoginForm
