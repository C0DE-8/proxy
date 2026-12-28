import { useState } from 'react'

function WorkerEditor({ worker, onSave, onCancel }) {
  const [username, setUsername] = useState(worker.username)
  const [password, setPassword] = useState('')
  const [disabled, setDisabled] = useState(Boolean(worker.disabled))

  function handleSubmit(event) {
    event.preventDefault()
    onSave(worker.id, { username, password, disabled })
  }

  return (
    <form className="worker-editor" onSubmit={handleSubmit}>
      <label htmlFor={`worker-email-${worker.id}`}>Email</label>
      <input
        id={`worker-email-${worker.id}`}
        type="email"
        value={username}
        onChange={(event) => setUsername(event.target.value)}
        required
      />

      <label htmlFor={`worker-password-${worker.id}`}>New password</label>
      <input
        id={`worker-password-${worker.id}`}
        type="password"
        minLength="6"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        placeholder="Leave blank to keep current"
      />

      <label className="checkbox-label">
        <input
          type="checkbox"
          checked={disabled}
          onChange={(event) => setDisabled(event.target.checked)}
        />
        Disabled
      </label>

      <div className="editor-actions">
        <button type="submit">Save worker</button>
        <button type="button" className="secondary-button" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}

export default WorkerEditor
