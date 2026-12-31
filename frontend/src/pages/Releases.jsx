import { useEffect, useState } from 'react'
import { BatteryCharging, Calculator, RefreshCw, Wallet } from 'lucide-react'
import { requestJson } from '../api/http.client.js'
import { naira, saveRelease } from '../api/releases.js'
import AlertMessage from '../components/common/AlertMessage.jsx'
import Modal from '../components/common/Modal.jsx'

function CalculatorPanel({ price, admin, update, busy }) {
  const [count, setCount] = useState('1')
  const [draft, setDraft] = useState(String(price))
  return (
    <section className="dashboard-section pricing">
      <div>
        <h2>Price calculator</h2>
        <p>Estimate at the current rate. Previous releases keep their original price.</p>
        <div className="calculation">
          <input aria-label="Number of power banks" type="number" min="1" max="1000000" value={count} onChange={e => setCount(e.target.value)}/>
          × {naira(price)} = <strong>{Number.isInteger(+count) && +count > 0 && +count <= 1000000 ? naira(price * +count) : '—'}</strong>
        </div>
      </div>
      {admin && <form onSubmit={e => { e.preventDefault(); update('/price', { price: +draft }) }}>
        <label htmlFor="rate">Price per release (₦)</label>
        <div className="calculation">
          <input id="rate" required type="number" min="1" max="100000000" value={draft} onChange={e => setDraft(e.target.value)}/>
          <button disabled={busy || +draft === price}>Update price</button>
        </div>
      </form>}
    </section>
  )
}

export default function Releases({ user }) {
  const admin = user.role === 'admin'
  const [data, setData] = useState(null)
  const [account, setAccount] = useState(0)
  const [page, setPage] = useState(1)
  const [version, setVersion] = useState(0)
  const [busy, setBusy] = useState(false)
  const [review, setReview] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    requestJson('/releases?page=' + page + '&account=' + account, { signal: controller.signal })
      .then(result => { if (!controller.signal.aborted) setData(result) })
      .catch(err => { if (!controller.signal.aborted) setError(err.message) })
    return () => controller.abort()
  }, [page, account, version])

  function reload(nextAccount = account, nextPage = page) {
    setError('')
    setNotice('')
    setData(null)
    setAccount(nextAccount)
    setPage(nextPage)
    setVersion(v => v + 1)
  }

  async function update(path, body) {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await saveRelease(path, body)
      setReview(null)
      reload()
      setNotice(body.price ? 'New releases will use ' + naira(body.price) + '.' : 'Review saved.')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const included = data?.accounts.filter(a => !account || a.id === account) || []
  const sum = key => included.reduce((total, a) => total + Number(a[key]), 0)
  return (
    <>
      <div className="refresh"><button disabled={busy} className="secondary-button" onClick={() => reload()}><RefreshCw size={16}/>Refresh</button></div>
      <AlertMessage>{!review && error}</AlertMessage>
      <AlertMessage type="success">{notice}</AlertMessage>
      {!data && !error && <p role="status" className="loading">Loading releases…</p>}
      {data && <>
        {admin && <label className="account-filter">Account
          <select value={account} onChange={e => reload(Number(e.target.value), 1)}>
            <option value="0">All accounts</option>
            {data.accounts.map(a => <option key={a.id} value={a.id}>{a.username} · #{a.id}</option>)}
          </select>
        </label>}
        <section className="metric-grid">
          <article className="metric-card"><BatteryCharging/><span>Released<strong>{sum('quantity')}</strong></span></article>
          <article className="metric-card"><Wallet/><span>Total value<strong>{naira(sum('total'))}</strong></span></article>
          <article className="metric-card"><Calculator/><span>Current price<strong>{naira(data.price)}</strong></span></article>
        </section>
        <CalculatorPanel key={data.price} price={data.price} admin={admin} update={update} busy={busy}/>
        {admin && !account && data.accounts.length > 0 && <section className="dashboard-section">
          <div className="section-heading"><h2>By account</h2></div>
          <div className="worker-table-wrap"><table>
            <thead><tr><th>Account</th><th>Released</th><th>Unconfirmed</th><th>Total value</th></tr></thead>
            <tbody>{data.accounts.map(a => <tr key={a.id}>
              <td><button className="text-button" onClick={() => reload(a.id, 1)}>{a.username} · #{a.id}</button></td>
              <td>{a.quantity}</td><td>{a.unresolved}</td><td>{naira(a.total)}</td>
            </tr>)}</tbody>
          </table></div>
        </section>}
        <section className="dashboard-section">
          <div className="section-heading"><div>
            <h2>{admin ? 'Release history' : 'My releases'}</h2>
            <p>Only confirmed releases count toward totals.</p>
          </div></div>
          {!data.history.length ? <p className="empty-state">No releases yet.</p> :
            <div className="worker-table-wrap"><table>
              <thead><tr><th>Release</th><th>Account</th><th>Station / slot</th><th>Battery</th><th>Price</th><th>Status</th></tr></thead>
              <tbody>{data.history.map(row => <tr key={row.id}>
                <td>#{row.id}<small>{new Date(row.created_at).toLocaleString()}</small></td>
                <td>{row.username}<small>#{row.user_id}</small></td>
                <td>{row.device}<small>Slot {row.slot_no}</small></td>
                <td>{row.battery}</td><td>{naira(row.price)}</td>
                <td><span className={'status ' + (row.status === 'released' ? 'active' : row.status === 'failed' ? 'disabled' : 'waiting')}>{row.status}</span>
                  {row.resolved_by && <small>Verified by #{row.resolved_by}</small>}
                  {admin && row.status === 'review' && <button className="text-button" onClick={() => { setError(''); setReview(row) }}>Resolve</button>}
                </td>
              </tr>)}</tbody>
            </table></div>}
          {sum('attempts') > 20 && <div className="pagination">
            <span>Page {page}</span>
            <button className="secondary-button" disabled={page === 1} onClick={() => reload(account, page - 1)}>Previous</button>
            <button className="secondary-button" disabled={page * 20 >= sum('attempts')} onClick={() => reload(account, page + 1)}>Next</button>
          </div>}
        </section>
      </>}
      <Modal open={!!review} busy={busy} title="Verify release" onClose={() => setReview(null)}>
        {review && <>
          <AlertMessage>{error}</AlertMessage>
          <p>Check station {review.device}, slot {review.slot_no} and battery {review.battery} before recording the outcome for {review.username}.</p>
          <p className="modal-copy">Confirming adds {naira(review.price)} to this account. Neither choice sends a device command. This decision is final.</p>
          <div className="modal-actions">
            <button className="secondary-button" disabled={busy} onClick={() => update('/' + review.id + '/resolve', { status: 'failed' })}>Mark failed</button>
            <button disabled={busy} onClick={() => update('/' + review.id + '/resolve', { status: 'released' })}>Confirm released</button>
          </div>
        </>}
      </Modal>
    </>
  )
}
