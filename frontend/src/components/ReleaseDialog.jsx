import { useState } from 'react'
import { naira, saveRelease } from '../api/releases.js'
import AlertMessage from './common/AlertMessage.jsx'
import Modal from './common/Modal.jsx'

export default function ReleaseDialog({ station, user, choice, price, onHistory, onClose }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [receipt, setReceipt] = useState(null)
  async function confirm() {
    if (busy || receipt) return
    setBusy(true)
    try {
      const result = await saveRelease('', {
        requestId: choice.requestId, accountId: user.id, stationId: station.id,
        device: String(station.device), slot: choice.number, battery: choice.battery, price,
      }, 'POST')
      setReceipt(result)
    } catch (err) {
      setError(err.message + ' Check Releases before trying again.')
      setReceipt({ status: 'unknown' })
    } finally {
      setBusy(false)
    }
  }

  const title = receipt ? 'Release result' : `Confirm slot ${choice.number}`
  return (
    <Modal open title={title} busy={busy} onClose={() => onClose(!!receipt)}>
      <p className="station-name">{station.venue || 'Station'} · {station.device}</p>
      <AlertMessage>{error}</AlertMessage>
      {receipt?.status === 'released' && <AlertMessage type="success">Site A confirmed release #{receipt.id}.</AlertMessage>}
      {receipt?.status === 'failed' && <AlertMessage>Release unsuccessful. No amount counted. Refresh the station before retrying.</AlertMessage>}
      {receipt?.status === 'review' && <AlertMessage>Release unconfirmed. Do not retry. Ask an admin to check the station.</AlertMessage>}
      <dl>
        <div><dt>Account</dt><dd>{user.username}</dd></div>
        <div><dt>Slot {choice.number}</dt><dd>{choice.battery} · {choice.level}%</dd></div>
        <div><dt>Price for one bank</dt><dd><strong>{naira(price)}</strong></dd></div>
      </dl>
      {!receipt && <p>Only the power bank in slot {choice.number} will be released. All other slots stay locked.</p>}
      <div className="modal-actions">
        {receipt ? <>
          <button className="secondary-button" onClick={() => onClose(true)}>Done</button>
          <button onClick={onHistory}>View releases</button>
        </> : <>
          <button className="secondary-button" disabled={busy} onClick={() => onClose(false)}>Back</button>
          <button disabled={busy} onClick={confirm}>{busy ? 'Releasing…' : `Release slot ${choice.number} · ${naira(price)}`}</button>
        </>}
      </div>
    </Modal>
  )
}
