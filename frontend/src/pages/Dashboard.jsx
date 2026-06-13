import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import toast from 'react-hot-toast';
import Navbar from '../components/layout/Navbar';
import {
  Briefcase, Search, FileText, User, Star, DollarSign,
  Clock, TrendingUp, ChevronRight, Bell, LogOut,
  PlusCircle, Eye, CheckCircle, XCircle, AlertCircle,
  Zap, BarChart2, MapPin, Calendar, Users,
} from 'lucide-react';

/* ─── helpers ─────────────────────────────────────────────────── */
const fmtBudget = (b) => {
  if (!b) return '—';
  const s = b.currency === 'INR' ? '₹' : '$';
  const sfx = b.type === 'hourly' ? '/hr' : '';
  return b.minAmount === b.maxAmount
    ? `${s}${Number(b.maxAmount).toLocaleString()}${sfx}`
    : `${s}${Number(b.minAmount).toLocaleString()} – ${s}${Number(b.maxAmount).toLocaleString()}${sfx}`;
};

const timeAgo = (d) => {
  const secs = Math.floor((Date.now() - new Date(d)) / 1000);
  if (secs < 60) return 'just now';
  if (secs < 3600) return `${Math.floor(secs / 60)}m ago`;
  if (secs < 86400) return `${Math.floor(secs / 3600)}h ago`;
  return `${Math.floor(secs / 86400)}d ago`;
};

const STATUS_COLOR = {
  active:      { bg: 'rgba(16,185,129,0.12)', border: 'rgba(16,185,129,0.3)',  text: '#34D399' },
  draft:       { bg: 'rgba(245,158,11,0.12)', border: 'rgba(245,158,11,0.3)',  text: '#FCD34D' },
  in_progress: { bg: 'rgba(59,130,246,0.12)', border: 'rgba(59,130,246,0.3)',  text: '#93C5FD' },
  completed:   { bg: 'rgba(124,58,237,0.12)', border: 'rgba(124,58,237,0.3)',  text: '#A78BFA' },
  cancelled:   { bg: 'rgba(239,68,68,0.10)',  border: 'rgba(239,68,68,0.25)',  text: '#FCA5A5' },
  pending:     { bg: 'rgba(245,158,11,0.12)', border: 'rgba(245,158,11,0.3)',  text: '#FCD34D' },
  accepted:    { bg: 'rgba(16,185,129,0.12)', border: 'rgba(16,185,129,0.3)',  text: '#34D399' },
  rejected:    { bg: 'rgba(239,68,68,0.10)',  border: 'rgba(239,68,68,0.25)',  text: '#FCA5A5' },
  in_review:   { bg: 'rgba(59,130,246,0.12)', border: 'rgba(59,130,246,0.3)',  text: '#93C5FD' },
};

const Badge = ({ status }) => {
  const c = STATUS_COLOR[status] || STATUS_COLOR.draft;
  return (
    <span style={{
      padding: '0.2rem 0.65rem', borderRadius: '999px',
      background: c.bg, border: `1px solid ${c.border}`,
      color: c.text, fontSize: '0.72rem', fontWeight: 700,
      textTransform: 'capitalize', whiteSpace: 'nowrap',
    }}>
      {status?.replace('_', ' ') || 'unknown'}
    </span>
  );
};

/* ─── stat card ──────────────────────────────────────────────── */
const StatCard = ({ icon, label, value, sub, color }) => (
  <div style={{
    background: 'var(--bg-surface)', border: '1px solid var(--border)',
    borderRadius: '18px', padding: '1.5rem',
    display: 'flex', flexDirection: 'column', gap: '0.75rem',
    transition: 'all 0.2s',
    boxSizing: 'border-box',
  }}
    onMouseEnter={e => { e.currentTarget.style.borderColor = `${color}40`; e.currentTarget.style.transform = 'translateY(-2px)'; }}
    onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.transform = 'none'; }}
  >
    <div style={{
      width: 44, height: 44, borderRadius: '12px',
      background: `${color}18`, display: 'flex',
      alignItems: 'center', justifyContent: 'center', color,
    }}>
      {icon}
    </div>
    <div>
      <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'white', lineHeight: 1 }}>{value}</div>
      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>{label}</div>
      {sub && <div style={{ fontSize: '0.72rem', color, marginTop: '0.2rem' }}>{sub}</div>}
    </div>
  </div>
);

