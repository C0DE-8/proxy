import { useEffect, useState } from 'react'
import { Server, RefreshCw, Search, Wifi, WifiOff, ChevronRight } from 'lucide-react'
import { requestJson } from '../api/http.client.js'
import AlertMessage from '../components/common/AlertMessage.jsx'
import Modal from '../components/common/Modal.jsx'

const date = value => value ? new Date(value).toLocaleString() : 'Never'
const size = 10

export default function Devices() {
  const [devices, setDevices] = useState(null)
  const [version, setVersion] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('All stations')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [detail, setDetail] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    requestJson('/devices', { signal: controller.signal })
      .then(({ devices }) => {
        if (!controller.signal.aborted) setDevices(devices)
      })
      .catch(err => {
        if (!controller.signal.aborted) setError(err.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [version])

  function refresh() {
    setPage(0)
    setError('')
    setLoading(true)
    setVersion(version + 1)
  }

  const rows = devices || []
  const online = rows.filter(d => d.online).length
  const counts = [['All stations', rows.length, Server], ['Online', online, Wifi], ['Offline', rows.length - online, WifiOff]]
  const matches = rows.filter(d =>
    (filter === 'All stations' || d.online === (filter === 'Online')) &&
    [d.device, d.id, d.imei, d.iccid, d.venue, d.address, d.agent].join(' ').toLowerCase().includes(search.trim().toLowerCase()))
  const start = page * size

  return (
    <>
      <div className="refresh">
        <button className="secondary-button" disabled={loading} onClick={refresh}><RefreshCw size={16}/>{loading ? 'Loading…' : error ? 'Retry' : 'Refresh'}</button>
      </div>
      {error && (
        <AlertMessage>{error}{devices && ' Showing the previous results.'}</AlertMessage>
      )}
      {!devices && loading && <p className="loading" role="status">Loading Site A stations…</p>}
      {devices && <>
        <section className="metric-grid" aria-label="Filter stations by status">
          {counts.map(([label, count, Icon]) =>
            <button className="metric-card" key={label} aria-pressed={filter === label} onClick={() => { setFilter(label); setPage(0) }}>
              <Icon size={22}/><span>{label}<strong>{count}</strong></span>
            </button>)}
        </section>
        <section className="dashboard-section" aria-busy={loading}>
          <div className="section-heading">
            <h2>Station list</h2>
            <div className="field">
              <Search size={17}/>
              <input aria-label="Search stations" type="search" placeholder="Search ID, IMEI, venue or agent" value={search}
                onChange={event => { setSearch(event.target.value); setPage(0) }}/>
            </div>
          </div>
          <div className="worker-table-wrap">
            <table>
              <thead><tr><th>Device ID</th><th>Status</th><th>Venue</th><th>Last online</th><th>Available</th><th>Empty</th><th>Details</th></tr></thead>
              <tbody>{matches.slice(start, start + size).map(d => (
                <tr key={d.id}>
                  <td><button className="text-button" onClick={() => setDetail(d)}>{d.device}</button></td>
                  <td><span className={d.online ? 'status active' : 'status disabled'}>{d.online ? 'Online' : 'Offline'}</span></td>
                  <td>{d.venue || 'Unassigned'}<small>{d.address}</small></td>
                  <td>{date(d.lastOnline)}</td><td>{d.available ?? '—'}</td><td>{d.empty ?? '—'}</td>
                  <td><button className="text-button" onClick={() => setDetail(d)}>View <ChevronRight size={15}/></button></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
          {!matches.length && <p className="empty-state">{rows.length ? 'No stations match these filters.' : 'No stations on Site A.'}</p>}
          <div className="pagination">
            <span>{matches.length ? start + 1 : 0}–{Math.min(start + size, matches.length)} of {matches.length}</span>
            <button className="secondary-button" disabled={!page} onClick={() => setPage(page - 1)}>Previous</button>
            <button className="secondary-button" disabled={start + size >= matches.length} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        </section>
      </>}
      <Modal open={!!detail} title="Station details" onClose={() => setDetail(null)}>
        {detail && <dl>{Object.entries({
          'Device ID': detail.device, 'IMEI / SN': detail.imei, ICCID: detail.iccid,
          Status: detail.online ? 'Online' : 'Offline', 'Last online': date(detail.lastOnline),
          Venue: detail.venue, Address: detail.address, Agent: detail.agent,
          Slots: detail.slots, Available: detail.available, Empty: detail.empty, Created: detail.created,
        }).map(([key, value]) => <div key={key}><dt>{key}</dt><dd>{value === 0 ? 0 : value || '—'}</dd></div>)}</dl>}
      </Modal>
    </>
  )
}
