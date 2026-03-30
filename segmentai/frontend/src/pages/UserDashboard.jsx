import { useState, useEffect, useRef, useCallback } from 'react'
import axios from 'axios'
import {
  ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, BarChart, Bar, Legend
} from 'recharts'
import Sidebar from '../components/Sidebar'
import { useAuth } from '../context/AuthContext'

const SEG_COLORS = ['#7c3aed', '#06b6d4', '#f59e0b', '#10b981', '#ef4444', '#ec4899', '#8b5cf6', '#14b8a6']

// ─── Count-up hook ────────────────────────────────────────────────────────────
function useCountUp(target, duration = 1200) {
  const [val, setVal] = useState(0)
  useEffect(() => {
    if (!target) return
    let start = 0
    const step = target / (duration / 16)
    const timer = setInterval(() => {
      start += step
      if (start >= target) { setVal(target); clearInterval(timer) }
      else setVal(Math.floor(start))
    }, 16)
    return () => clearInterval(timer)
  }, [target])
  return val
}

// ─── Stat Card ────────────────────────────────────────────────────────────────
function StatCard({ label, value, icon, color, suffix = '', delay = 0 }) {
  const animated = useCountUp(typeof value === 'number' ? value : 0)
  return (
    <div className="stat-card animate-fade-up" style={{ '--accent-color': color, animationDelay: `${delay}s` }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: 10 }}>
            {label}
          </div>
          <div style={{
            fontFamily: 'var(--font-display)', fontSize: '2rem', fontWeight: 700,
            background: `linear-gradient(135deg, #fff 0%, ${color} 100%)`,
            WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text',
          }}>
            {typeof value === 'number' ? animated.toLocaleString() : value}{suffix}
          </div>
        </div>
        <div style={{
          width: 40, height: 40, borderRadius: 10, background: `${color}18`,
          border: `1px solid ${color}33`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.1rem',
        }}>{icon}</div>
      </div>
    </div>
  )
}

