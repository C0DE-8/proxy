import { Plus } from 'lucide-react'

function WorkerCreateForm({ username, password, onUsernameChange, onPasswordChange, onSubmit }) {
  return (
    <form className="create-worker-form" onSubmit={onSubmit}>
      <label htmlFor="new-worker-email">Email</label>
      <input
        id="new-worker-email"
        type="email"
        autoComplete="off"
        value={username}
        onChange={(event) => onUsernameChange(event.target.value)}
        required
      />

      <label htmlFor="new-worker-password">Password</label>
      <input
        id="new-worker-password"
        type="password"
        autoComplete="new-password"
        minLength="6"
        value={password}
        onChange={(event) => onPasswordChange(event.target.value)}
        required
      />

      <button type="submit">
        <Plus size={18} aria-hidden="true" />
        Create worker
      </button>
    </form>
  )
}

export default WorkerCreateForm
