import { AlertCircle, CheckCircle2 } from 'lucide-react'

function AlertMessage({ type = 'error', children }) {
  if (!children) return null

  const Icon = type === 'success' ? CheckCircle2 : AlertCircle

  return (
    <p className={`alert-message ${type}`} role={type === 'error' ? 'alert' : 'status'}>
      <Icon size={18} aria-hidden="true" />
      <span>{children}</span>
    </p>
  )
}

export default AlertMessage
