import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Login() {
  const [mode, setMode] = useState('login')
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { login, register } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      let user
      if (mode === 'login') {
        user = await login(form.email, form.password)
      } else {
        if (!form.name.trim()) { setError('Name is required'); setLoading(false); return }
        user = await register(form.name, form.email, form.password)
      }
      navigate(user.role === 'admin' ? '/admin' : '/dashboard')
    } catch (err) {
      setError(err.response?.data?.detail || 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', background: 'var(--bg-base)', position: 'relative', overflow: 'hidden' }}>
      {/* Animated background */}
      <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
        {/* Grid lines */}
        <div style={{
          position: 'absolute', inset: 0,
          backgroundImage: `linear-gradient(rgba(124,58,237,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(124,58,237,0.05) 1px, transparent 1px)`,
          backgroundSize: '60px 60px',
        }} />
        {/* Orbs */}
        <div style={{
          position: 'absolute', width: 700, height: 700, borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(124,58,237,0.15) 0%, transparent 70%)',
          top: -200, right: -100, animation: 'drift1 20s ease-in-out infinite',
        }} />
        <div style={{
          position: 'absolute', width: 500, height: 500, borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(6,182,212,0.1) 0%, transparent 70%)',
          bottom: -100, left: -100, animation: 'drift2 25s ease-in-out infinite',
        }} />
        {/* Floating particles */}
        {[...Array(20)].map((_, i) => (
          <div key={i} style={{
            position: 'absolute',
            width: Math.random() * 3 + 1,
            height: Math.random() * 3 + 1,
            borderRadius: '50%',
            background: i % 2 === 0 ? 'var(--accent-violet)' : 'var(--accent-cyan)',
            left: `${Math.random() * 100}%`,
            top: `${Math.random() * 100}%`,
            opacity: Math.random() * 0.5 + 0.1,
            animation: `drift${i % 2 + 1} ${15 + Math.random() * 15}s ease-in-out infinite`,
            animationDelay: `${Math.random() * 10}s`,
          }} />
        ))}
      </div>

      {/* Left panel - Branding */}
      <div style={{
        flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center',
        padding: '60px', position: 'relative',
      }}>
        <div style={{ maxWidth: 480, animation: 'fadeInUp 0.6s ease' }}>
          {/* Logo */}
          <div style={{ marginBottom: 40 }}>
            <div style={{
              fontFamily: 'var(--font-display)', fontSize: '3rem', fontWeight: 900,
              letterSpacing: '0.08em', lineHeight: 1,
            }}>
              <span style={{ color: 'var(--accent-violet-bright)' }}>SEGMENT</span>
              <br />
              <span style={{ color: 'var(--accent-cyan)' }}>AI</span>
            </div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.7rem', color: 'var(--text-muted)', letterSpacing: '0.25em', marginTop: 8 }}>
              CUSTOMER INTELLIGENCE PLATFORM
            </div>
          </div>

          {/* Features list */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20, marginBottom: 40 }}>
            {[
              { icon: '◈', color: 'var(--accent-violet-bright)', title: 'ML-Powered Segmentation', desc: 'Auto K-Means clustering with PCA visualization' },
              { icon: '◎', color: 'var(--accent-cyan)', title: 'Real-time Analysis', desc: 'Background processing with live status updates' },
              { icon: '◇', color: 'var(--accent-green)', title: 'Smart Insights', desc: 'Marketing strategies generated per segment' },
            ].map(f => (
              <div key={f.title} style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
                <div style={{
                  width: 36, height: 36, borderRadius: 8, flexShrink: 0,
                  background: `${f.color}22`, border: `1px solid ${f.color}44`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: f.color, fontSize: '1rem',
                }}>{f.icon}</div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{f.title}</div>
                  <div style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', marginTop: 2 }}>{f.desc}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Stats strip */}
          <div style={{ display: 'flex', gap: 32, marginTop: 8 }}>
            {[
              { val: '150+', label: 'Customers Analyzed' },
              { val: '6', label: 'Segments Found' },
              { val: '98%', label: 'ML Accuracy' },
            ].map(s => (
              <div key={s.label}>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem', fontWeight: 700, color: 'var(--accent-violet-bright)' }}>{s.val}</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 2 }}>{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right panel - Form */}
      <div style={{
        width: 480, display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: '40px', position: 'relative',
      }}>
        <div style={{
          background: 'var(--bg-surface)', border: '1px solid var(--border)',
          borderRadius: 'var(--radius-xl)', padding: '40px', width: '100%',
          boxShadow: '0 25px 80px rgba(0,0,0,0.6)',
          animation: 'fadeInUp 0.5s ease',
        }}>
          {/* Top accent */}
          <div style={{
            height: 2, background: 'linear-gradient(90deg, var(--accent-violet) 0%, var(--accent-cyan) 100%)',
            borderRadius: '1px', marginBottom: 32,
          }} />

          <h2 style={{ fontSize: '1.4rem', fontWeight: 700, marginBottom: 4 }}>
            {mode === 'login' ? 'Welcome back' : 'Create account'}
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: 32 }}>
            {mode === 'login' ? 'Sign in to your workspace' : 'Start segmenting customers today'}
          </p>

          {/* Mode toggle */}
          <div className="tabs" style={{ marginBottom: 28 }}>
            <button className={`tab ${mode === 'login' ? 'active' : ''}`} onClick={() => { setMode('login'); setError('') }} style={{ flex: 1 }}>
              Sign In
            </button>
            <button className={`tab ${mode === 'register' ? 'active' : ''}`} onClick={() => { setMode('register'); setError('') }} style={{ flex: 1 }}>
              Register
            </button>
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {mode === 'register' && (
              <div className="input-group" style={{ animation: 'fadeInUp 0.3s ease' }}>
                <label className="input-label">Full Name</label>
                <input className="input" type="text" placeholder="John Doe" value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })} required />
              </div>
            )}
            <div className="input-group">
              <label className="input-label">Email Address</label>
              <input className="input" type="email" placeholder="you@example.com" value={form.email}
                onChange={e => setForm({ ...form, email: e.target.value })} required />
            </div>
            <div className="input-group">
              <label className="input-label">Password</label>
              <input className="input" type="password" placeholder="••••••••" value={form.password}
                onChange={e => setForm({ ...form, password: e.target.value })} required />
            </div>

            {error && (
              <div style={{
                background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)',
                borderRadius: 'var(--radius-md)', padding: '10px 14px',
                color: 'var(--accent-red)', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: 8,
              }}>
                ⚠ {error}
              </div>
            )}

            <button type="submit" className="btn btn-primary btn-lg" disabled={loading}
              style={{ justifyContent: 'center', marginTop: 4, position: 'relative', overflow: 'hidden' }}>
              {loading ? (
                <><span style={{ width: 18, height: 18, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin 0.8s linear infinite', display: 'inline-block' }} />
                  Processing...</>
              ) : mode === 'login' ? '⚡ Sign In' : '🚀 Create Account'}
            </button>
          </form>

          <div style={{ textAlign: 'center', marginTop: 20, fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            {mode === 'login' ? "Don't have an account? " : "Already have an account? "}
            <button onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError('') }}
              style={{ background: 'none', border: 'none', color: 'var(--accent-violet-bright)', cursor: 'pointer', fontFamily: 'var(--font-body)', fontSize: '0.78rem' }}>
              {mode === 'login' ? 'Register' : 'Sign in'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
