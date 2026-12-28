import { useState } from 'react'
import { updateProfile } from '../api/profileApi.js'
import SignOutButton from '../components/SignOutButton.jsx'

function ProfilePage({ user, onProfileUpdated, onLogout }) {
  const [username, setUsername] = useState(user.username)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    setMessage('')
    setError('')

    try {
      const data = await updateProfile({ username, currentPassword, newPassword })
      setCurrentPassword('')
      setNewPassword('')
      setMessage('Profile updated.')
      onProfileUpdated(data.user)
    } catch (profileError) {
      setError(profileError.message)
    }
  }

  return (
    <main className="profile-shell">
      <section className="profile-panel">
        <p className="eyebrow">Site Proxy</p>
        <h1>Profile</h1>
        <p className="account-role">{user.role}</p>

        <form onSubmit={handleSubmit}>
          <label htmlFor="profile-username">Email</label>
          <input
            id="profile-username"
            name="username"
            type="email"
            autoComplete="username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            required
          />

          <label htmlFor="current-password">Current password</label>
          <input
            id="current-password"
            name="currentPassword"
            type="password"
            autoComplete="current-password"
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
            required
          />

          <label htmlFor="new-password">New password</label>
          <input
            id="new-password"
            name="newPassword"
            type="password"
            autoComplete="new-password"
            minLength="6"
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
          />

          {message && <p className="form-message" role="status">{message}</p>}
          {error && <p className="form-error" role="alert">{error}</p>}
          <button type="submit">Save changes</button>
        </form>

        <SignOutButton onLogout={onLogout} />
      </section>
    </main>
  )
}

export default ProfilePage
