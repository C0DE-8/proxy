import { LogOut, UserRound } from 'lucide-react'

function DashboardLayout({ user, onOpenProfile, onLogout, children }) {
  return (
    <main className="dashboard-shell">
      <aside className="dashboard-sidebar">
        <div className="brand-mark">SP</div>
        <div className="sidebar-copy">
          <p>Site Proxy</p>
          <span>Admin workspace</span>
        </div>
        <div className="sidebar-spacer" />
        <button type="button" className="sidebar-button" onClick={onOpenProfile}>
          <UserRound size={18} aria-hidden="true" />
          Profile
        </button>
        <button type="button" className="sidebar-button" onClick={onLogout}>
          <LogOut size={18} aria-hidden="true" />
          Sign out
        </button>
      </aside>

      <div className="dashboard-content">
        <header className="dashboard-header">
          <div>
            <p className="eyebrow">Operations</p>
            <h1>Worker control</h1>
            <p className="dashboard-user">Signed in as {user.username}</p>
          </div>
        </header>
        {children}
      </div>
    </main>
  )
}

export default DashboardLayout
