import { useState, useEffect, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { getMyGigs, deleteGig, updateGig } from '../../services/gigService';
import api from '../../services/api';
import toast from 'react-hot-toast';
import Navbar from '../../components/layout/Navbar';
import { Star } from 'lucide-react';

// ─── Constants ──────────────────────────────────────────────────
const TABS = [
  { key: 'all',         label: 'All',        icon: '📋' },
  { key: 'active',      label: 'Active',     icon: '✅' },
  { key: 'draft',       label: 'Draft',      icon: '📝' },
  { key: 'in_progress', label: 'In Progress',icon: '🔄' },
  { key: 'completed',   label: 'Completed',  icon: '🏆' },
  { key: 'cancelled',   label: 'Cancelled',  icon: '❌' },
];

const STATUS_STYLE = {
  active:      { bg: 'rgba(16,185,129,0.12)', border: 'rgba(16,185,129,0.3)',  color: '#34D399', label: '✅ Active' },
  draft:       { bg: 'rgba(245,158,11,0.12)', border: 'rgba(245,158,11,0.3)',  color: '#FCD34D', label: '📝 Draft' },
  in_progress: { bg: 'rgba(59,130,246,0.12)', border: 'rgba(59,130,246,0.3)',  color: '#93C5FD', label: '🔄 In Progress' },
  completed:   { bg: 'rgba(124,58,237,0.12)', border: 'rgba(124,58,237,0.3)',  color: '#A78BFA', label: '🏆 Completed' },
  cancelled:   { bg: 'rgba(239,68,68,0.10)',  border: 'rgba(239,68,68,0.25)',  color: '#FCA5A5', label: '❌ Cancelled' },
};

const fmtBudget = (budget) => {
  if (!budget) return '—';
  const sym = budget.currency === 'INR' ? '₹' : '$';
  const suffix = budget.type === 'hourly' ? '/hr' : '';
  if (budget.minAmount === budget.maxAmount)
    return `${sym}${Number(budget.maxAmount).toLocaleString()}${suffix}`;
  return `${sym}${Number(budget.minAmount).toLocaleString()} – ${sym}${Number(budget.maxAmount).toLocaleString()}${suffix}`;
};

const fmtDate = (d) => d
  ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
  : 'Flexible';

const timeAgo = (d) => {
  const diff = Date.now() - new Date(d).getTime();
  const days = Math.floor(diff / 86400000);
  if (days < 1) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 30) return `${days}d ago`;
  return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
};

