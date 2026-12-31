import { useEffect, useState } from 'react'
import { Activity, CircleCheck, UserPlus, Users } from 'lucide-react'
import { createWorker, deleteWorker, getWorkers, updateWorker } from '../../api/admin.api.js'
import AlertMessage from '../../components/common/AlertMessage.jsx'
import Modal from '../../components/common/Modal.jsx'
import WorkerEditor from '../../components/admin/WorkerEditor.jsx'
import WorkerCreateForm from '../../components/admin/WorkerCreateForm.jsx'
import WorkerTable from '../../components/admin/WorkerTable.jsx'

function AdminDashboardPage() {
  const [loading, setLoading] = useState(true)
  const [workers, setWorkers] = useState([])
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    getWorkers()
      .then((data) => setWorkers(data.workers))
      .catch((loadError) => setError(loadError.message))
      .finally(() => setLoading(false))
  }, [])

  async function handleCreate(event) {
    event.preventDefault()
    setMessage('')
    setError('')

    try {
      const data = await createWorker(username, password)
      setWorkers((current) => [...current, data.worker].sort((a, b) => a.username.localeCompare(b.username)))
      setUsername('')
      setPassword('')
      setMessage('Worker created.')
    } catch (createError) {
      setError(createError.message)
    }
  }

  async function handleSave(workerId, values) {
    setMessage('')
    setError('')

    try {
      await updateWorker(workerId, values)
      setWorkers((current) => current.map((worker) => (
        worker.id === workerId
          ? { ...worker, username: values.username, disabled: values.disabled ? 1 : 0 }
          : worker
      )).sort((a, b) => a.username.localeCompare(b.username)))
      setEditingId(null)
      setMessage('Worker updated.')
    } catch (updateError) {
      setError(updateError.message)
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return
    setMessage('')
    setError('')

    try {
      await deleteWorker(deleteTarget.id)
      setWorkers((current) => current.filter((worker) => worker.id !== deleteTarget.id))
      setEditingId(null)
      setDeleteTarget(null)
      setMessage('Worker deleted.')
    } catch (deleteError) {
      setError(deleteError.message)
    }
  }

  if (loading) return <p role="status" className="loading">Loading workers…</p>
  const editing = workers.find(worker => worker.id === editingId)
  const activeWorkers = workers.filter((worker) => !worker.disabled).length
  const seenWorkers = workers.filter((worker) => worker.last_login_at).length

  return (
    <>
      <section className="metric-grid" aria-label="Worker summary">
        <article className="metric-card">
          <Users size={22} aria-hidden="true" />
          <div><span>Total workers</span><strong>{workers.length}</strong></div>
        </article>
        <article className="metric-card">
          <CircleCheck size={22} aria-hidden="true" />
          <div><span>Active</span><strong>{activeWorkers}</strong></div>
        </article>
        <article className="metric-card">
          <Activity size={22} aria-hidden="true" />
          <div><span>Ever signed in</span><strong>{seenWorkers}</strong></div>
        </article>
      </section>

      <section className="dashboard-section create-worker-section">
        <div>
          <p className="section-kicker">New account</p>
          <h2>Add a worker</h2>
          <p>Workers can view stations and release one power bank at a time.</p>
        </div>
        <WorkerCreateForm
          username={username}
          password={password}
          onUsernameChange={setUsername}
          onPasswordChange={setPassword}
          onSubmit={handleCreate}
        />
      </section>

      <section className="dashboard-section worker-section">
        <div className="section-heading">
          <div>
            <p className="section-kicker">Team access</p>
            <h2>Worker activity</h2>
            <p>Login and recent proxy activity are recorded by the server.</p>
          </div>
          <span className="worker-count"><UserPlus size={16} aria-hidden="true" /> {workers.length}</span>
        </div>

        <AlertMessage type="success">{message}</AlertMessage>
        <AlertMessage>{!editing && !deleteTarget && error}</AlertMessage>

        <WorkerTable
          workers={workers}
          onEdit={id => { setError(''); setEditingId(id) }}
          onDelete={worker => { setError(''); setDeleteTarget(worker) }}
        />
      </section>

      <Modal open={Boolean(editing)} title="Edit worker" onClose={() => setEditingId(null)}>
        <AlertMessage>{error}</AlertMessage>
        {editing && <WorkerEditor worker={editing} onSave={handleSave} onCancel={() => setEditingId(null)} />}
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        title="Delete worker?"
        onClose={() => setDeleteTarget(null)}
      >
        <AlertMessage>{error}</AlertMessage>
        <p className="modal-copy">
          This permanently removes {deleteTarget?.username}. Their session will no longer be valid.
        </p>
        <div className="modal-actions">
          <button type="button" className="secondary-button" onClick={() => setDeleteTarget(null)}>
            Cancel
          </button>
          <button type="button" className="danger-button" onClick={handleDelete}>
            Delete worker
          </button>
        </div>
      </Modal>
    </>
  )
}

export default AdminDashboardPage
