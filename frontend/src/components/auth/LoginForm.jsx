import { useState } from 'react'
import { ArrowRight, Eye, EyeOff, LockKeyhole, UserRound, ShieldCheck } from 'lucide-react'
import AlertMessage from '../common/AlertMessage.jsx'

export default function LoginForm({ busy, username, password, error, onUsernameChange, onPasswordChange, onSubmit }) {
  const [visible, setVisible] = useState(false)
  return (
    <form onSubmit={onSubmit}>
      <label htmlFor="username">Username or email</label>
      <div className="field">
        <UserRound size={18}/>
        <input id="username" name="username" autoComplete="username" placeholder="Enter your username or email"
          value={username} onChange={event => onUsernameChange(event.target.value)} required />
      </div>
      <label htmlFor="password">Password</label>
      <div className="field">
        <LockKeyhole size={18}/>
        <input id="password" name="password" type={visible ? 'text' : 'password'} autoComplete="current-password"
          placeholder="Enter your password" value={password} onChange={event => onPasswordChange(event.target.value)} required />
        <button type="button" className="icon-button" aria-label={visible ? 'Hide password' : 'Show password'} onClick={() => setVisible(!visible)}>
          {visible ? <EyeOff size={18}/> : <Eye size={18}/>}
        </button>
      </div>
      <AlertMessage>{error}</AlertMessage>
      <button disabled={busy}>{busy ? 'Signing in…' : <>Sign in <ArrowRight size={18}/></>}</button>
      <small><ShieldCheck size={16}/>Authorized personnel only · <a href="/license.txt" rel="license noopener" target="_blank">MIT License</a></small>
    </form>
  )
}
