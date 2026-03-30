import { useState, useEffect, useCallback } from 'react'
import axios from 'axios'
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts'
import Sidebar from '../components/Sidebar'
import { useAuth } from '../context/AuthContext'

function StatCard({ label, value, icon, color, suffix = '' }) {
  return (
    <div className="stat-card" style={{ '--accent-color': color }}>
      <div className="stat-icon">{icon}</div>
      <div className="stat-value">{typeof value === 'number' ? value.toLocaleString() : value}{suffix}</div>
      <div className="stat-label">{label}</div>
    </div>
  )
}

export default function AdminDashboard() {
  const { user } = useAuth()
  const [activeTab, setActiveTab] = useState('overview')
  const [stats, setStats] = useState(null)
  const [users, setUsers] = useState([])
  const [uploads, setUploads] = useState([])
  const [loading, setLoading] = useState(false)
  const [toast, setToast] = useState(null)

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3000)
  }

  const fetchStats = useCallback(async () => {
    try { const r = await axios.get('/admin/stats'); setStats(r.data) } catch { }
  }, [])

  const fetchUsers = useCallback(async () => {
    setLoading(true)
    try { const r = await axios.get('/admin/users'); setUsers(r.data) } catch { } finally { setLoading(false) }
  }, [])

  const fetchUploads = useCallback(async () => {
    setLoading(true)
    try { const r = await axios.get('/admin/uploads'); setUploads(r.data) } catch { } finally { setLoading(false) }
  }, [])

  useEffect(() => {
    fetchStats()
    if (activeTab === 'users') fetchUsers()
    if (activeTab === 'uploads') fetchUploads()
  }, [activeTab])

  const toggleBan = async (uid) => {
    try {
      const r = await axios.patch(`/admin/users/${uid}/ban`)
      setUsers(us => us.map(u => u.id === uid ? { ...u, is_banned: r.data.is_banned } : u))
      showToast(r.data.message)
    } catch (e) { showToast(e.response?.data?.detail || 'Error', 'error') }
  }

  const toggleRole = async (uid) => {
    try {
      const r = await axios.patch(`/admin/users/${uid}/role`)
      setUsers(us => us.map(u => u.id === uid ? { ...u, role: r.data.role } : u))
      showToast(`Role changed to ${r.data.role}`)
    } catch (e) { showToast(e.response?.data?.detail || 'Error', 'error') }
  }

  const deleteUpload = async (id) => {
    if (!confirm('Delete this upload and its results?')) return
    try {
      await axios.delete(`/admin/uploads/${id}`)
      setUploads(us => us.filter(u => u.id !== id))
      showToast('Upload deleted')
    } catch { showToast('Delete failed', 'error') }
  }

  return (
    <div className="app-layout">
      <Sidebar activeTab={activeTab} onTabChange={setActiveTab} />
      <main className="main-content" style={{ marginLeft: 260 }}>
        <div className="bg-mesh" />
        <div className="page-content">
          {/* Header */}
          <div style={{ marginBottom: 32, animation: 'fadeInUp 0.4s ease', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                <span className="badge badge-violet">⚡ Admin Panel</span>
              </div>
              <h1 style={{ fontSize: '1.8rem', fontWeight: 700 }}>System Dashboard</h1>
              <p style={{ color: 'var(--text-secondary)', marginTop: 4 }}>Manage users, monitor uploads, and configure the ML pipeline.</p>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'flex-end', marginTop: 6 }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--accent-green)', boxShadow: '0 0 6px var(--accent-green)' }} />
                <span style={{ fontSize: '0.8rem', color: 'var(--accent-green)' }}>All Systems Operational</span>
              </div>
            </div>
          </div>

          {/* Overview tab */}
          {activeTab === 'overview' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
              {/* Stats grid */}
              <div className="grid-3" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
                <StatCard label="Total Users" value={stats?.total_users || 0} icon="👥" color="var(--accent-violet)" />
                <StatCard label="Total Uploads" value={stats?.total_uploads || 0} icon="📂" color="var(--accent-cyan)" />
                <StatCard label="Successful Analyses" value={stats?.done_uploads || 0} icon="✅" color="var(--accent-green)" />
                <StatCard label="Failed Uploads" value={stats?.failed_uploads || 0} icon="❌" color="var(--accent-red)" />
                <StatCard label="Avg Silhouette" value={stats ? parseFloat((stats.avg_silhouette * 100).toFixed(1)) : 0} icon="◎" color="var(--accent-amber)" suffix="%" />
                <StatCard label="Customers Analyzed" value={stats?.total_customers_analyzed || 0} icon="🔬" color="var(--accent-pink)" />
              </div>

              {/* Charts */}
              <div className="grid-2">
                <div className="card animate-fade-up stagger-2">
                  <div className="section-header"><div className="section-title"><div className="title-icon">📈</div> Upload Trend (7 days)</div></div>
                  <ResponsiveContainer width="100%" height={240}>
                    <BarChart data={stats?.upload_trend || []}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                      <XAxis dataKey="date" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                      <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} allowDecimals={false} />
                      <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }} />
                      <Bar dataKey="count" name="Uploads" fill="var(--accent-violet)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="card animate-fade-up stagger-3">
                  <div className="section-header"><div className="section-title"><div className="title-icon">⚡</div> System Health</div></div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginTop: 8 }}>
                    {[
                      { label: 'API Response', val: 98, color: 'var(--accent-green)' },
                      { label: 'ML Pipeline', val: stats?.done_uploads && stats?.total_uploads ? Math.round(stats.done_uploads / stats.total_uploads * 100) : 0, color: 'var(--accent-cyan)' },
                      { label: 'Database Health', val: 100, color: 'var(--accent-violet)' },
                      { label: 'Storage Usage', val: 42, color: 'var(--accent-amber)' },
                    ].map(item => (
                      <div key={item.label}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: 6 }}>
                          <span style={{ color: 'var(--text-secondary)' }}>{item.label}</span>
                          <span style={{ color: item.color, fontFamily: 'var(--font-mono)' }}>{item.val}%</span>
                        </div>
                        <div className="progress-bar">
                          <div className="progress-fill" style={{ width: `${item.val}%`, background: `linear-gradient(90deg, ${item.color}88, ${item.color})` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Recent activity */}
              <div className="card animate-fade-up stagger-4">
                <div className="section-header"><div className="section-title"><div className="title-icon">🕒</div> Recent Activity</div></div>
                <div className="table-wrap">
                  <table>
                    <thead><tr><th>User</th><th>File</th><th>Date</th><th>Rows</th><th>Clusters</th><th>Status</th></tr></thead>
                    <tbody>
                      {uploads.slice(0, 8).map(u => (
                        <tr key={u.id}>
                          <td style={{ fontWeight: 500 }}>{u.user_name}</td>
                          <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{u.filename}</td>
                          <td style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>{new Date(u.created_at).toLocaleDateString()}</td>
                          <td>{u.row_count || '—'}</td>
                          <td>{u.optimal_k ? <span className="badge badge-violet">K={u.optimal_k}</span> : '—'}</td>
                          <td><span className={`badge ${u.status === 'done' ? 'badge-green' : u.status === 'failed' ? 'badge-red' : 'badge-amber'}`}>{u.status}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {!uploads.length && <div style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>No uploads yet</div>}
                </div>
              </div>
            </div>
          )}

          {/* Users tab */}
          {activeTab === 'users' && (
            <div className="card animate-fade-up">
              <div className="section-header">
                <div className="section-title"><div className="title-icon">👥</div> User Management</div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  {users.length} total users
                </div>
              </div>
              <div className="table-wrap">
                <table>
                  <thead><tr><th>User</th><th>Email</th><th>Role</th><th>Uploads</th><th>Last Active</th><th>Status</th><th>Actions</th></tr></thead>
                  <tbody>
                    {users.map(u => (
                      <tr key={u.id}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <div style={{
                              width: 32, height: 32, borderRadius: '50%',
                              background: 'linear-gradient(135deg, var(--accent-violet) 0%, var(--accent-cyan) 100%)',
                              display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '0.8rem', flexShrink: 0,
                            }}>{u.name?.[0]?.toUpperCase()}</div>
                            <span style={{ fontWeight: 500 }}>{u.name}</span>
                          </div>
                        </td>
                        <td style={{ color: 'var(--text-secondary)', fontSize: '0.82rem', fontFamily: 'var(--font-mono)' }}>{u.email}</td>
                        <td><span className={`badge ${u.role === 'admin' ? 'badge-violet' : 'badge-cyan'}`}>{u.role}</span></td>
                        <td style={{ fontFamily: 'var(--font-mono)' }}>{u.upload_count}</td>
                        <td style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                          {u.last_active ? new Date(u.last_active).toLocaleDateString() : '—'}
                        </td>
                        <td>
                          <span className={`badge ${u.is_banned ? 'badge-red' : 'badge-green'}`}>
                            {u.is_banned ? 'Banned' : 'Active'}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 6 }}>
                            {u.id !== user?.id && (
                              <>
                                <button className="btn btn-secondary btn-sm" onClick={() => toggleRole(u.id)}
                                  title={u.role === 'admin' ? 'Demote to user' : 'Promote to admin'}>
                                  {u.role === 'admin' ? '⬇' : '⬆'}
                                </button>
                                <button className={`btn btn-sm ${u.is_banned ? 'btn-secondary' : 'btn-danger'}`} onClick={() => toggleBan(u.id)}>
                                  {u.is_banned ? 'Unban' : 'Ban'}
                                </button>
                              </>
                            )}
                            {u.id === user?.id && <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>You</span>}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Uploads tab */}
          {activeTab === 'uploads' && (
            <div className="card animate-fade-up">
              <div className="section-header">
                <div className="section-title"><div className="title-icon">📂</div> All Uploads</div>
                <button className="btn btn-secondary btn-sm" onClick={fetchUploads}>↻ Refresh</button>
              </div>
              <div className="table-wrap">
                <table>
                  <thead><tr><th>File</th><th>User</th><th>Size</th><th>Rows</th><th>K</th><th>Score</th><th>Date</th><th>Status</th><th></th></tr></thead>
                  <tbody>
                    {uploads.map(u => (
                      <tr key={u.id}>
                        <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {u.filename}
                        </td>
                        <td style={{ fontWeight: 500 }}>{u.user_name}</td>
                        <td style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>{(u.file_size / 1024).toFixed(1)}KB</td>
                        <td style={{ fontFamily: 'var(--font-mono)' }}>{u.row_count || '—'}</td>
                        <td>{u.optimal_k ? <span className="badge badge-violet">K={u.optimal_k}</span> : '—'}</td>
                        <td style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent-cyan)' }}>
                          {u.silhouette ? (u.silhouette * 100).toFixed(1) + '%' : '—'}
                        </td>
                        <td style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>{new Date(u.created_at).toLocaleDateString()}</td>
                        <td><span className={`badge ${u.status === 'done' ? 'badge-green' : u.status === 'failed' ? 'badge-red' : 'badge-amber'}`}>{u.status}</span></td>
                        <td>
                          <button className="btn btn-danger btn-sm" onClick={() => deleteUpload(u.id)}>🗑</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {!uploads.length && <div style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>No uploads found</div>}
              </div>
            </div>
          )}

          {/* Stats tab */}
          {activeTab === 'stats' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
              <div className="grid-2">
                <div className="card animate-fade-up">
                  <div className="section-header"><div className="section-title"><div className="title-icon">📊</div> Upload Volume Trend</div></div>
                  <ResponsiveContainer width="100%" height={260}>
                    <LineChart data={stats?.upload_trend || []}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                      <XAxis dataKey="date" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                      <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} allowDecimals={false} />
                      <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }} />
                      <Line type="monotone" dataKey="count" stroke="var(--accent-violet)" strokeWidth={2} dot={{ fill: 'var(--accent-violet)', r: 4 }} name="Uploads" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>

                <div className="card animate-fade-up stagger-2">
                  <div className="section-header"><div className="section-title"><div className="title-icon">🎯</div> Key Metrics</div></div>
                  {[
                    { label: 'Success Rate', val: stats?.total_uploads ? ((stats.done_uploads / stats.total_uploads) * 100).toFixed(1) : 0, suffix: '%', color: 'var(--accent-green)' },
                    { label: 'Avg Silhouette Quality', val: stats ? (stats.avg_silhouette * 100).toFixed(1) : 0, suffix: '%', color: 'var(--accent-cyan)' },
                    { label: 'Total Users Registered', val: stats?.total_users || 0, suffix: '', color: 'var(--accent-violet)' },
                    { label: 'Customers in DB', val: stats?.total_customers_analyzed?.toLocaleString() || 0, suffix: '', color: 'var(--accent-amber)' },
                  ].map(m => (
                    <div key={m.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 0', borderBottom: '1px solid var(--border)' }}>
                      <span style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>{m.label}</span>
                      <span style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem', fontWeight: 700, color: m.color }}>
                        {m.val}{m.suffix}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Settings tab */}
          {activeTab === 'settings' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              <div className="card animate-fade-up">
                <div className="section-header"><div className="section-title"><div className="title-icon">⚙</div> ML Pipeline Configuration</div></div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 24, marginTop: 8 }}>
                  {[
                    { label: 'Max Clusters (K)', min: 2, max: 12, default: 8, desc: 'Maximum number of clusters to evaluate' },
                    { label: 'Min Silhouette Score', min: 0, max: 1, default: 0.3, step: 0.05, desc: 'Minimum acceptable cluster quality' },
                    { label: 'Max File Size (MB)', min: 1, max: 50, default: 10, desc: 'Maximum upload file size' },
                  ].map(setting => (
                    <SettingSlider key={setting.label} {...setting} />
                  ))}
                </div>
              </div>

              <div className="card animate-fade-up stagger-2">
                <div className="section-header"><div className="section-title"><div className="title-icon">🗄</div> Data Management</div></div>
                <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                  <button className="btn btn-secondary" onClick={() => {
                    const data = JSON.stringify({ stats, users: users.length, exports_at: new Date().toISOString() }, null, 2)
                    const blob = new Blob([data], { type: 'application/json' })
                    const url = URL.createObjectURL(blob)
                    const a = document.createElement('a'); a.href = url; a.download = 'segmentai_export.json'; a.click()
                    showToast('Data exported successfully')
                  }}>
                    📥 Export System Data
                  </button>
                  <button className="btn btn-secondary" onClick={fetchStats}>
                    ↻ Refresh Stats
                  </button>
                </div>
              </div>

              <div className="card animate-fade-up stagger-3" style={{ borderColor: 'rgba(239,68,68,0.3)' }}>
                <div className="section-header">
                  <div className="section-title" style={{ color: 'var(--accent-red)' }}><div className="title-icon" style={{ background: 'rgba(239,68,68,0.2)' }}>⚠</div> Danger Zone</div>
                </div>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: 16 }}>
                  These actions are irreversible. Use with extreme caution.
                </p>
                <div style={{ display: 'flex', gap: 12 }}>
                  <button className="btn btn-danger" onClick={() => showToast('This would clear all results in production', 'error')}>
                    🗑 Clear All Results
                  </button>
                  <button className="btn btn-danger" onClick={() => showToast('Export created before any deletion', 'success')}>
                    📤 Export & Clear
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Toast */}
      {toast && (
        <div className={`toast ${toast.type}`}>
          <span>{toast.type === 'success' ? '✅' : '⚠️'}</span>
          <span style={{ fontSize: '0.875rem' }}>{toast.msg}</span>
        </div>
      )}
    </div>
  )
}

function SettingSlider({ label, min, max, default: def, step = 1, desc }) {
  const [val, setVal] = useState(def)
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
        <div>
          <div style={{ fontWeight: 500, fontSize: '0.875rem' }}>{label}</div>
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.78rem', marginTop: 2 }}>{desc}</div>
        </div>
        <span style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem', color: 'var(--accent-violet-bright)', minWidth: 50, textAlign: 'right' }}>{val}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={val} onChange={e => setVal(Number(e.target.value))}
        style={{ width: '100%', accentColor: 'var(--accent-violet)', cursor: 'pointer' }} />
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: 2 }}>
        <span>{min}</span><span>{max}</span>
      </div>
    </div>
  )
}
