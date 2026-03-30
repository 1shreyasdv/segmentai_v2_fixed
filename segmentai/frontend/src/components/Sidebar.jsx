import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const NAV_USER = [
  { icon: '⬡', label: 'Dashboard', path: '/dashboard' },
  { icon: '◈', label: 'Upload Data', path: '/dashboard', tab: 'upload' },
  { icon: '◎', label: 'My Results', path: '/dashboard', tab: 'results' },
  { icon: '◇', label: 'History', path: '/dashboard', tab: 'history' },
]
const NAV_ADMIN = [
  { icon: '⬡', label: 'Overview', path: '/admin', tab: 'overview' },
  { icon: '◈', label: 'Uploads', path: '/admin', tab: 'uploads' },
  { icon: '◎', label: 'Users', path: '/admin', tab: 'users' },
  { icon: '◇', label: 'Analytics', path: '/admin', tab: 'stats' },
  { icon: '⚙', label: 'Settings', path: '/admin', tab: 'settings' },
]

export default function Sidebar({ activeTab, onTabChange }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [collapsed, setCollapsed] = useState(false)
  const isAdmin = user?.role === 'admin'
  const navItems = isAdmin ? NAV_ADMIN : NAV_USER

  const w = collapsed ? '68px' : '260px'

  return (
    <aside style={{
      width: w, minHeight: '100vh', background: 'var(--bg-surface)',
      borderRight: '1px solid var(--border)', position: 'fixed', left: 0, top: 0, bottom: 0,
      display: 'flex', flexDirection: 'column', zIndex: 100,
      transition: 'width 0.3s cubic-bezier(0.4,0,0.2,1)', overflow: 'hidden',
    }}>
      {/* Header gradient bar */}
      <div style={{
        height: '3px',
        background: 'linear-gradient(90deg, var(--accent-violet) 0%, var(--accent-cyan) 50%, var(--accent-pink) 100%)',
        backgroundSize: '200% 100%',
        animation: 'shimmer 3s linear infinite',
      }} />

      {/* Logo */}
      <div style={{ padding: '20px 16px 16px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        {!collapsed && (
          <div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem', fontWeight: 900, letterSpacing: '0.05em' }}>
              <span style={{ color: 'var(--accent-violet-bright)' }}>SEGMENT</span>
              <span style={{ color: 'var(--accent-cyan)' }}>AI</span>
            </div>
            <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', letterSpacing: '0.15em', textTransform: 'uppercase', marginTop: 2 }}>
              Intelligence Platform
            </div>
          </div>
        )}
        {collapsed && (
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '1rem', fontWeight: 900, color: 'var(--accent-violet-bright)', margin: '0 auto' }}>S</div>
        )}
        <button onClick={() => setCollapsed(!collapsed)} style={{
          background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '6px',
          width: '28px', height: '28px', cursor: 'pointer', color: 'var(--text-secondary)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.7rem',
          transition: 'all 0.2s', flexShrink: 0,
        }}>
          {collapsed ? '▶' : '◀'}
        </button>
      </div>

      {/* User pill */}
      {!collapsed && (
        <div style={{ padding: '12px 16px', margin: '12px 12px 0', background: 'var(--bg-card)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: 36, height: 36, borderRadius: '50%',
              background: 'linear-gradient(135deg, var(--accent-violet) 0%, var(--accent-cyan) 100%)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontWeight: 700, fontSize: '0.9rem', flexShrink: 0,
            }}>
              {user?.name?.[0]?.toUpperCase()}
            </div>
            <div style={{ overflow: 'hidden' }}>
              <div style={{ fontSize: '0.82rem', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {user?.name}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
                <span className={`badge ${isAdmin ? 'badge-violet' : 'badge-cyan'}`} style={{ fontSize: '0.6rem', padding: '1px 7px' }}>
                  {isAdmin ? '⚡ Admin' : '● User'}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
      {collapsed && (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '12px 0 0' }}>
          <div style={{
            width: 36, height: 36, borderRadius: '50%',
            background: 'linear-gradient(135deg, var(--accent-violet) 0%, var(--accent-cyan) 100%)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontWeight: 700, fontSize: '0.9rem',
          }}>{user?.name?.[0]?.toUpperCase()}</div>
        </div>
      )}

      {/* Nav */}
      <nav style={{ flex: 1, padding: '16px 8px', display: 'flex', flexDirection: 'column', gap: 2 }}>
        {!collapsed && (
          <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.12em', padding: '0 8px 8px' }}>
            Navigation
          </div>
        )}
        {navItems.map((item) => {
          const isActive = activeTab === item.tab || (!item.tab && activeTab === 'overview')
          return (
            <button key={item.label} onClick={() => onTabChange(item.tab || 'overview')} style={{
              display: 'flex', alignItems: 'center', gap: 10, padding: collapsed ? '10px 0' : '10px 12px',
              borderRadius: 'var(--radius-md)', border: 'none', cursor: 'pointer',
              background: isActive ? 'rgba(124,58,237,0.15)' : 'transparent',
              color: isActive ? 'var(--accent-violet-bright)' : 'var(--text-secondary)',
              fontFamily: 'var(--font-body)', fontSize: '0.875rem', fontWeight: isActive ? 600 : 400,
              transition: 'all 0.2s', borderLeft: isActive ? '2px solid var(--accent-violet)' : '2px solid transparent',
              justifyContent: collapsed ? 'center' : 'flex-start', width: '100%',
            }}>
              <span style={{ fontSize: '1rem', flexShrink: 0 }}>{item.icon}</span>
              {!collapsed && <span>{item.label}</span>}
              {!collapsed && isActive && <span style={{ marginLeft: 'auto', width: 6, height: 6, borderRadius: '50%', background: 'var(--accent-violet-bright)' }} />}
            </button>
          )
        })}
      </nav>

      {/* Footer */}
      <div style={{ padding: '12px 8px', borderTop: '1px solid var(--border)' }}>
        {!collapsed && (
          <div style={{ padding: '6px 12px', fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: 4 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>API Status</span>
              <span style={{ color: 'var(--accent-green)' }}>● Online</span>
            </div>
          </div>
        )}
        <button onClick={logout} style={{
          display: 'flex', alignItems: 'center', gap: 8, padding: collapsed ? '10px 0' : '10px 12px',
          borderRadius: 'var(--radius-md)', border: 'none', cursor: 'pointer',
          background: 'transparent', color: 'var(--accent-red)', fontFamily: 'var(--font-body)',
          fontSize: '0.875rem', width: '100%', transition: 'all 0.2s',
          justifyContent: collapsed ? 'center' : 'flex-start',
        }} onMouseEnter={e => e.currentTarget.style.background = 'rgba(239,68,68,0.1)'}
          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
          <span>⏻</span>
          {!collapsed && <span>Sign Out</span>}
        </button>
      </div>
    </aside>
  )
}