// ─── Styles ─────────────────────────────────────────────────────
const S = {
  page: {
    minHeight: '100vh',
    background: 'var(--bg-base)',
    fontFamily: 'var(--font-sans)',
    color: 'var(--text-primary)',
  },
  // Top navbar
  navbar: {
    position: 'sticky', top: 0, zIndex: 100,
    background: 'rgba(10,10,15,0.85)',
    backdropFilter: 'blur(16px)',
    borderBottom: '1px solid var(--border)',
    padding: '0 2rem',
    height: 64,
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
  },
  logo: {
    display: 'flex', alignItems: 'center', gap: '0.6rem',
    fontWeight: 800, fontSize: '1.1rem',
  },
  logoIcon: {
    width: 34, height: 34, borderRadius: 10,
    background: 'linear-gradient(135deg,#7C3AED,#06B6D4)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontSize: '0.9rem',
  },
  navRight: { display: 'flex', gap: '0.75rem', alignItems: 'center' },
  // Main content
  main: { maxWidth: 1100, margin: '0 auto', padding: '2rem 1.5rem' },
  // Page title row
  titleRow: {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    marginBottom: '2rem', gap: '1rem', flexWrap: 'wrap',
  },
  pageTitle: { fontSize: 'clamp(1.4rem,4vw,2rem)', fontWeight: 800 },
  // Tabs
  tabs: {
    display: 'flex', gap: '0.25rem', flexWrap: 'wrap',
    background: 'var(--bg-surface)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-xl)',
    padding: '0.35rem',
    marginBottom: '2rem',
  },
  tab: (active) => ({
    padding: '0.5rem 1.1rem', borderRadius: 'var(--radius-lg)',
    border: 'none', cursor: 'pointer',
    fontFamily: 'var(--font-sans)', fontSize: '0.875rem', fontWeight: active ? 700 : 500,
    background: active ? 'linear-gradient(135deg,var(--primary),var(--accent))' : 'transparent',
    color: active ? 'white' : 'var(--text-secondary)',
    transition: 'all var(--transition-fast)',
    whiteSpace: 'nowrap',
  }),
  // Gig cards grid
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
    gap: '1.25rem',
  },
  card: {
    background: 'var(--bg-surface)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-2xl)',
    padding: '1.5rem',
    display: 'flex', flexDirection: 'column',
    gap: '1rem',
    transition: 'all var(--transition-base)',
    animation: 'fadeIn 0.4s ease',
    position: 'relative', overflow: 'hidden',
  },
  cardHover: { borderColor: 'rgba(124,58,237,0.4)', transform: 'translateY(-2px)', boxShadow: '0 8px 32px rgba(0,0,0,0.4)' },
  // Status badge
  badge: (status) => ({
    display: 'inline-flex', alignItems: 'center',
    padding: '0.25rem 0.75rem', borderRadius: 'var(--radius-full)',
    fontSize: '0.75rem', fontWeight: 700,
    background: STATUS_STYLE[status]?.bg || 'var(--bg-elevated)',
    border: `1px solid ${STATUS_STYLE[status]?.border || 'var(--border)'}`,
    color: STATUS_STYLE[status]?.color || 'var(--text-muted)',
  }),
  // Card title
  cardTitle: {
    fontSize: '1.05rem', fontWeight: 700, lineHeight: 1.35,
    color: 'var(--text-primary)',
    display: '-webkit-box', WebkitLineClamp: 2,
    WebkitBoxOrient: 'vertical', overflow: 'hidden',
  },
  // Meta row
  metaRow: { display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' },
  metaChip: {
    display: 'inline-flex', alignItems: 'center', gap: '0.3rem',
    fontSize: '0.8rem', color: 'var(--text-secondary)',
  },
  // Skills
  skillsRow: { display: 'flex', flexWrap: 'wrap', gap: '0.4rem' },
  skill: {
    padding: '0.2rem 0.65rem', borderRadius: 'var(--radius-full)',
    background: 'rgba(124,58,237,0.1)', border: '1px solid rgba(124,58,237,0.2)',
    fontSize: '0.75rem', fontWeight: 600, color: 'var(--primary-light)',
  },
  // Actions
  actions: { display: 'flex', gap: '0.5rem', flexWrap: 'wrap' },
  actBtn: (variant) => {
    const vars = {
      edit:    { bg: 'rgba(6,182,212,0.1)',   border: 'rgba(6,182,212,0.25)',  color: '#22D3EE' },
      publish: { bg: 'rgba(16,185,129,0.1)',  border: 'rgba(16,185,129,0.25)', color: '#34D399' },
      cancel:  { bg: 'rgba(239,68,68,0.08)', border: 'rgba(239,68,68,0.2)',   color: '#FCA5A5' },
      view:    { bg: 'rgba(255,255,255,0.05)', border: 'var(--border)',        color: 'var(--text-secondary)' },
    };
    const v = vars[variant] || vars.view;
    return {
      padding: '0.45rem 1rem', borderRadius: 'var(--radius-lg)',
      border: `1px solid ${v.border}`, background: v.bg,
      color: v.color, cursor: 'pointer',
      fontFamily: 'var(--font-sans)', fontSize: '0.8rem', fontWeight: 600,
      transition: 'all var(--transition-fast)',
    };
  },
  // Empty state
  empty: {
    textAlign: 'center', padding: '5rem 2rem',
    animation: 'fadeIn 0.5s ease',
  },
  emptyIcon: { fontSize: '3.5rem', marginBottom: '1rem' },
  emptyTitle: { fontSize: '1.3rem', fontWeight: 700, marginBottom: '0.5rem' },
  emptyText:  { color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1.5rem' },
  // Post gig button
  postBtn: {
    display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
    padding: '0.75rem 1.75rem', borderRadius: 'var(--radius-xl)',
    background: 'linear-gradient(135deg,var(--primary),var(--accent))',
    border: 'none', color: 'white', cursor: 'pointer',
    fontFamily: 'var(--font-sans)', fontSize: '0.95rem', fontWeight: 700,
    textDecoration: 'none', boxShadow: '0 4px 16px var(--primary-glow)',
    transition: 'all var(--transition-base)',
  },
  // Stats bar
  statsBar: {
    display: 'flex', gap: '1rem', flexWrap: 'wrap',
    marginBottom: '1.5rem',
  },
  statCard: {
    background: 'var(--bg-surface)', border: '1px solid var(--border)',
    borderRadius: 'var(--radius-xl)', padding: '1rem 1.5rem',
    flex: 1, minWidth: 120,
  },
  statVal: { fontSize: '1.6rem', fontWeight: 800, lineHeight: 1 },
  statLabel: { fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.35rem' },
};

// ─── Gig Card ────────────────────────────────────────────────────
function GigCard({ gig, onPublish, onCancel, onRefresh }) {
  const navigate = useNavigate();
  const [hovered, setHovered] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const canEdit     = ['draft', 'active'].includes(gig.status);
  const canPublish  = gig.status === 'draft';
  const canCancel   = ['draft', 'active'].includes(gig.status);
  const canComplete = gig.status === 'in_progress';
  const canReview   = gig.status === 'completed';

  const handleMarkComplete = async () => {
    try {
      await api.put(`/reviews/gig/${gig._id}/complete`);
      toast.success('Gig marked as completed! You can now leave a review.');
      onRefresh();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to mark gig as completed');
    }
  };

  return (
    <div
      style={{ ...S.card, ...(hovered ? S.cardHover : {}) }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Purple glow accent */}
      <div style={{
        position: 'absolute', top: -40, right: -40, width: 120, height: 120,
        borderRadius: '50%', pointerEvents: 'none',
        background: 'radial-gradient(circle, rgba(124,58,237,0.08) 0%, transparent 70%)',
      }} />

      {/* Header: status + date */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <span style={S.badge(gig.status)}>{STATUS_STYLE[gig.status]?.label || gig.status}</span>
        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
          {timeAgo(gig.updatedAt)}
        </span>
      </div>

      {/* Title */}
      <div>
        <h3 style={S.cardTitle}>{gig.title}</h3>
        <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
          {gig.category}
        </p>
      </div>

      {/* Meta */}
      <div style={S.metaRow}>
        <span style={S.metaChip}>💰 {fmtBudget(gig.budget)}</span>
        <span style={S.metaChip}>📅 {fmtDate(gig.deadline)}</span>
        {gig.location?.city && (
          <span style={S.metaChip}>📍 {gig.location.city}</span>
        )}
      </div>

      {/* Skills */}
      {gig.skills?.length > 0 && (
        <div style={S.skillsRow}>
          {gig.skills.slice(0, 4).map(s => (
            <span key={s} style={S.skill}>{s}</span>
          ))}
          {gig.skills.length > 4 && (
            <span style={{ ...S.skill, background: 'var(--bg-elevated)', color: 'var(--text-muted)' }}>
              +{gig.skills.length - 4}
            </span>
          )}
        </div>
      )}

      {/* Stats row */}
      <div style={{ display: 'flex', gap: '1rem' }}>
        <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
          👁️ {gig.viewCount || 0} views
        </span>
        <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
          📩 {gig.applicationCount || 0} applications
        </span>
      </div>

      {/* Actions */}
      {!confirming ? (
        <div style={S.actions}>
          {canEdit && (
            <button
              style={S.actBtn('edit')}
              onClick={() => navigate(`/client/gigs/${gig._id}/edit`)}
            >
              ✏️ Edit
            </button>
          )}
          {canPublish && (
            <button style={S.actBtn('publish')} onClick={() => onPublish(gig._id)}>
              🚀 Publish
            </button>
          )}
          <button
            style={S.actBtn('view')}
            onClick={() => navigate(`/gigs/${gig._id}`)}
          >
            👁️ View
          </button>
          {canComplete && (
            <button style={{ ...S.actBtn('publish'), background: 'rgba(124,58,237,0.1)', border: '1px solid rgba(124,58,237,0.3)', color: '#A78BFA' }} onClick={handleMarkComplete}>
              ✅ Mark Complete
            </button>
          )}
          {canReview && (
            <button
              style={{ ...S.actBtn('view'), background: 'rgba(251,191,36,0.1)', border: '1px solid rgba(251,191,36,0.3)', color: '#FBBF24', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
              onClick={() => navigate(`/review/${gig._id}`)}
            >
              <Star size={13} /> Leave Review
            </button>
          )}
          {canCancel && (
            <button style={S.actBtn('cancel')} onClick={() => setConfirming(true)}>
              🗑️ Cancel
            </button>
          )}
        </div>
      ) : (
        <div style={{
          background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)',
          borderRadius: 'var(--radius-lg)', padding: '0.85rem 1rem',
          animation: 'fadeIn 0.2s ease',
        }}>
          <p style={{ fontSize: '0.85rem', marginBottom: '0.75rem', color: '#FCA5A5' }}>
            Cancel this gig? This cannot be undone.
          </p>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              style={{ ...S.actBtn('cancel'), fontWeight: 700 }}
              onClick={async () => { await onCancel(gig._id); setConfirming(false); }}
            >
              Yes, cancel it
            </button>
            <button
              style={S.actBtn('view')}
              onClick={() => setConfirming(false)}
            >
              Keep it
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────
export default function MyGigs() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('all');
  const [gigs,      setGigs]      = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [error,     setError]     = useState('');
  const [toast,     setToast]     = useState('');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const fetchGigs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getMyGigs({
        status: activeTab === 'all' ? undefined : activeTab,
        limit: 50,
      });
      setGigs(res.data.gigs);
    } catch {
      setError('Failed to load your gigs. Please refresh.');
    } finally {
      setLoading(false);
    }
  }, [activeTab]);

  useEffect(() => { fetchGigs(); }, [fetchGigs]);

  const handlePublish = async (id) => {
    try {
      await updateGig(id, { status: 'active' });
      showToast('🚀 Gig published successfully!');
      fetchGigs();
    } catch {
      showToast('⚠️ Failed to publish. Please try again.');
    }
  };

  const handleCancel = async (id) => {
    try {
      await deleteGig(id);
      showToast('Gig cancelled.');
      fetchGigs();
    } catch {
      showToast('⚠️ Failed to cancel. Please try again.');
    }
  };

  // Compute stats from all gigs (fetch once without filter for stats)
  const stats = {
    all:         gigs.length,
    active:      gigs.filter(g => g.status === 'active').length,
    draft:       gigs.filter(g => g.status === 'draft').length,
    in_progress: gigs.filter(g => g.status === 'in_progress').length,
    completed:   gigs.filter(g => g.status === 'completed').length,
  };

  const EMPTY_STATES = {
    all:         { icon: '📋', title: 'No gigs yet', text: 'Post your first gig and start finding talent!' },
    active:      { icon: '✅', title: 'No active gigs', text: 'Publish a draft to make it visible to freelancers.' },
    draft:       { icon: '📝', title: 'No drafts', text: 'Saved gigs that aren\'t published yet will appear here.' },
    in_progress: { icon: '🔄', title: 'Nothing in progress', text: 'Active gigs with an assigned freelancer appear here.' },
    completed:   { icon: '🏆', title: 'No completed gigs', text: 'Gigs you\'ve finished will be shown here.' },
    cancelled:   { icon: '❌', title: 'No cancelled gigs', text: 'Any cancelled gigs will appear here for reference.' },
  };

  return (
    <div style={S.page}>
      <style>{`
        @keyframes fadeIn { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:translateY(0); } }
        @keyframes toastIn { from { opacity:0; transform:translateY(20px); } to { opacity:1; transform:translateY(0); } }
        .tab-btn:hover:not(.active-tab) { background: var(--bg-elevated) !important; color: var(--text-primary) !important; }
        .act-btn:hover  { opacity: 0.85; transform: translateY(-1px); }
        .post-btn:hover { transform: translateY(-1px); box-shadow: 0 8px 24px var(--primary-glow) !important; }
        @media (max-width: 600px) {
          .stats-bar { grid-template-columns: 1fr 1fr !important; }
          .gigs-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>

      <Navbar />

      {/* Toast */}
      {toast && (
        <div style={{
          position: 'fixed', bottom: '2rem', left: '50%',
          transform: 'translateX(-50%)',
          background: 'var(--bg-overlay)', border: '1px solid var(--border)',
          borderRadius: 'var(--radius-xl)', padding: '0.85rem 2rem',
          zIndex: 9999, fontWeight: 600, fontSize: '0.9rem',
          boxShadow: 'var(--shadow-xl)', animation: 'toastIn 0.3s ease',
          backdropFilter: 'blur(12px)',
        }}>
          {toast}
        </div>
      )}

      <main style={S.main}>
        {/* Title row */}
        <div style={S.titleRow}>
          <div>
            <h1 style={S.pageTitle}>My Gigs</h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginTop: '0.25rem' }}>
              Manage all your posted gigs in one place
            </p>
          </div>
          <Link to="/client/gigs/create" className="post-btn" style={S.postBtn}>
            📢 Post New Gig
          </Link>
        </div>

        {/* Stats bar */}
        {!loading && gigs.length > 0 && (
          <div className="stats-bar" style={S.statsBar}>
            {[
              { label: 'Total Gigs',   val: stats.all,         color: 'var(--text-primary)' },
              { label: 'Active',        val: stats.active,      color: '#34D399' },
              { label: 'In Draft',      val: stats.draft,       color: '#FCD34D' },
              { label: 'In Progress',   val: stats.in_progress, color: '#93C5FD' },
              { label: 'Completed',     val: stats.completed,   color: '#A78BFA' },
            ].map(s => (
              <div key={s.label} style={S.statCard}>
                <div style={{ ...S.statVal, color: s.color }}>{s.val}</div>
                <div style={S.statLabel}>{s.label}</div>
              </div>
            ))}
          </div>
        )}

        {/* Tab bar */}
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
            {[1, 2, 3].map(i => (
              <div
                key={i}
                className="skeleton"
                style={{
                  height: 240, borderRadius: 'var(--radius-2xl)',
                  animationDelay: `${i * 0.15}s`,
                }}
              />
            ))}
          </div>
        ) : error ? (
          <div style={{
            background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)',
            borderRadius: 'var(--radius-xl)', padding: '2rem', textAlign: 'center', color: '#FCA5A5',
          }}>
            {error}
            <br />
            <button
              onClick={fetchGigs}
              style={{ marginTop: '1rem', ...S.actBtn('edit') }}
            >
              Retry
            </button>
          </div>
        ) : gigs.length === 0 ? (
          <div style={S.empty}>
            <div style={S.emptyIcon}>{EMPTY_STATES[activeTab]?.icon}</div>
            <h2 style={S.emptyTitle}>{EMPTY_STATES[activeTab]?.title}</h2>
            <p style={S.emptyText}>{EMPTY_STATES[activeTab]?.text}</p>
            {activeTab === 'all' || activeTab === 'draft' ? (
              <Link to="/client/gigs/create" className="post-btn" style={S.postBtn}>
                📢 Post Your First Gig
              </Link>
            ) : null}
          </div>
        ) : (
          <div className="gigs-grid" style={S.grid}>
            {gigs.map(gig => (
              <GigCard
                key={gig._id}
                gig={gig}
                onPublish={handlePublish}
                onCancel={handleCancel}
                onRefresh={fetchGigs}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
