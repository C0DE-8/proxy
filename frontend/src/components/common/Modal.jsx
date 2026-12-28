import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'

export default function Modal({ open, title, children, onClose }) {
  const ref = useRef(null)
  useEffect(() => {
    const dialog = ref.current
    if (open) dialog.showModal()
    return () => dialog.close()
  }, [open])

  return (
    <dialog ref={ref} aria-labelledby="modal-title" onCancel={onClose}
      onClick={event => { if (event.target === ref.current) onClose() }}>
      <section className="modal-panel">
        <div className="modal-heading">
          <h2 id="modal-title">{title}</h2>
          <button type="button" className="icon-button" aria-label="Close" onClick={onClose}><X size={20}/></button>
        </div>
        {children}
      </section>
    </dialog>
  )
}
