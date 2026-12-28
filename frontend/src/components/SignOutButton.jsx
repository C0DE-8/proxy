function SignOutButton({ onLogout }) {
  return (
    <button type="button" className="secondary-button" onClick={onLogout}>
      Sign out
    </button>
  )
}

export default SignOutButton
