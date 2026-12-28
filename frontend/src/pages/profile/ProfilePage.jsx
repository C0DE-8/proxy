import { useState } from 'react'
import { updateProfile } from '../../api/profile.api.js'

import ProfileForm from '../../components/profile/ProfileForm.jsx'

function ProfilePage({ user, onProfileUpdated }) {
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
    <section className="dashboard-section profile-panel">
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
    </section>
  )
}

export default ProfilePage
