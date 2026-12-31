import { useEffect, useState } from 'react'
import { RefreshCw, Search } from 'lucide-react'
import { requestJson } from '../api/http.client.js'
import StationCard from '../components/StationCard.jsx'
import AlertMessage from '../components/common/AlertMessage.jsx'

const size = 10

export default function Devices({ user, onHistory }) {
  const [expanded, setExpanded] = useState()
  const [devices, setDevices] = useState(null)
  const [version, setVersion] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('All stations')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)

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
    setError('')
    setLoading(true)
    setVersion(version + 1)
  }

  const rows = devices || []
  const online = rows.filter(d => d.online).length
  const counts = [['All stations', rows.length], ['Online', online], ['Offline', rows.length - online]]
  const matches = rows.filter(d =>
    (filter === 'All stations' || d.online === (filter === 'Online')) &&
    [d.device, d.id, d.imei, d.iccid, d.venue, d.address, d.agent].join(' ').toLowerCase().includes(search.trim().toLowerCase()))
  const current = Math.min(page, Math.max(0, Math.ceil(matches.length / size) - 1))
  const start = current * size
  const visible = matches.slice(start, start + size)
  const selected = expanded === null ? null : visible.find(d => d.id === expanded) || visible.find(d => d.online) || visible[0]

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
        <div className="station-tools">
          <div className="station-filters" role="group" aria-label="Filter stations">
            {counts.map(([label, count]) =>
              <button key={label} aria-pressed={filter === label}
                onClick={() => { setFilter(label); setPage(0); setExpanded(undefined) }}>
                {label}<span>{count}</span>
              </button>)}
          </div>
          <div className="field">
            <Search size={17}/>
            <input aria-label="Search stations" type="search" placeholder="Search ID, IMEI, venue or agent" value={search}
              onChange={event => { setSearch(event.target.value); setPage(0); setExpanded(undefined) }}/>
          </div>
        </div>
        {visible.map(d => (
          <StationCard key={d.id} station={d} user={user} expanded={selected?.id === d.id}
            onToggle={() => setExpanded(selected?.id === d.id ? null : d.id)}
            disabled={loading || !!error} onRefresh={refresh} onHistory={onHistory}/>
        ))}
        {!matches.length && <p className="empty-state">{rows.length ? 'No stations match these filters.' : 'No stations on Site A.'}</p>}
        {matches.length > size && <div className="pagination">
          <span>{start + 1}–{Math.min(start + size, matches.length)} of {matches.length}</span>
          <button className="secondary-button" disabled={!current} onClick={() => setPage(current - 1)}>Previous</button>
          <button className="secondary-button" disabled={start + size >= matches.length} onClick={() => setPage(current + 1)}>Next</button>
        </div>}
      </>}
    </>
  )
}