/* ─── section card ───────────────────────────────────────────── */
const SectionCard = ({ title, icon, children, action, actionTo }) => (
  <div style={{
    background: 'var(--bg-surface)', border: '1px solid var(--border)',
    borderRadius: '18px', overflow: 'hidden',
  }}>
    <div style={{
      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--border)',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700, color: 'white' }}>
        {icon}<span>{title}</span>
      </div>
      {action && (
        <Link to={actionTo} style={{
          fontSize: '0.78rem', color: 'var(--primary-light)', fontWeight: 600,
          display: 'flex', alignItems: 'center', gap: '0.25rem',
          transition: 'opacity 0.2s',
        }}
          onMouseEnter={e => e.currentTarget.style.opacity = '0.7'}
          onMouseLeave={e => e.currentTarget.style.opacity = '1'}
        >
          {action} <ChevronRight size={14} />
        </Link>
      )}
    </div>
    <div style={{ padding: '1rem' }}>{children}</div>
  </div>
);

/* ─── quick action button ────────────────────────────────────── */
const QuickAction = ({ to, icon, label, desc, color, disabled }) => {
  const content = (
    <div style={{
      display: 'flex', alignItems: 'center', gap: '1rem',
      padding: '1rem 1.25rem', borderRadius: '14px',
      border: `1px solid ${disabled ? 'rgba(255,255,255,0.06)' : `${color}25`}`,
      background: disabled ? 'rgba(255,255,255,0.02)' : `${color}08`,
      opacity: disabled ? 0.5 : 1,
      cursor: disabled ? 'not-allowed' : 'pointer',
      transition: 'all 0.2s',
    }}
      onMouseEnter={e => { if (!disabled) { e.currentTarget.style.borderColor = `${color}50`; e.currentTarget.style.background = `${color}12`; e.currentTarget.style.transform = 'translateX(3px)'; } }}
      onMouseLeave={e => { if (!disabled) { e.currentTarget.style.borderColor = `${color}25`; e.currentTarget.style.background = `${color}08`; e.currentTarget.style.transform = 'none'; } }}
    >
      <div style={{
        width: 40, height: 40, borderRadius: '10px',
        background: `${color}15`, display: 'flex',
        alignItems: 'center', justifyContent: 'center', color, flexShrink: 0,
      }}>
        {icon}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'white' }}>{label}</div>
        <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '0.1rem' }}>{desc}</div>
      </div>
      {!disabled && <ChevronRight size={16} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />}
      {disabled && <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)', background: 'rgba(255,255,255,0.06)', padding: '0.2rem 0.5rem', borderRadius: '999px', whiteSpace: 'nowrap' }}>Soon</span>}
    </div>
  );
  if (disabled) return content;
  return <Link to={to} style={{ textDecoration: 'none', display: 'block' }}>{content}</Link>;
};

