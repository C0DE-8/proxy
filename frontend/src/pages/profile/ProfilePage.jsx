import { useState } from 'react'
import { updateProfile } from '../../api/profile.api.js'
import SignOutButton from '../../components/common/SignOutButton.jsx'
import ProfileForm from '../../components/profile/ProfileForm.jsx'

function ProfilePage({ user, onProfileUpdated, onBack, onLogout }) {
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

        <ProfileForm
          username={username}
          currentPassword={currentPassword}
          newPassword={newPassword}
          message={message}
          error={error}
          onUsernameChange={setUsername}
          onCurrentPasswordChange={setCurrentPassword}
          onNewPasswordChange={setNewPassword}
          onSubmit={handleSubmit}
        />

        {onBack && (
          <button type="button" className="secondary-button" onClick={onBack}>Back to dashboard</button>
        )}
        <SignOutButton onLogout={onLogout} />
      </section>
    </main>
  )
}

export default ProfilePage