// ─── Upload Zone ──────────────────────────────────────────────────────────────
function UploadZone({ onUpload }) {
  const [dragging, setDragging] = useState(false)
  const [file, setFile] = useState(null)
  const [status, setStatus] = useState(null)
  const [progress, setProgress] = useState(0)
  const [errorMsg, setErrorMsg] = useState('')
  const fileRef = useRef()
  const pollRef = useRef()

  const pollStatus = useCallback((id) => {
    let attempts = 0
    pollRef.current = setInterval(async () => {
      attempts++
      try {
        const r = await axios.get(`/uploads/status/${id}`)
        if (r.data.status === 'done') {
          clearInterval(pollRef.current)
          setStatus('done'); setProgress(100); onUpload()
        } else if (r.data.status === 'failed') {
          clearInterval(pollRef.current)
          setStatus('error'); setErrorMsg(r.data.error || 'Processing failed')
        }
      } catch { }
      if (attempts > 60) clearInterval(pollRef.current)
    }, 2000)
  }, [onUpload])

  const handleFile = async (f) => {
    if (!f?.name.endsWith('.csv')) { setErrorMsg('Only CSV files accepted'); return }
    setFile(f); setErrorMsg(''); setProgress(0); setStatus('uploading')
    const fd = new FormData(); fd.append('file', f)
    try {
      const progInterval = setInterval(() => setProgress(p => Math.min(p + 6, 85)), 200)
      const r = await axios.post('/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
      clearInterval(progInterval)
      setProgress(90); setStatus('processing'); pollStatus(r.data.upload_id)
    } catch (e) {
      setStatus('error'); setErrorMsg(e.response?.data?.detail || 'Upload failed')
    }
  }

  const reset = () => { setStatus(null); setFile(null); setProgress(0); setErrorMsg('') }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div
        onClick={() => !status && fileRef.current.click()}
        onDragOver={e => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={e => { e.preventDefault(); setDragging(false); handleFile(e.dataTransfer.files[0]) }}
        style={{
          border: `2px dashed ${dragging ? 'var(--accent-violet)' : status === 'done' ? 'var(--accent-green)' : status === 'error' ? 'var(--accent-red)' : 'var(--border-bright)'}`,
          borderRadius: 'var(--radius-lg)', padding: '52px 32px', textAlign: 'center',
          cursor: status ? 'default' : 'pointer', transition: 'all 0.3s',
          background: dragging ? 'rgba(124,58,237,0.06)' : 'var(--bg-input)',
        }}>
        <input ref={fileRef} type="file" accept=".csv" style={{ display: 'none' }} onChange={e => handleFile(e.target.files[0])} />

        {!status && (
          <div>
            <div style={{ fontSize: '3.5rem', marginBottom: 16 }}>{dragging ? '📂' : '⬆️'}</div>
            <div style={{ fontWeight: 700, fontSize: '1.05rem', marginBottom: 8 }}>
              {dragging ? 'Drop it here!' : 'Drop your CSV file here'}
            </div>
            <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: 20 }}>
              or click to browse • Max 10MB
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 8, flexWrap: 'wrap' }}>
              {['age', 'income', 'spending_score', 'frequency'].map(tag => (
                <span key={tag} style={{ padding: '3px 10px', borderRadius: 20, fontSize: '0.7rem', background: 'rgba(124,58,237,0.12)', border: '1px solid rgba(124,58,237,0.25)', color: 'var(--accent-violet-bright)' }}>✓ {tag}</span>
              ))}
            </div>
          </div>
        )}

        {(status === 'uploading' || status === 'processing') && (
          <div>
            {status === 'processing' && (
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 20 }}>
                <div className="ml-spinner"><div className="ml-spinner-ring" /><div className="ml-spinner-ring" /><div className="ml-spinner-ring" /></div>
              </div>
            )}
            {status === 'uploading' && <div style={{ fontSize: '2.5rem', marginBottom: 16 }}>📤</div>}
            <div style={{ fontWeight: 600, marginBottom: 4 }}>
              {status === 'uploading' ? `Uploading ${file?.name}` : 'Running ML Pipeline'}
            </div>
            <div style={{ color: 'var(--text-secondary)', fontSize: '0.82rem', marginBottom: 18 }}>
              {status === 'uploading' ? `${(file?.size / 1024).toFixed(1)} KB` : 'K-Means · PCA · Segment analysis…'}
            </div>
            <div style={{ maxWidth: 340, margin: '0 auto' }}>
              <div className="progress-bar" style={{ height: 8, borderRadius: 4 }}>
                <div className="progress-fill" style={{ width: `${progress}%`, transition: status === 'processing' ? 'width 2s' : 'width 0.3s' }} />
              </div>
            </div>
          </div>
        )}

        {status === 'done' && (
          <div>
            <div style={{ fontSize: '3rem', marginBottom: 12 }}>✅</div>
            <div style={{ fontWeight: 700, color: 'var(--accent-green)', marginBottom: 8 }}>Analysis Complete!</div>
            <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: 20 }}>{file?.name} processed</div>
            <button className="btn btn-secondary btn-sm" onClick={reset}>Upload Another</button>
          </div>
        )}

        {status === 'error' && (
          <div>
            <div style={{ fontSize: '2.5rem', marginBottom: 12 }}>⚠️</div>
            <div style={{ color: 'var(--accent-red)', fontWeight: 600, marginBottom: 8 }}>{errorMsg}</div>
            <button className="btn btn-secondary btn-sm" onClick={reset}>Try Again</button>
          </div>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        {[
          { icon: '1️⃣', text: 'CSV with numeric columns (age, income, score…)' },
          { icon: '2️⃣', text: 'Minimum 5 rows required for clustering' },
          { icon: '3️⃣', text: 'Algorithm auto-selects optimal K clusters' },
          { icon: '4️⃣', text: 'Results appear in My Results tab' },
        ].map(s => (
          <div key={s.icon} style={{ display: 'flex', gap: 10, padding: '10px 12px', background: 'var(--bg-card)', borderRadius: 10, border: '1px solid var(--border)', fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
            <span>{s.icon}</span><span>{s.text}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── Custom label rendered INSIDE each donut slice ────────────────────────────
const RADIAN = Math.PI / 180
function DonutLabel({ cx, cy, midAngle, innerRadius, outerRadius, percent }) {
  if (percent < 0.05) return null
  const r = innerRadius + (outerRadius - innerRadius) * 0.55
  const x = cx + r * Math.cos(-midAngle * RADIAN)
  const y = cy + r * Math.sin(-midAngle * RADIAN)
  return (
    <text x={x} y={y} fill="white" textAnchor="middle" dominantBaseline="central"
      style={{ fontSize: '0.7rem', fontWeight: 700, fontFamily: 'Space Grotesk, sans-serif', pointerEvents: 'none' }}>
      {`${(percent * 100).toFixed(0)}%`}
    </text>
  )
}

// ─── Custom Scatter Tooltip ───────────────────────────────────────────────────
function ScatterTip({ active, payload }) {
  if (!active || !payload?.length) return null
  const d = payload[0]?.payload
  return (
    <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-bright)', borderRadius: 8, padding: '8px 12px', fontSize: '0.75rem' }}>
      <div style={{ color: 'var(--text-muted)', marginBottom: 3 }}>Cluster {d?.cluster}</div>
      <div>PC1: <b>{d?.x?.toFixed(3)}</b></div>
      <div>PC2: <b>{d?.y?.toFixed(3)}</b></div>
    </div>
  )
}

// ─── Results View ─────────────────────────────────────────────────────────────
function ResultsView({ result }) {
  if (!result) return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 400, gap: 16 }}>
      <div style={{ fontSize: '4rem', opacity: 0.25 }}>🔬</div>
      <h3 style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>No Analysis Yet</h3>
      <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', maxWidth: 320, textAlign: 'center' }}>
        Go to "Upload Data" and upload a CSV to run segmentation.
      </p>
    </div>
  )

  const { segments = [], pca_points = [], elbow_data = [], feature_importance = [] } = result

  // Group PCA by cluster
  const pcaGroups = {}
  pca_points.forEach(p => {
    if (!pcaGroups[p.cluster]) pcaGroups[p.cluster] = []
    pcaGroups[p.cluster].push({ x: p.x, y: p.y, cluster: p.cluster })
  })

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>

      {/* ── Banner ── */}
      <div style={{
        background: 'linear-gradient(135deg, rgba(124,58,237,0.12) 0%, rgba(6,182,212,0.06) 100%)',
        border: '1px solid rgba(124,58,237,0.25)', borderRadius: 'var(--radius-lg)',
        padding: '24px 28px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        flexWrap: 'wrap', gap: 20, animation: 'fadeInUp 0.4s ease',
      }}>
        <div>
          <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: 6 }}>Latest Analysis</div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: 4 }}>{result.filename}</h2>
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>Analyzed: {result.analyzed_on}</div>
        </div>
        <div style={{ display: 'flex', gap: 28 }}>
          {[
            { label: 'Clusters', val: result.optimal_k, color: 'var(--accent-violet-bright)' },
            { label: 'Silhouette', val: `${(result.silhouette * 100).toFixed(1)}%`, color: 'var(--accent-cyan)' },
            { label: 'Customers', val: result.total_customers?.toLocaleString(), color: 'var(--accent-green)' },
            { label: 'Time', val: `${result.processing_time}ms`, color: 'var(--accent-amber)' },
          ].map(m => (
            <div key={m.label} style={{ textAlign: 'center' }}>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', fontWeight: 700, color: m.color }}>{m.val}</div>
              <div style={{ fontSize: '0.62rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginTop: 3 }}>{m.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Segment Cards ── */}
      <section>
        <div className="section-header">
          <div className="section-title"><div className="title-icon">◈</div> Customer Segments</div>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{segments.length} groups identified</span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
          {segments.map((seg, i) => (
            <div key={seg.id} className="card animate-fade-up"
              style={{ borderLeft: `3px solid ${seg.color}`, animationDelay: `${i * 0.07}s`, cursor: 'default' }}
              onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = `0 12px 36px rgba(0,0,0,0.5), 0 0 18px ${seg.color}20` }}
              onMouseLeave={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = '' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                <div style={{ width: 42, height: 42, borderRadius: 10, background: `${seg.color}18`, border: `1px solid ${seg.color}40`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.3rem' }}>{seg.icon}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>{seg.name}</div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: 1 }}>{seg.count?.toLocaleString()} customers</div>
                </div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem', fontWeight: 800, color: seg.color }}>{seg.percentage}%</div>
              </div>
              <div className="progress-bar" style={{ height: 5, marginBottom: 12 }}>
                <div className="progress-fill" style={{ width: `${seg.percentage}%`, background: `linear-gradient(90deg, ${seg.color}70, ${seg.color})` }} />
              </div>
              <div style={{ fontSize: '0.73rem', color: 'var(--text-secondary)', lineHeight: 1.55, padding: '9px 11px', background: 'var(--bg-input)', borderRadius: 8, marginBottom: seg.avg_features ? 10 : 0 }}>
                <span style={{ color: 'var(--text-muted)' }}>Strategy: </span>{seg.strategy}
              </div>
              {seg.avg_features && Object.keys(seg.avg_features).length > 0 && (
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {Object.entries(seg.avg_features).slice(0, 3).map(([k, v]) => (
                    <span key={k} style={{ padding: '2px 9px', borderRadius: 20, fontSize: '0.65rem', background: `${seg.color}12`, border: `1px solid ${seg.color}25`, color: 'var(--text-secondary)' }}>
                      {k.replace(/_/g, ' ')}: <b style={{ color: seg.color }}>{Number(v).toFixed(1)}</b>
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* ── Charts Row 1: PCA Scatter + Donut ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>

        {/* PCA */}
        <div className="card animate-fade-up stagger-2">
          <div className="section-header" style={{ marginBottom: 4 }}>
            <div className="section-title"><div className="title-icon">◎</div> PCA Cluster Plot</div>
          </div>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: 14 }}>Each dot = 1 customer · color = cluster</div>
          <ResponsiveContainer width="100%" height={310}>
            <ScatterChart margin={{ top: 10, right: 20, bottom: 30, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
              <XAxis dataKey="x" type="number" name="PC1"
                tick={{ fill: 'var(--text-muted)', fontSize: 10 }}
                label={{ value: 'Principal Component 1', position: 'insideBottom', offset: -14, fill: 'var(--text-muted)', fontSize: 10 }} />
              <YAxis dataKey="y" type="number" name="PC2"
                tick={{ fill: 'var(--text-muted)', fontSize: 10 }}
                label={{ value: 'PC2', angle: -90, position: 'insideLeft', offset: 12, fill: 'var(--text-muted)', fontSize: 10 }} />
              <Tooltip content={<ScatterTip />} />
              {Object.entries(pcaGroups).map(([cluster, pts]) => {
                const seg = segments[+cluster]
                const color = seg?.color || SEG_COLORS[+cluster % SEG_COLORS.length]
                return (
                  <Scatter key={cluster} name={seg?.name || `Cluster ${cluster}`}
                    data={pts.slice(0, 300)} fill={color} opacity={0.9} r={5} />
                )
              })}
              <Legend iconType="circle" iconSize={9} wrapperStyle={{ fontSize: '0.72rem', paddingTop: 10 }} />
            </ScatterChart>
          </ResponsiveContainer>
        </div>

        {/* Donut */}
        <div className="card animate-fade-up stagger-3">
          <div className="section-header" style={{ marginBottom: 4 }}>
            <div className="section-title"><div className="title-icon">◇</div> Segment Distribution</div>
          </div>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: 8 }}>Customer share per segment</div>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie
                data={segments}
                dataKey="count"
                nameKey="name"
                cx="50%" cy="50%"
                innerRadius={50}
                outerRadius={90}
                paddingAngle={2}
                labelLine={false}
                label={DonutLabel}
              >
                {segments.map((seg, i) => (
                  <Cell key={i} fill={seg.color || SEG_COLORS[i]} stroke="var(--bg-card)" strokeWidth={2} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }}
                formatter={(v, name) => [v?.toLocaleString() + ' customers', name]}
              />
            </PieChart>
          </ResponsiveContainer>
          {/* Clean legend */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            {segments.map((seg, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.73rem' }}>
                <div style={{ width: 9, height: 9, borderRadius: '50%', background: seg.color || SEG_COLORS[i], flexShrink: 0 }} />
                <span style={{ color: 'var(--text-secondary)', flex: 1 }}>{seg.name}</span>
                <span style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-mono)', fontSize: '0.7rem' }}>{seg.count?.toLocaleString()}</span>
                <span style={{ color: seg.color || SEG_COLORS[i], fontWeight: 700, minWidth: 34, textAlign: 'right' }}>{seg.percentage}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Charts Row 2: Elbow + Feature Importance ── */}
      {(elbow_data.length > 0 || feature_importance.length > 0) && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
          {elbow_data.length > 0 && (
            <div className="card animate-fade-up stagger-4">
              <div className="section-header" style={{ marginBottom: 4 }}>
                <div className="section-title"><div className="title-icon">⬡</div> Elbow Curve (Optimal K)</div>
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: 14 }}>Inertia + Silhouette vs number of clusters</div>
              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={elbow_data} margin={{ top: 5, right: 30, bottom: 20, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                  <XAxis dataKey="k" tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                    label={{ value: 'K clusters', position: 'insideBottom', offset: -10, fill: 'var(--text-muted)', fontSize: 10 }} />
                  <YAxis yAxisId="left" tick={{ fill: 'var(--text-muted)', fontSize: 10 }} />
                  <YAxis yAxisId="right" orientation="right" tick={{ fill: 'var(--text-muted)', fontSize: 10 }} domain={[0, 1]} />
                  <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }} />
                  <Line yAxisId="left" type="monotone" dataKey="inertia" stroke="var(--accent-violet)" strokeWidth={2.5}
                    dot={{ fill: 'var(--accent-violet)', r: 5, strokeWidth: 0 }} name="Inertia" />
                  <Line yAxisId="right" type="monotone" dataKey="silhouette" stroke="var(--accent-cyan)" strokeWidth={2.5}
                    dot={{ fill: 'var(--accent-cyan)', r: 5, strokeWidth: 0 }} name="Silhouette" />
                  <Legend wrapperStyle={{ fontSize: '0.75rem', paddingTop: 8 }} iconType="circle" iconSize={8} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}

          {feature_importance.length > 0 && (
            <div className="card animate-fade-up stagger-5">
              <div className="section-header" style={{ marginBottom: 4 }}>
                <div className="section-title"><div className="title-icon">★</div> Feature Importance</div>
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: 14 }}>PCA variance contribution per feature</div>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={feature_importance} layout="vertical" margin={{ top: 5, right: 40, bottom: 5, left: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" horizontal={false} />
                  <XAxis type="number" tick={{ fill: 'var(--text-muted)', fontSize: 10 }} tickFormatter={v => `${(v * 100).toFixed(0)}%`} />
                  <YAxis type="category" dataKey="feature" width={110}
                    tick={{ fill: 'var(--text-secondary)', fontSize: 10 }}
                    tickFormatter={v => v.replace(/_/g, ' ').replace(/\s*\(.*?\)\s*/, '').trim()} />
                  <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }}
                    formatter={v => [`${(v * 100).toFixed(1)}%`, 'Importance']} />
                  <Bar dataKey="importance" radius={[0, 5, 5, 0]}>
                    {feature_importance.map((_, i) => <Cell key={i} fill={SEG_COLORS[i % SEG_COLORS.length]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      )}

      {/* ── Marketing Table ── */}
      <div className="card animate-fade-up stagger-6">
        <div className="section-header">
          <div className="section-title"><div className="title-icon">🎯</div> Marketing Strategy Playbook</div>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Segment</th><th>Size</th><th>Share</th><th>Strategy</th><th>Priority</th></tr>
            </thead>
            <tbody>
              {segments.map((seg, i) => (
                <tr key={seg.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div style={{ width: 10, height: 10, borderRadius: '50%', background: seg.color, flexShrink: 0 }} />
                      <span style={{ fontWeight: 600 }}>{seg.icon} {seg.name}</span>
                    </div>
                  </td>
                  <td style={{ fontFamily: 'var(--font-mono)' }}>{seg.count?.toLocaleString()}</td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{ width: 55, height: 4, background: 'var(--border)', borderRadius: 2, overflow: 'hidden' }}>
                        <div style={{ height: '100%', width: `${seg.percentage}%`, background: seg.color, borderRadius: 2 }} />
                      </div>
                      <span style={{ color: seg.color, fontWeight: 600, fontSize: '0.8rem' }}>{seg.percentage}%</span>
                    </div>
                  </td>
                  <td style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>{seg.strategy}</td>
                  <td>
                    <span style={{
                      padding: '3px 10px', borderRadius: 20, fontSize: '0.68rem', fontWeight: 600,
                      background: i === 0 ? 'rgba(239,68,68,0.15)' : i === 1 ? 'rgba(245,158,11,0.15)' : 'rgba(16,185,129,0.15)',
                      color: i === 0 ? 'var(--accent-red)' : i === 1 ? 'var(--accent-amber)' : 'var(--accent-green)',
                      border: `1px solid ${i === 0 ? 'rgba(239,68,68,0.3)' : i === 1 ? 'rgba(245,158,11,0.3)' : 'rgba(16,185,129,0.3)'}`,
                    }}>
                      {i === 0 ? 'High' : i === 1 ? 'Medium' : 'Normal'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

// ─── History View ─────────────────────────────────────────────────────────────
function HistoryView({ history, onSelect }) {
  if (!history?.length) return (
    <div style={{ textAlign: 'center', padding: '80px 20px' }}>
      <div style={{ fontSize: '3.5rem', opacity: 0.25, marginBottom: 16 }}>📋</div>
      <h3 style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>No uploads yet</h3>
      <p style={{ color: 'var(--text-muted)', marginTop: 8, fontSize: '0.85rem' }}>Your history will appear here after you upload CSVs.</p>
    </div>
  )
  return (
    <div className="card animate-fade-up">
      <div className="section-header">
        <div className="section-title"><div className="title-icon">🕒</div> Upload History</div>
        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{history.length} records</span>
      </div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>#</th><th>File</th><th>Date</th><th>Rows</th><th>Clusters</th><th>Silhouette</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {history.map(u => (
              <tr key={u.id}>
                <td style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: '0.72rem' }}>#{u.id}</td>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span>📄</span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.76rem', maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{u.filename}</span>
                  </div>
                </td>
                <td style={{ color: 'var(--text-secondary)', fontSize: '0.78rem' }}>{new Date(u.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</td>
                <td style={{ fontFamily: 'var(--font-mono)' }}>{u.row_count || '—'}</td>
                <td>{u.optimal_k ? <span style={{ padding: '2px 10px', borderRadius: 20, fontSize: '0.7rem', background: 'rgba(124,58,237,0.15)', color: 'var(--accent-violet-bright)', border: '1px solid rgba(124,58,237,0.3)' }}>K={u.optimal_k}</span> : '—'}</td>
                <td style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent-cyan)', fontSize: '0.8rem' }}>{u.silhouette ? `${(u.silhouette * 100).toFixed(1)}%` : '—'}</td>
                <td><span className={`badge ${u.status === 'done' ? 'badge-green' : u.status === 'failed' ? 'badge-red' : 'badge-amber'}`}>{u.status}</span></td>
                <td>{u.status === 'done' && <button className="btn btn-ghost btn-sm" onClick={() => onSelect(u.id)} style={{ color: 'var(--accent-violet-bright)' }}>View →</button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ─── Overview Tab ─────────────────────────────────────────────────────────────
function OverviewTab({ result, history, onTabChange, onUpload }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 0.9fr', gap: 24 }}>
        {/* Upload card */}
        <div className="card animate-fade-up stagger-1">
          <div className="section-header">
            <div className="section-title"><div className="title-icon">⬆</div> Quick Upload</div>
          </div>
          <UploadZone onUpload={onUpload} />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Latest snapshot */}
          <div className="card animate-fade-up stagger-2">
            <div className="section-header">
              <div className="section-title"><div className="title-icon">◎</div> Latest Snapshot</div>
            </div>
            {result ? (
              <>
                <div style={{ marginBottom: 14, padding: '9px 12px', background: 'var(--bg-input)', borderRadius: 9, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{result.filename}</span>
                  <span className="badge badge-green" style={{ fontSize: '0.62rem' }}>done</span>
                </div>
                {result.segments?.slice(0, 4).map((seg, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                    <span style={{ fontSize: '1rem', flexShrink: 0 }}>{seg.icon}</span>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', marginBottom: 4 }}>
                        <span style={{ fontWeight: 500 }}>{seg.name}</span>
                        <span style={{ color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>{seg.count}</span>
                      </div>
                      <div className="progress-bar" style={{ height: 4 }}>
                        <div className="progress-fill" style={{ width: `${seg.percentage}%`, background: seg.color }} />
                      </div>
                    </div>
                    <span style={{ color: seg.color, fontWeight: 700, fontSize: '0.78rem', minWidth: 34, textAlign: 'right' }}>{seg.percentage}%</span>
                  </div>
                ))}
                <button className="btn btn-primary btn-sm" style={{ marginTop: 10, width: '100%', justifyContent: 'center' }}
                  onClick={() => onTabChange('results')}>View Full Analysis →</button>
              </>
            ) : (
              <div style={{ textAlign: 'center', padding: '20px 0', color: 'var(--text-muted)', fontSize: '0.82rem' }}>
                <div style={{ fontSize: '2rem', marginBottom: 8, opacity: 0.3 }}>📊</div>
                Upload a CSV to see your first analysis
              </div>
            )}
          </div>

          {/* Recent uploads mini */}
          <div className="card animate-fade-up stagger-3">
            <div className="section-header">
              <div className="section-title" style={{ fontSize: '0.85rem' }}><div className="title-icon">🕒</div> Recent Uploads</div>
              <button className="btn btn-ghost btn-sm" onClick={() => onTabChange('history')} style={{ fontSize: '0.72rem' }}>All →</button>
            </div>
            {history.slice(0, 4).map(u => (
              <div key={u.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '7px 0', borderBottom: '1px solid var(--border)', fontSize: '0.76rem' }}>
                <div style={{ display: 'flex', gap: 7, alignItems: 'center', maxWidth: '60%', overflow: 'hidden' }}>
                  <span>📄</span>
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'var(--text-secondary)' }}>{u.filename}</span>
                </div>
                <span className={`badge ${u.status === 'done' ? 'badge-green' : u.status === 'failed' ? 'badge-red' : 'badge-amber'}`}>{u.status}</span>
              </div>
            ))}
            {!history.length && <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem', padding: '6px 0' }}>No uploads yet</div>}
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Main Dashboard ───────────────────────────────────────────────────────────
export default function UserDashboard() {
  const { user } = useAuth()
  const [activeTab, setActiveTab] = useState('overview')
  const [result, setResult] = useState(null)
  const [history, setHistory] = useState([])
  const [loadingResult, setLoadingResult] = useState(true)

  const fetchLatest = useCallback(async () => {
    try { const r = await axios.get('/results/latest'); setResult(r.data) } catch { } finally { setLoadingResult(false) }
  }, [])

  const fetchHistory = useCallback(async () => {
    try { const r = await axios.get('/results/history'); setHistory(r.data) } catch { }
  }, [])

  useEffect(() => { fetchLatest(); fetchHistory() }, [])

  const handleUploadDone = useCallback(() => { fetchLatest(); fetchHistory() }, [])

  const loadResultById = async (id) => {
    setLoadingResult(true)
    try { const r = await axios.get(`/results/${id}`); setResult(r.data) } catch { } finally { setLoadingResult(false) }
    setActiveTab('results')
  }

  const greeting = () => {
    const h = new Date().getHours()
    return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
  }

  const tabs = [
    { id: 'overview', label: '⬡  Overview' },
    { id: 'upload', label: '⬆  Upload Data' },
    { id: 'results', label: '◈  My Results' },
    { id: 'history', label: '◇  History' },
  ]

  return (
    <div className="app-layout">
      <Sidebar activeTab={activeTab} onTabChange={setActiveTab} />
      <main className="main-content" style={{ marginLeft: 260 }}>
        <div className="bg-mesh" />
        <div className="page-content">

          {/* Header */}
          <div style={{ marginBottom: 26, animation: 'fadeInUp 0.4s ease' }}>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 700 }}>
              {greeting()}, <span style={{ color: 'var(--accent-violet-bright)' }}>{user?.name?.split(' ')[0]}</span> 👋
            </h1>
            <p style={{ color: 'var(--text-secondary)', marginTop: 5, fontSize: '0.875rem' }}>
              {result
                ? `Last analysis: ${result.filename} · ${result.total_customers} customers · ${result.optimal_k} segments`
                : 'Upload a CSV to start your first customer segmentation analysis'}
            </p>
          </div>

          {/* Stat Cards */}
          <div className="grid-4" style={{ marginBottom: 24 }}>
            <StatCard label="Total Customers" value={result?.total_customers || 0} icon="👥" color="var(--accent-violet)" delay={0} />
            <StatCard label="Segments Found" value={result?.optimal_k || 0} icon="◈" color="var(--accent-cyan)" delay={0.05} />
            <StatCard label="Silhouette Score" value={result ? parseFloat((result.silhouette * 100).toFixed(1)) : 0} suffix="%" icon="◎" color="var(--accent-green)" delay={0.1} />
            <StatCard label="Processing Time" value={result?.processing_time || 0} suffix="ms" icon="⚡" color="var(--accent-amber)" delay={0.15} />
          </div>

          {/* Tab Bar */}
          <div style={{ display: 'flex', gap: 4, marginBottom: 24, background: 'var(--bg-surface)', borderRadius: 12, padding: 4, width: 'fit-content', border: '1px solid var(--border)' }}>
            {tabs.map(t => (
              <button key={t.id} onClick={() => setActiveTab(t.id)} style={{
                padding: '8px 18px', borderRadius: 8, border: 'none', cursor: 'pointer',
                background: activeTab === t.id ? 'var(--accent-violet)' : 'transparent',
                color: activeTab === t.id ? 'white' : 'var(--text-secondary)',
                fontFamily: 'var(--font-body)', fontSize: '0.82rem', fontWeight: activeTab === t.id ? 600 : 400,
                transition: 'all 0.2s', boxShadow: activeTab === t.id ? '0 2px 12px var(--glow-violet)' : 'none',
              }}>{t.label}</button>
            ))}
          </div>

          {/* Tab Content */}
          {activeTab === 'overview' && <OverviewTab result={result} history={history} onTabChange={setActiveTab} onUpload={handleUploadDone} />}

          {activeTab === 'upload' && (
            <div className="card animate-fade-up" style={{ maxWidth: 680 }}>
              <div className="section-header">
                <div className="section-title"><div className="title-icon">⬆</div> Upload Dataset</div>
              </div>
              <UploadZone onUpload={() => { handleUploadDone(); setActiveTab('results') }} />
            </div>
          )}

          {activeTab === 'results' && (
            loadingResult
              ? <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 400 }}>
                  <div style={{ textAlign: 'center' }}>
                    <div className="ml-spinner" style={{ margin: '0 auto 20px' }}>
                      <div className="ml-spinner-ring" /><div className="ml-spinner-ring" /><div className="ml-spinner-ring" />
                    </div>
                    <div style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Loading analysis…</div>
                  </div>
                </div>
              : <ResultsView result={result} />
          )}

          {activeTab === 'history' && <HistoryView history={history} onSelect={loadResultById} />}
        </div>
      </main>
    </div>
  )
}