/* ═══════════════════════════════════════════════════════════════
   DASHBOARD COMPONENT
════════════════════════════════════════════════════════════════ */
export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [stats,        setStats]        = useState(null);
  const [recentGigs,   setRecentGigs]   = useState([]);
  const [recentApps,   setRecentApps]   = useState([]);
  const [profileScore, setProfileScore] = useState(0);
  const [loading,      setLoading]      = useState(true);

  const isFreelancer = user?.role === 'freelancer';
  const isClient     = user?.role === 'client';
  const firstName    = user?.name?.split(' ')[0] || 'there';
  const roleColor    = isFreelancer ? '#8B5CF6' : '#06B6D4';

  // Compute profile score from user object
  const computeProfileScore = (u) => {
    if (!u) return 0;
    let score = 0;
    if (u.name)     score += 15;
    if (u.avatar)   score += 15;
    if (u.phone)    score += 10;
    if (u.location?.city) score += 10;
    if (u.role === 'freelancer') {
      const fp = u.freelancerProfile || {};
      if (fp.title)     score += 10;
      if (fp.bio)       score += 10;
      if (fp.hourlyRate) score += 5;
      if (fp.skills?.length > 0) score += 10;
      if (fp.portfolio?.length > 0) score += 15;
    } else {
      const cp = u.clientProfile || {};
      if (cp.companyName) score += 10;
      if (cp.bio)         score += 10;
      score += 30; // clients have simpler profile
    }
    return Math.min(score, 100);
  };

  useEffect(() => {
    if (!user) return;
    setProfileScore(computeProfileScore(user));
    const load = async () => {
      try {
        const [gigsRes, appsRes] = await Promise.allSettled([
          isClient
            ? api.get('/gigs/mine')
            : api.get('/gigs', { params: { limit: 5, sort: 'newest' } }),
          isFreelancer
            ? api.get('/applications/mine')
            : api.get('/applications/client'),
        ]);

        if (gigsRes.status === 'fulfilled') {
          const d = gigsRes.value.data.data;
          const list = (d.gigs || d.myGigs || []);
          setRecentGigs(list.slice(0, 5));

          if (isClient) {
            const active = list.filter(g => g.status === 'active').length;
            const inProg = list.filter(g => g.status === 'in_progress').length;
            const done   = list.filter(g => g.status === 'completed').length;
            setStats({ total: list.length, active, inProg, done });
          }
        }

        if (appsRes.status === 'fulfilled') {
          const d = appsRes.value.data.data;
          const list = d.applications || [];
          setRecentApps(list.slice(0, 5));

          if (isFreelancer) {
            const pending  = list.filter(a => a.status === 'pending' || a.status === 'in_review').length;
            const accepted = list.filter(a => a.status === 'accepted').length;
            const rejected = list.filter(a => a.status === 'rejected').length;
            setStats({ total: list.length, pending, accepted, rejected });
          }
        }
      } catch (err) {
        console.error('Dashboard load error', err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user, isFreelancer, isClient]);


  const handleLogout = async () => {
    try { await logout(); } catch {}
    navigate('/login');
  };

  /* ── loading skeleton ──────────────────────────────────────── */
  if (loading) return (
    <div style={{
      minHeight: '100vh', background: 'var(--bg-base)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>
      <div style={{
        width: 44, height: 44, border: '3px solid rgba(124,58,237,0.2)',
        borderTop: '3px solid #7C3AED', borderRadius: '50%',
        animation: 'spin 0.8s linear infinite',
      }} />
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );

  /* ── stat cards config ─────────────────────────────────────── */
  const statCards = isFreelancer
    ? [
        { icon: <FileText size={20} />, label: 'Total Applications', value: stats?.total ?? 0,    color: '#8B5CF6' },
        { icon: <Clock size={20} />,    label: 'Pending / In Review', value: stats?.pending ?? 0, color: '#F59E0B', sub: 'awaiting response' },
        { icon: <CheckCircle size={20} />, label: 'Accepted',         value: stats?.accepted ?? 0, color: '#10B981' },
        { icon: <Star size={20} />,     label: 'Profile Score',       value: `${profileScore}%`,  color: '#06B6D4', sub: profileScore < 70 ? 'fill your profile' : 'great score!' },
      ]
    : [
        { icon: <Briefcase size={20} />, label: 'Total Gigs Posted',  value: stats?.total ?? 0,    color: '#06B6D4' },
        { icon: <CheckCircle size={20} />, label: 'Active Gigs',      value: stats?.active ?? 0,   color: '#10B981', sub: 'accepting applications' },
        { icon: <TrendingUp size={20} />, label: 'In Progress',       value: stats?.inProg ?? 0,   color: '#8B5CF6' },
        { icon: <Star size={20} />,     label: 'Completed',           value: stats?.done ?? 0,     color: '#F59E0B' },
      ];

  const quickActions = isFreelancer
    ? [
        { to: '/gigs',                      icon: <Search size={18} />,    label: 'Browse Gigs',      desc: 'Discover & apply to new projects',     color: '#8B5CF6' },
        { to: '/freelancer/profile/edit',   icon: <User size={18} />,      label: 'Edit Profile',     desc: 'Update your skills & portfolio',        color: '#06B6D4' },
        { to: '/freelancer/applications',   icon: <FileText size={18} />,  label: 'My Applications',  desc: 'Track all your proposals & statuses',   color: '#10B981' },
        { to: '/messages', icon: <Bell size={18} />, label: 'Messages',          desc: 'Chat with clients & schedule meetings', color: '#F59E0B' },
      ]
    : [
        { to: '/client/gigs/create',  icon: <PlusCircle size={18} />, label: 'Post a Gig',        desc: 'Hire skilled professionals fast',          color: '#06B6D4' },
        { to: '/client/gigs',         icon: <Briefcase size={18} />,  label: 'My Gigs',           desc: 'Manage all your posted gigs',              color: '#8B5CF6' },
        { to: '/freelancers',         icon: <Users size={18} />,      label: 'Browse Freelancers', desc: 'Find & hire top talent directly',         color: '#10B981' },
        { to: '/client/profile/edit', icon: <User size={18} />,       label: 'Edit Profile',      desc: 'Update company & contact info',            color: '#F59E0B' },
      ];

  /* ── render ────────────────────────────────────────────────── */
  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-base)', fontFamily: 'var(--font-sans)', color: 'var(--text-primary)' }}>
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes fadeUp { from { opacity:0; transform:translateY(12px); } to { opacity:1; transform:translateY(0); } }
        .dash-animate { animation: fadeUp 0.4s ease both; }
      `}</style>

      <Navbar />

      {/* ── Hero ───────────────────────────────────────────────── */}
      <div style={{
        background: `linear-gradient(180deg, ${roleColor}10 0%, transparent 100%)`,
        borderBottom: '1px solid var(--border)',
        padding: '2.5rem 1.5rem 2rem',
      }}>
        <div style={{ maxWidth: 1200, margin: '0 auto' }} className="dash-animate">
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
            background: `${roleColor}18`, border: `1px solid ${roleColor}35`,
            borderRadius: '999px', padding: '0.3rem 0.85rem',
            fontSize: '0.75rem', fontWeight: 700, color: roleColor,
            marginBottom: '0.85rem',
          }}>
            {isFreelancer ? '🧑‍💻 Freelancer' : '🏢 Client'}
            {user?.freelancerProfile?.category && ` · ${user.freelancerProfile.category}`}
          </div>

          <h1 style={{
            fontSize: 'clamp(1.75rem, 4vw, 2.6rem)', fontWeight: 900, lineHeight: 1.15,
            background: 'linear-gradient(135deg, #fff 55%, #8B5CF6)',
            WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
            marginBottom: '0.5rem',
          }}>
            Welcome back, {firstName}! 👋
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
            {isFreelancer
              ? 'Your GigConnect freelancer hub — track applications, discover new gigs, and build your career.'
              : 'Your GigConnect client hub — post gigs, review proposals, and hire top talent.'
            }
          </p>

          {/* Profile completeness bar */}
          <div style={{ marginTop: '1.25rem', maxWidth: 360 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Profile Completeness</span>
              <span style={{ fontSize: '0.75rem', fontWeight: 700, color: profileScore >= 70 ? '#34D399' : '#F59E0B' }}>
                {profileScore}%
              </span>
            </div>
            <div style={{ height: 6, background: 'rgba(255,255,255,0.08)', borderRadius: 999 }}>
              <div style={{
                height: '100%', borderRadius: 999,
                width: `${profileScore}%`,
                background: profileScore >= 70
                  ? 'linear-gradient(90deg, #10B981, #34D399)'
                  : 'linear-gradient(90deg, #7C3AED, #F59E0B)',
                transition: 'width 0.8s ease',
              }} />
            </div>
            {profileScore < 70 && (
              <Link to={isFreelancer ? '/freelancer/profile/edit' : '/client/profile/edit'} style={{
                fontSize: '0.72rem', color: roleColor, marginTop: '0.3rem', display: 'block',
                fontWeight: 600,
              }}>
                Complete your profile to unlock more visibility →
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* ── Body ───────────────────────────────────────────────── */}
      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '2rem 1.5rem 4rem' }}>

        {/* Stats row */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
          gap: '1rem', marginBottom: '2rem',
        }} className="dash-animate" >
          {statCards.map((s, i) => (
            <StatCard key={i} {...s} />
          ))}
        </div>

        {/* Two-column layout */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0,1fr) 340px',
          gap: '1.5rem',
          alignItems: 'start',
        }}>

          {/* ── Left column ──────────────────────────────────── */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

            {/* Recent gigs (client: my gigs / freelancer: latest gigs) */}
            <SectionCard
              title={isClient ? 'My Recent Gigs' : 'Latest Gig Opportunities'}
              icon={<Briefcase size={16} color={roleColor} />}
              action={isClient ? 'View all gigs' : 'Browse all gigs'}
              actionTo={isClient ? '/client/gigs' : '/gigs'}
            >
              {recentGigs.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                  {isClient ? (
                    <>
                      <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>📋</div>
                      <div>No gigs posted yet.</div>
                      <Link to="/client/gigs/create" style={{ color: '#06B6D4', fontWeight: 600, marginTop: '0.5rem', display: 'block' }}>
                        Post your first gig →
                      </Link>
                    </>
                  ) : (
                    <>
                      <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>🔍</div>
                      <div>No gigs available right now. Check back soon!</div>
                    </>
                  )}
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {recentGigs.map(gig => (
                    <Link key={gig._id} to={`/gigs/${gig._id}`} style={{
                      display: 'flex', alignItems: 'center', gap: '1rem',
                      padding: '0.85rem 1rem', borderRadius: '12px',
                      background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)',
                      textDecoration: 'none', transition: 'all 0.2s',
                    }}
                      onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(124,58,237,0.3)'; e.currentTarget.style.background = 'rgba(124,58,237,0.04)'; }}
                      onMouseLeave={e => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.05)'; e.currentTarget.style.background = 'rgba(255,255,255,0.02)'; }}
                    >
                      <div style={{
                        width: 40, height: 40, borderRadius: '10px', flexShrink: 0,
                        background: 'rgba(124,58,237,0.12)', border: '1px solid rgba(124,58,237,0.2)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        color: '#A78BFA', fontSize: '0.75rem', fontWeight: 700, textAlign: 'center',
                        lineHeight: 1.2,
                      }}>
                        {gig.category?.slice(0, 2).toUpperCase() || '📋'}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{
                          fontWeight: 700, fontSize: '0.88rem', color: 'white',
                          overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                        }}>
                          {gig.title}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.15rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <span>{fmtBudget(gig.budget)}</span>
                          <span>·</span>
                          <span>{timeAgo(gig.createdAt)}</span>
                          {gig.applicationCount > 0 && (
                            <><span>·</span><span>{gig.applicationCount} proposals</span></>
                          )}
                        </div>
                      </div>
                      <Badge status={gig.status} />
                    </Link>
                  ))}
                </div>
              )}
            </SectionCard>

            {/* Recent applications */}
            <SectionCard
              title={isClient ? 'Recent Proposals Received' : 'My Recent Applications'}
              icon={<FileText size={16} color="#10B981" />}
              action={isClient ? 'Manage gigs' : 'View all applications'}
              actionTo={isClient ? '/client/gigs' : '/freelancer/applications'}
            >
              {recentApps.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                  <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>📭</div>
                  <div>No applications yet.</div>
                  {isFreelancer && (
                    <Link to="/gigs" style={{ color: '#8B5CF6', fontWeight: 600, marginTop: '0.5rem', display: 'block' }}>
                      Browse gigs and apply →
                    </Link>
                  )}
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {recentApps.map(app => {
                    const gig = app.gigId || {};
                    const other = isFreelancer ? app.gigId : app.freelancerId;
                    return (
                      <Link
                        key={app._id}
                        to={`/gigs/${gig._id || gig}`}
                        style={{
                          display: 'flex', alignItems: 'center', gap: '1rem',
                          padding: '0.85rem 1rem', borderRadius: '12px',
                          background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)',
                          textDecoration: 'none', transition: 'all 0.2s',
                        }}
                        onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(16,185,129,0.3)'; e.currentTarget.style.background = 'rgba(16,185,129,0.03)'; }}
                        onMouseLeave={e => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.05)'; e.currentTarget.style.background = 'rgba(255,255,255,0.02)'; }}
                      >
                        <div style={{
                          width: 38, height: 38, borderRadius: '50%', flexShrink: 0,
                          background: 'linear-gradient(135deg, #7C3AED, #06B6D4)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          color: 'white', fontWeight: 800, fontSize: '0.8rem',
                        }}>
                          {(other?.name || gig?.title || '?')[0]?.toUpperCase()}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{
                            fontWeight: 700, fontSize: '0.88rem', color: 'white',
                            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                          }}>
                            {gig.title || 'Untitled Gig'}
                          </div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.15rem', display: 'flex', gap: '0.5rem' }}>
                            {isFreelancer
                              ? <span>Bid: ₹{app.bidAmount?.toLocaleString() || '—'}</span>
                              : <span>from {other?.name || 'Freelancer'}</span>
                            }
                            <span>·</span>
                            <span>{timeAgo(app.createdAt)}</span>
                          </div>
                        </div>
                        <Badge status={app.status} />
                      </Link>
                    );
                  })}
                </div>
              )}
            </SectionCard>
          </div>

          {/* ── Right column ─────────────────────────────────── */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

            {/* Quick Actions */}
            <SectionCard
              title="Quick Actions"
              icon={<Zap size={16} color="#F59E0B" />}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {quickActions.map((a, i) => (
                  <QuickAction key={i} {...a} />
                ))}
              </div>
            </SectionCard>

            {/* Phase progress */}
            <SectionCard
              title="Platform Progress"
              icon={<BarChart2 size={16} color="#8B5CF6" />}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {[
                  { label: 'Auth & Profiles',   done: true  },
                  { label: 'Gig Posting',        done: true  },
                  { label: 'Search & Filtering', done: true  },
                  { label: 'Messaging & Chat',   done: false },
                  { label: 'Reviews & Ratings',  done: false },
                  { label: 'Payments & Escrow',  done: false },
                ].map((p, i) => (
                  <div key={i} style={{
                    display: 'flex', alignItems: 'center', gap: '0.75rem',
                    padding: '0.5rem 0.75rem', borderRadius: '10px',
                    background: p.done ? 'rgba(16,185,129,0.06)' : 'rgba(255,255,255,0.02)',
                  }}>
                    {p.done
                      ? <CheckCircle size={15} color="#34D399" />
                      : <Clock size={15} color="var(--text-muted)" />
                    }
                    <span style={{
                      fontSize: '0.82rem', fontWeight: p.done ? 600 : 400,
                      color: p.done ? '#34D399' : 'var(--text-muted)',
                    }}>
                      {p.label}
                    </span>
                    {!p.done && (
                      <span style={{ marginLeft: 'auto', fontSize: '0.68rem', color: 'var(--text-muted)', background: 'rgba(255,255,255,0.06)', padding: '0.15rem 0.45rem', borderRadius: '999px' }}>
                        Soon
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </SectionCard>

            {/* Profile card */}
            <SectionCard
              title="Your Profile"
              icon={<User size={16} color={roleColor} />}
              action="Edit profile"
              actionTo={isFreelancer ? '/freelancer/profile/edit' : '/client/profile/edit'}
            >
              <div style={{ textAlign: 'center', padding: '0.75rem 0.5rem' }}>
                {user?.avatar
                  ? <img src={user.avatar} alt="" style={{ width: 64, height: 64, borderRadius: '50%', objectFit: 'cover', margin: '0 auto 0.75rem', border: `2px solid ${roleColor}50` }} />
                  : <div style={{
                      width: 64, height: 64, borderRadius: '50%',
                      background: 'linear-gradient(135deg, #7C3AED, #06B6D4)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: '1.5rem', fontWeight: 800, color: 'white',
                      margin: '0 auto 0.75rem', border: `2px solid ${roleColor}50`,
                    }}>
                      {user?.name?.[0]?.toUpperCase()}
                    </div>
                }
                <div style={{ fontWeight: 700, fontSize: '0.95rem', color: 'white' }}>{user?.name}</div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>{user?.email}</div>
                {user?.location?.city && (
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.3rem', display: 'flex', alignItems: 'center', gap: '0.25rem', justifyContent: 'center' }}>
                    <MapPin size={12} /> {user.location.city}
                  </div>
                )}
                {user?.rating?.count >= 3 ? (
                  <div style={{ fontSize: '0.78rem', color: '#FBBF24', marginTop: '0.4rem', display: 'flex', alignItems: 'center', gap: '0.25rem', justifyContent: 'center' }}>
                    <Star size={13} fill="#FBBF24" /> {user.rating.average.toFixed(1)} ({user.rating.count} reviews)
                  </div>
                ) : (
                  <div style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.4)', marginTop: '0.4rem', textAlign: 'center' }}>
                    <span style={{
                      color: user?.role === 'freelancer' ? '#8B5CF6' : '#06B6D4',
                      background: user?.role === 'freelancer' ? 'rgba(139,92,246,0.1)' : 'rgba(6,182,212,0.1)',
                      padding: '0.1rem 0.4rem', borderRadius: '4px', fontWeight: 600, fontSize: '0.65rem'
                    }}>New</span>
                    <span style={{ fontSize: '0.7rem', display: 'block', marginTop: '0.15rem' }}>
                      ({user?.rating?.count || 0} {user?.rating?.count === 1 ? 'review' : 'reviews'})
                    </span>
                  </div>
                )}
              </div>
            </SectionCard>
          </div>
        </div>
      </div>

      {/* Mobile responsive styles */}
      <style>{`
        @media (max-width: 900px) {
          .dash-two-col { grid-template-columns: 1fr !important; }
        }
        @media (max-width: 600px) {
          .dash-stats { grid-template-columns: 1fr 1fr !important; }
        }
      `}</style>
    </div>
  );
}
