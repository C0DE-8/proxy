import { useEffect, useState } from 'react'
import { ArrowUpRight, ChevronDown, Info, MapPin } from 'lucide-react'
import { requestJson } from '../api/http.client.js'
import { naira } from '../api/releases.js'
import ReleaseDialog from './ReleaseDialog.jsx'
import AlertMessage from './common/AlertMessage.jsx'

function date(value) {
  const time = new Date(value)
  return value && Number.isFinite(+time) ? time.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '—'
}

function Bank({ slot, onChoose }) {
  const ready = slot.state === 'Ready'
  const level = Math.max(0, Math.min(100, slot.level))
  return (
    <article className={ready ? 'bank ready' : 'bank'}>
      <div className="bank-head">
        <strong>Slot {slot.number}</strong>
        <span className={'status ' + (ready ? 'active' : slot.state === 'Faulty' ? 'disabled' : '')}>{slot.state}</span>
      </div>
      {slot.battery ? <>
        <div className="charge">
          <span className="cell" aria-hidden="true"><i style={{ width: level + '%' }}/></span>
          {level}%
        </div>
        <small>{slot.battery}</small>
      </> : <small>No power bank</small>}
      {ready && <button aria-label={`Select slot ${slot.number}, ${slot.battery}`} onClick={() => onChoose(slot)}>
        Select <ArrowUpRight size={16}/>
      </button>}
    </article>
  )
}

function Inventory({ station, user, onHistory, onRefresh }) {
  const [info, setInfo] = useState(null)
  const [error, setError] = useState('')
  const [choice, setChoice] = useState(null)
  const [showAll, setShowAll] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    requestJson('/devices/' + station.id + '/slots', { signal: controller.signal })
      .then(data => { if (!controller.signal.aborted) setInfo(data) })
      .catch(err => { if (!controller.signal.aborted) setError(err.message) })
    return () => controller.abort()
  }, [station.id])

  if (error) return <div className="inventory"><AlertMessage>{error}</AlertMessage>
    <button className="secondary-button" onClick={onRefresh}>Check again</button></div>
  if (!info) return <p className="loading" role="status">Checking power banks…</p>

  const ready = info.slots.filter(slot => slot.state === 'Ready')
  const empty = info.slots.filter(slot => slot.state === 'Empty').length
  const unavailable = info.slots.length - ready.length - empty
  return (
    <section className="inventory" aria-label="Power banks">
      <div className="inventory-head">
        <div>
          <h2>Available power banks <span>{ready.length}</span></h2>
          <p>{info.slots.length} slots · {empty} empty · {unavailable} unavailable</p>
        </div>
        <div className="bank-options">
          <span><strong>{naira(info.price)}</strong> per bank</span>
          <button className="secondary-button" onClick={() => setShowAll(!showAll)} aria-pressed={showAll}>
            {showAll ? 'Available only' : 'Show all slots'}
          </button>
        </div>
      </div>
      {!ready.length && <p className="bank-note">No power banks are ready for release.</p>}
      <div className="bank-grid">
        {(showAll ? info.slots : ready).map(slot => <Bank key={slot.number} slot={slot}
          onChoose={s => setChoice({ ...s, requestId: crypto.randomUUID() })}/>)}
      </div>
      {!!ready.length && <p className="bank-note">Select one power bank to review the slot and price before release.</p>}
      {choice && <ReleaseDialog station={station} user={user} price={info.price} choice={choice} onHistory={onHistory}
        onClose={changed => { setChoice(null); if (changed) onRefresh() }}/>}
    </section>
  )
}

export default function StationCard({ station, user, expanded, onToggle, disabled, onRefresh, onHistory }) {
  const [details, setDetails] = useState(false)
  const address = station.address?.replace(/\b(undefined|null)\b/gi, '').replace(/\s+/g, ' ').trim()
  return (
    <article className="station-card">
      <div className="station-banner">
        <div className="station-symbol"><img src="/favicon.svg" width="56" alt=""/></div>
        <div className="station-identity">
          <div><span className="device-id">{station.device}</span>
            <span className={'status ' + (station.online ? 'active' : 'disabled')}>{station.online ? 'Online' : 'Offline'}</span>
          </div>
          <h2>{station.venue || 'Unassigned station'}</h2>
          {address && <p><MapPin size={15}/>{address}</p>}
        </div>
        <div className="station-controls">
          <button onClick={() => setDetails(!details)} aria-expanded={details}><Info size={16}/>Station details</button>
          {station.online && <button onClick={onToggle} aria-expanded={expanded} aria-label={expanded ? 'Hide power banks' : 'Show power banks'}>
            {!expanded && (station.available == null ? 'Power banks' : station.available + ' available')}
            <ChevronDown size={18}/>
          </button>}
        </div>
      </div>
      {details && <dl className="station-meta">
        {Object.entries({
          'IMEI / SN': station.imei, ICCID: station.iccid, Agent: station.agent,
          'Last online': date(station.lastOnline), Created: date(station.created), Slots: station.slots,
        }).map(([key, value]) => <div key={key}><dt>{key}</dt><dd>{value ?? '—'}</dd></div>)}
      </dl>}
      {!station.online && <p className="offline-note">Power banks unavailable while offline. Last online {date(station.lastOnline)}.</p>}
      {expanded && station.online && !disabled && <Inventory station={station} user={user} onRefresh={onRefresh} onHistory={onHistory}/>}
    </article>
  )
}
