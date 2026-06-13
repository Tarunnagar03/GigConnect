// src/pages/gigs/MyApplications.jsx
import { useState, useEffect, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { getMyApplications, withdrawApplication } from '../../services/gigService';
import toast from 'react-hot-toast';
import Navbar from '../../components/layout/Navbar';
import { Star } from 'lucide-react';

// ─── Constants ──────────────────────────────────────────────────
const TABS = [
  { key: 'all',       label: 'All',         icon: '📋' },
  { key: 'pending',   label: 'Pending',     icon: '⏳' },
  { key: 'accepted',  label: 'Hired',       icon: '✅' },
  { key: 'rejected',  label: 'Rejected',    icon: '❌' },
  { key: 'completed', label: 'Completed',   icon: '🏆' },
];

const STATUS_STYLE = {
  pending:   { bg: 'rgba(245,158,11,0.12)', border: 'rgba(245,158,11,0.3)',   color: '#FCD34D', label: '⏳ Pending' },
  accepted:  { bg: 'rgba(16,185,129,0.12)', border: 'rgba(16,185,129,0.3)', color: '#34D399', label: '✅ Hired' },
  rejected:  { bg: 'rgba(239,68,68,0.10)',  border: 'rgba(239,68,68,0.25)',  color: '#FCA5A5', label: '❌ Rejected' },
  completed: { bg: 'rgba(124,58,237,0.12)', border: 'rgba(124,58,237,0.3)', color: '#A78BFA', label: '🏆 Completed' },
};

const fmtDate = (d) => d
  ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
  : 'Flexible';

// ─── Styles ─────────────────────────────────────────────────────
const S = {
  page: { minHeight: '100vh', background: 'var(--bg-base)', fontFamily: 'var(--font-sans)', color: 'var(--text-primary)' },
  navbar: { position: 'sticky', top: 0, zIndex: 100, background: 'rgba(10,10,15,0.85)', backdropFilter: 'blur(16px)', borderBottom: '1px solid var(--border)', padding: '0 2rem', height: 64, display: 'flex', alignItems: 'center', justifyContent: 'space-between' },
  main: { maxWidth: 1100, margin: '0 auto', padding: '2rem 1.5rem' },
  titleRow: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2rem', gap: '1rem', flexWrap: 'wrap' },
  pageTitle: { fontSize: 'clamp(1.4rem,4vw,2rem)', fontWeight: 800 },
  tabs: { display: 'flex', gap: '0.25rem', flexWrap: 'wrap', background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-xl)', padding: '0.35rem', marginBottom: '2rem' },
  tab: (active) => ({ padding: '0.5rem 1.1rem', borderRadius: 'var(--radius-lg)', border: 'none', cursor: 'pointer', fontFamily: 'var(--font-sans)', fontSize: '0.875rem', fontWeight: active ? 700 : 500, background: active ? 'linear-gradient(135deg,var(--primary),var(--accent))' : 'transparent', color: active ? 'white' : 'var(--text-secondary)', transition: 'all var(--transition-fast)', whiteSpace: 'nowrap' }),
  card: { background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-2xl)', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem', transition: 'all var(--transition-base)', animation: 'fadeIn 0.4s ease', position: 'relative', overflow: 'hidden' },
  cardHover: { borderColor: 'rgba(124,58,237,0.4)', transform: 'translateY(-2px)', boxShadow: '0 8px 32px rgba(0,0,0,0.4)' },
  badge: (status) => ({ display: 'inline-flex', alignItems: 'center', padding: '0.25rem 0.75rem', borderRadius: 'var(--radius-full)', fontSize: '0.75rem', fontWeight: 700, background: STATUS_STYLE[status]?.bg || 'var(--bg-elevated)', border: `1px solid ${STATUS_STYLE[status]?.border || 'var(--border)'}`, color: STATUS_STYLE[status]?.color || 'var(--text-muted)' }),
  title: { fontSize: '1.05rem', fontWeight: 700, lineHeight: 1.35, color: 'var(--text-primary)', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' },
  metaRow: { display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' },
  metaChip: { display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.8rem', color: 'var(--text-secondary)' },
  actions: { display: 'flex', gap: '0.5rem', flexWrap: 'wrap' },
  actBtn: { padding: '0.45rem 1rem', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)', background: 'rgba(255,255,255,0.05)', color: 'var(--text-secondary)', cursor: 'pointer', fontFamily: 'var(--font-sans)', fontSize: '0.8rem', fontWeight: 600, transition: 'all var(--transition-fast)' },
  empty: { textAlign: 'center', padding: '5rem 2rem', animation: 'fadeIn 0.5s ease' },
  emptyIcon: { fontSize: '3.5rem', marginBottom: '1rem' },
  emptyTitle: { fontSize: '1.3rem', fontWeight: 700, marginBottom: '0.5rem' },
  emptyText: { color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1.5rem' },
  statsBar: { display: 'flex', gap: '1rem', flexWrap: 'wrap', marginBottom: '1.5rem' },
  statCard: { background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-xl)', padding: '1rem 1.5rem', flex: 1, minWidth: 120 },
  statVal: { fontSize: '1.6rem', fontWeight: 800, lineHeight: 1 },
  statLabel: { fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.35rem' },
};

export default function MyApplications() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('all');
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchApplications = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getMyApplications();
      setApplications(res.data.applications || []);
    } catch (err) {
      setError('Failed to load applications.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  const handleWithdraw = async (appId) => {
    if (!window.confirm('Withdraw this application? This action cannot be undone.')) return;
    try {
      await withdrawApplication(appId);
      toast.success('Application withdrawn');
      fetchApplications();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to withdraw');
    }
  };

  // Compute stats for stats bar
  const stats = {
    all: applications.length,
    pending: applications.filter(a => a.status === 'pending').length,
    accepted: applications.filter(a => a.status === 'accepted').length,
    rejected: applications.filter(a => a.status === 'rejected').length,
    completed: applications.filter(a => a.status === 'completed').length,
  };

  const filtered = activeTab === 'all' ? applications : applications.filter(a => a.status === activeTab);

  const EMPTY_STATES = {
    all: { icon: '📋', title: 'No applications yet', text: 'Start applying to gigs to see them here.' },
    pending: { icon: '⏳', title: 'No pending applications', text: 'You have no applications awaiting response.' },
    accepted: { icon: '✅', title: 'No hired gigs', text: 'You have not been hired for any gig yet.' },
    rejected: { icon: '❌', title: 'No rejections', text: 'Cool! No gigs have rejected you yet.' },
    completed: { icon: '🏆', title: 'No completed gigs', text: 'Finish gigs to see them here.' },
  };

  return (
    <div style={S.page}>
      <style>{`
        @keyframes fadeIn { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:translateY(0); } }
        .tab-btn:hover:not(.active-tab) { background: var(--bg-elevated) !important; color: var(--text-primary) !important; }
        .act-btn:hover { opacity: 0.85; transform: translateY(-1px); }
        .post-btn:hover { transform: translateY(-1px); box-shadow: 0 8px 24px var(--primary-glow) !important; }
        @media (max-width: 600px) { .stats-bar { grid-template-columns: 1fr 1fr !important; } .gigs-grid { grid-template-columns: 1fr !important; } }
      `}</style>
      <Navbar />
      <main style={S.main}>
        {/* Title */}
        <div style={S.titleRow}>
          <div>
            <h1 style={S.pageTitle}>My Applications</h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginTop: '0.25rem' }}>Track all your gig proposals and their status.</p>
          </div>
        </div>
        {/* Stats */}
        {!loading && applications.length > 0 && (
          <div style={S.statsBar} className="stats-bar">
            {[{ label: 'All', val: stats.all, color: 'var(--text-primary)' },
              { label: 'Pending', val: stats.pending, color: '#FCD34D' },
              { label: 'Hired',   val: stats.accepted, color: '#34D399' },
              { label: 'Rejected',val: stats.rejected, color: '#FCA5A5' },
              { label: 'Completed',val: stats.completed, color: '#A78BFA' }].map(s => (
                <div key={s.label} style={S.statCard}>
                  <div style={{ ...S.statVal, color: s.color }}>{s.val}</div>
                  <div style={S.statLabel}>{s.label}</div>
                </div>
              ))}
          </div>
        )}
        {/* Tabs */}
        <div style={S.tabs}>
          {TABS.map(t => (
            <button
              key={t.key}
              className={`tab-btn ${activeTab === t.key ? 'active-tab' : ''}`}
              style={S.tab(activeTab === t.key)}
              onClick={() => setActiveTab(t.key)}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>
        {/* Content */}
        {loading ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px,1fr))', gap: '1.25rem' }}>
            {[1,2,3].map(i => (
              <div key={i} className="skeleton" style={{ height: 180, borderRadius: 'var(--radius-2xl)', animationDelay: `${i*0.15}s` }} />
            ))}
          </div>
        ) : error ? (
          <div style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 'var(--radius-xl)', padding: '2rem', textAlign: 'center', color: '#FCA5A5' }}>
            {error}
            <br />
            <button onClick={fetchApplications} style={{ marginTop: '1rem', ...S.actBtn }}>Retry</button>
          </div>
        ) : filtered.length === 0 ? (
          <div style={S.empty}>
            <div style={S.emptyIcon}>{EMPTY_STATES[activeTab]?.icon}</div>
            <h2 style={S.emptyTitle}>{EMPTY_STATES[activeTab]?.title}</h2>
            <p style={S.emptyText}>{EMPTY_STATES[activeTab]?.text}</p>
          </div>
        ) : (
          <div className="applications-grid" style={S.grid}>
            {filtered.map(app => (
              <div key={app._id} style={{ ...S.card, ...(app.hover ? S.cardHover : {}) }} onMouseEnter={() => app.hover = true} onMouseLeave={() => app.hover = false}>
                {/* Header */}
                <div style={S.metaRow}>
                  <span style={S.badge(app.status)}>{STATUS_STYLE[app.status]?.label || app.status}</span>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{fmtDate(app.createdAt)}</span>
                </div>
                {/* Gig title */}
                <h3 style={S.title} onClick={() => navigate(`/gigs/${app.gigId._id}`)} className="cursor-pointer">{app.gigId?.title || 'Untitled Gig'}</h3>
                {/* Details */}
                <div style={S.metaRow}>
                  <span style={S.metaChip}>💰 {app.bidAmount ? `₹${Number(app.bidAmount).toLocaleString()}` : '—'}</span>
                  <span style={S.metaChip}>⏱️ {app.estimatedDuration || '—'}</span>
                  <span style={S.metaChip}>📅 {fmtDate(app.gigId?.deadline)}</span>
                </div>
                {/* Cover Letter preview */}
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', lineHeight: 1.6, background: 'rgba(255,255,255,0.01)', padding: '0.75rem', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>{app.coverLetter?.slice(0,120)}{app.coverLetter?.length > 120 && '...'}</p>
                {/* Actions */}
                {app.status === 'pending' && (
                  <div style={S.actions}>
                    <button style={S.actBtn} onClick={() => handleWithdraw(app._id)}>Withdraw</button>
                  </div>
                )}
                {app.status === 'accepted' && (
                  <div style={S.actions}>
                    <Link to={`/messages/${app.conversationId}`} style={{ ...S.actBtn, background: 'rgba(6,182,212,0.1)', border: '1px solid rgba(6,182,212,0.25)', color: '#22D3EE' }}>💬 Message Client</Link>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
