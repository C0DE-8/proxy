import Brand from '../common/Brand.jsx'
import { LogOut, UserRound, Users, Server, ReceiptText } from 'lucide-react'

export default function DashboardLayout({ user, view, onNavigate, onLogout, children }) {
  const tabs = user.role === 'admin' ? ['Workers', 'Devices', 'Releases', 'Profile'] : ['Devices', 'Releases', 'Profile']
  return (
    <div className="workspace">
      <header>
        <Brand />
        <nav>
          {tabs.map(tab => {
            const Icon = { Workers: Users, Devices: Server, Releases: ReceiptText, Profile: UserRound }[tab]
            return <button key={tab} aria-current={tab === view ? 'page' : undefined} onClick={() => onNavigate(tab)}><Icon size={17} />{tab}</button>
          })}
        </nav>
        <span className="username">{user.username}</span>
        <button className="secondary-button" onClick={onLogout}><LogOut size={16}/>Sign out</button>
      </header>
      <main className="content">
        <p className="eyebrow">{view === 'Devices' ? 'Site A / Devices' : user.role + ' workspace'}</p>
        <h1>{view === 'Devices' ? 'Stations' : view}</h1>
        {children}
      </main>
      <footer className="license-footer">© 2026 Jara Power contributors · <a href="/license.txt" rel="license noopener" target="_blank">MIT License</a></footer>
    </div>
  )
}
