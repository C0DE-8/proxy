import WorkerEditor from './WorkerEditor.jsx'

function formatDate(value) {
  if (!value) return 'Never'
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

function WorkerTable({ workers, editingId, onEdit, onCancel, onSave, onDelete }) {
  if (workers.length === 0) {
    return <p className="empty-state">No workers yet.</p>
  }

  return (
    <div className="worker-table-wrap">
      <table className="worker-table">
        <thead>
          <tr>
            <th>Email</th>
            <th>Status</th>
            <th>Last login</th>
            <th>Last activity</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {workers.map((worker) => (
            <tr key={worker.id}>
              <td>{worker.username}</td>
              <td>
                <span className={worker.disabled ? 'status disabled' : 'status active'}>
                  {worker.disabled ? 'Disabled' : 'Active'}
                </span>
              </td>
              <td>{formatDate(worker.last_login_at)}</td>
              <td>{formatDate(worker.last_seen_at)}</td>
              <td>
                <div className="table-actions">
                  <button type="button" className="text-button" onClick={() => onEdit(worker.id)}>
                    Edit
                  </button>
                  <button type="button" className="text-button danger" onClick={() => onDelete(worker)}>
                    Delete
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {editingId && (
        <WorkerEditor
          worker={workers.find((worker) => worker.id === editingId)}
          onSave={onSave}
          onCancel={onCancel}
        />
      )}
    </div>
  )
}

export default WorkerTable
