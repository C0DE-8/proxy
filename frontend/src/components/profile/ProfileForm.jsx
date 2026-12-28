import AlertMessage from '../common/AlertMessage.jsx'

function ProfileForm({
  username,
  currentPassword,
  newPassword,
  message,
  error,
  onUsernameChange,
  onCurrentPasswordChange,
  onNewPasswordChange,
  onSubmit,
}) {
  return (
    <form onSubmit={onSubmit}>
      <label htmlFor="profile-username">Email</label>
      <input
        id="profile-username"
        name="username"
        type="email"
        autoComplete="username"
        value={username}
        onChange={(event) => onUsernameChange(event.target.value)}
        required
      />

      <label htmlFor="current-password">Current password</label>
      <input
        id="current-password"
        name="currentPassword"
        type="password"
        autoComplete="current-password"
        value={currentPassword}
        onChange={(event) => onCurrentPasswordChange(event.target.value)}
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
        onChange={(event) => onNewPasswordChange(event.target.value)}
      />

      <AlertMessage type="success">{message}</AlertMessage>
      <AlertMessage>{error}</AlertMessage>
      <button type="submit">Save changes</button>
    </form>
  )
}

export default ProfileForm
