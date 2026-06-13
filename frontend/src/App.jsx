import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';

// ─── Auth Pages ───────────────────────────────────────────────────
import Login    from './pages/auth/Login';
import Register from './pages/auth/Register';
import ForgotPassword from './pages/auth/ForgotPassword';
import ResetPassword  from './pages/auth/ResetPassword';

// ─── Dashboard ────────────────────────────────────────────────────
import Dashboard from './pages/Dashboard';

// ─── Chat System ──────────────────────────────────────────────────
import InboxLayout from './pages/chat/InboxLayout';

// ─── Profile Pages ────────────────────────────────────────────────
import FreelancerProfileEdit from './pages/freelancer/ProfileEdit';
import ClientProfileEdit     from './pages/client/ProfileEdit';
import UserProfile           from './pages/shared/UserProfile';
import MyApplications        from './pages/freelancer/MyApplications';

// ─── Gig Pages ────────────────────────────────────────────────────
import CreateGig from './pages/gigs/CreateGig';
import MyGigs   from './pages/gigs/MyGigs';
import GigDetail from './pages/gigs/GigDetail';
import GigFeed   from './pages/gigs/GigFeed';

// ─── Client Pages ─────────────────────────────────────────────────
import FreelancerDirectory from './pages/client/FreelancerDirectory';

// ─── Review Pages ─────────────────────────────────────────────────
import LeaveReviewPage from './pages/shared/LeaveReviewPage';

// ─── Payment / Wallet Page ────────────────────────────────────────
import Wallet from './pages/shared/Wallet';

// ─── Placeholder (admin only now) ─────────────────────────────────
const ComingSoon = ({ page }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate ? useNavigate() : null;

  const handleLogout = async () => {
    await logout();
    window.location.href = '/login';
  };

  const roleColor   = user?.role === 'freelancer' ? '#8B5CF6' : '#06B6D4';
  const roleLabel   = user?.role === 'freelancer' ? '🧑‍💻 Freelancer' : '🏢 Client';
  const firstName   = user?.name?.split(' ')[0] || 'there';
  const category    = user?.freelancerProfile?.category;

  const cards = user?.role === 'freelancer'
    ? [
        { icon: '🔍', title: 'Browse Gigs',      desc: 'Find work that matches your skills',  color: '#8B5CF6', to: '/gigs',                   live: true  },
        { icon: '📝', title: 'Edit Profile',      desc: 'Showcase your portfolio & skills',     color: '#06B6D4', to: '/freelancer/profile/edit', live: true  },
        { icon: '📋', title: 'My Applications',  desc: 'Track details & responses of your bids',color: '#10B981', to: '/freelancer/applications', live: true  },
        { icon: '💬', title: 'Messages',          desc: 'Chat with clients & collaborators',    color: '#F59E0B', to: null,                      live: false },
      ]
    : [
        { icon: '📢', title: 'Post a Gig',        desc: 'Hire skilled professionals fast',      color: '#06B6D4', to: '/client/gigs/create',      live: true  },
        { icon: '🔍', title: 'Browse Freelancers', desc: 'Find and hire top local freelancer talent', color: '#8B5CF6', to: '/freelancers',          live: true  },
        { icon: '🗂️', title: 'My Gigs',           desc: 'Manage all your posted gigs',          color: '#10B981', to: '/client/gigs',             live: true  },
        { icon: '📝', title: 'Edit Profile',       desc: 'Update company & contact info',        color: '#F59E0B', to: '/client/profile/edit',     live: true  },
      ];

  return (
    <div style={{
      minHeight: '100vh', background: 'var(--bg-base)',
      fontFamily: 'var(--font-sans)', padding: '2rem',
      color: 'var(--text-primary)',
    }}>
      {/* Header */}
      <div style={{
        maxWidth: 900, margin: '0 auto',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        marginBottom: '3rem',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{
            width: 38, height: 38, borderRadius: '10px',
            background: 'linear-gradient(135deg, #7C3AED, #06B6D4)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '1rem',
          }}>⚡</div>
          <span style={{ fontWeight: 800, fontSize: '1.2rem' }}>GigConnect</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <Link to={`/profile/${user?._id}`} title="View Public Profile" style={{ display: 'flex', alignItems: 'center', textDecoration: 'none' }}>
            {user?.avatar ? (
              <img src={user.avatar} alt={user.name} style={{
                width: 34, height: 34, borderRadius: '50%', objectFit: 'cover',
                border: '2px solid rgba(255,255,255,0.15)',
                transition: 'border-color 0.2s',
              }}
                onMouseEnter={e => e.currentTarget.style.borderColor = roleColor}
                onMouseLeave={e => e.currentTarget.style.borderColor = 'rgba(255,255,255,0.15)'}
              />
            ) : (
              <div style={{
                width: 34, height: 34, borderRadius: '50%',
                background: 'linear-gradient(135deg, #7C3AED, #06B6D4)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '0.85rem', fontWeight: 800, color: 'white',
                border: '2px solid rgba(255,255,255,0.15)',
                transition: 'border-color 0.2s',
              }}
                onMouseEnter={e => e.currentTarget.style.borderColor = roleColor}
                onMouseLeave={e => e.currentTarget.style.borderColor = 'rgba(255,255,255,0.15)'}
              >
                {user?.name?.charAt(0)?.toUpperCase()}
              </div>
            )}
          </Link>
          <button
            onClick={handleLogout}
            style={{
              padding: '0.5rem 1.25rem', borderRadius: '10px',
              border: '1px solid rgba(255,255,255,0.1)', background: 'transparent',
              color: 'rgba(255,255,255,0.6)', cursor: 'pointer',
              fontFamily: 'var(--font-sans)', fontSize: '0.85rem',
              transition: 'all 0.2s',
            }}
            onMouseEnter={e => e.target.style.borderColor = 'rgba(239,68,68,0.5)'}
            onMouseLeave={e => e.target.style.borderColor = 'rgba(255,255,255,0.1)'}
          >
            Sign out
          </button>
        </div>
      </div>

      <div style={{ maxWidth: 900, margin: '0 auto' }}>
        {/* Welcome hero */}
        <div style={{
          background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)',
          borderRadius: '20px', padding: '2.5rem', marginBottom: '2rem',
          position: 'relative', overflow: 'hidden',
        }}>
          <div style={{
            position: 'absolute', top: '-60px', right: '-60px', width: 200, height: 200,
            borderRadius: '50%',
            background: `radial-gradient(circle, ${roleColor}22 0%, transparent 70%)`,
          }} />
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
            background: `${roleColor}20`, border: `1px solid ${roleColor}40`,
            borderRadius: '999px', padding: '0.3rem 0.9rem',
            fontSize: '0.78rem', fontWeight: 600, color: roleColor,
            marginBottom: '1rem',
          }}>
            {roleLabel}{category && ` · ${category}`}
          </div>
          <h1 style={{
            fontSize: 'clamp(1.5rem, 4vw, 2.2rem)', fontWeight: 800,
            background: 'linear-gradient(135deg, #fff 60%, #8B5CF6)',
            WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
            marginBottom: '0.5rem',
          }}>
            Welcome aboard, {firstName}! 🎉
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', maxWidth: 480 }}>
            Your account is ready. Full dashboards, gig posting, and real-time chat are launching in Phase 2 — stay tuned!
          </p>

          {/* Phase progress */}
          <div style={{ marginTop: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            {['Auth ✅', 'Gigs ✅', 'Search ✅', 'Chat 🔜', 'Payments 🔜'].map((label, i) => (
              <div key={i} style={{
                padding: '0.35rem 0.85rem', borderRadius: '999px', fontSize: '0.75rem',
                background: i <= 2 ? 'rgba(16,185,129,0.15)' : 'rgba(255,255,255,0.05)',
                border: `1px solid ${i <= 2 ? 'rgba(16,185,129,0.3)' : 'rgba(255,255,255,0.08)'}`,
                color: i <= 2 ? '#34D399' : 'rgba(255,255,255,0.4)',
                fontWeight: i <= 2 ? 600 : 400,
              }}>{label}</div>
            ))}
          </div>
        </div>

        {/* Quick actions grid */}
        <h2 style={{ fontSize: '1rem', fontWeight: 700, color: 'rgba(255,255,255,0.5)', marginBottom: '1rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
          Quick Actions
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1rem' }}>
          {cards.map((card, i) => {
            const inner = (
              <>
                <div style={{ fontSize: '1.8rem', marginBottom: '0.75rem' }}>{card.icon}</div>
                <div style={{ fontWeight: 700, fontSize: '0.95rem', color: 'white', marginBottom: '0.3rem' }}>{card.title}</div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>{card.desc}</div>
                <div style={{
                  marginTop: '1rem', fontSize: '0.72rem', fontWeight: 600,
                  color: card.color, background: `${card.color}15`,
                  display: 'inline-block', padding: '0.2rem 0.6rem', borderRadius: '999px',
                }}>{card.live ? '✅ Live' : '🔜 Coming Soon'}</div>
              </>
            );
            return card.live && card.to ? (
              <Link key={i} to={card.to} style={{
                background: 'rgba(255,255,255,0.04)', border: `1px solid ${card.color}25`,
                borderRadius: '16px', padding: '1.5rem', cursor: 'pointer',
                transition: 'all 0.25s', textDecoration: 'none', display: 'block',
              }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = `${card.color}60`; e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = `0 8px 24px ${card.color}20`; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = `${card.color}25`; e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = 'none'; }}
              >
                {inner}
              </Link>
            ) : (
              <div key={i} style={{
                background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)',
                borderRadius: '16px', padding: '1.5rem', cursor: 'not-allowed', opacity: 0.5,
              }}>
                {inner}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};


// ─── Protected Route ──────────────────────────────────────────────
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();

  if (loading) return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      minHeight: '100vh', background: 'var(--bg-base)',
    }}>
      <div style={{
        width: 40, height: 40, border: '3px solid rgba(124,58,237,0.3)',
        borderTop: '3px solid #7C3AED', borderRadius: '50%',
        animation: 'spin 0.8s linear infinite',
      }} />
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );

  if (!user) return <Navigate to="/login" state={{ from: window.location }} replace />;
  if (allowedRoles && !allowedRoles.includes(user.role))
    return <Navigate to="/unauthorized" replace />;

  return children;
};

// ─── App Routes ───────────────────────────────────────────────────
function AppRoutes() {
  return (
    <Routes>
      {/* Public — Auth */}
      <Route path="/"                        element={<Navigate to="/login" replace />} />
      <Route path="/login"                   element={<Login />} />
      <Route path="/register"                element={<Register />} />
      <Route path="/forgot-password"         element={<ForgotPassword />} />
      <Route path="/reset-password/:token"   element={<ResetPassword />} />

      {/* Shared Dashboard (replaces ComingSoon) */}
      <Route path="/dashboard" element={
        <ProtectedRoute>
          <Dashboard />
        </ProtectedRoute>
      } />

      {/* Freelancer routes */}
      <Route path="/freelancer/profile/edit" element={
        <ProtectedRoute allowedRoles={['freelancer']}>
          <FreelancerProfileEdit />
        </ProtectedRoute>
      } />
      <Route path="/freelancer/applications" element={
        <ProtectedRoute allowedRoles={['freelancer']}>
          <MyApplications />
        </ProtectedRoute>
      } />
      {/* catch-all for freelancer → go to dashboard */}
      <Route path="/freelancer/*" element={
        <ProtectedRoute allowedRoles={['freelancer']}>
          <Navigate to="/dashboard" replace />
        </ProtectedRoute>
      } />

      {/* Client routes */}
      <Route path="/client/profile/edit" element={
        <ProtectedRoute allowedRoles={['client']}>
          <ClientProfileEdit />
        </ProtectedRoute>
      } />
      <Route path="/client/gigs" element={
        <ProtectedRoute allowedRoles={['client']}>
          <MyGigs />
        </ProtectedRoute>
      } />
      <Route path="/client/gigs/create" element={
        <ProtectedRoute allowedRoles={['client']}>
          <CreateGig />
        </ProtectedRoute>
      } />
      <Route path="/client/gigs/:id/edit" element={
        <ProtectedRoute allowedRoles={['client']}>
          <CreateGig />
        </ProtectedRoute>
      } />
      {/* catch-all for client → go to dashboard */}
      <Route path="/client/*" element={
        <ProtectedRoute allowedRoles={['client']}>
          <Navigate to="/dashboard" replace />
        </ProtectedRoute>
      } />

      {/* Freelancer Directory (client only) */}
      <Route path="/freelancers" element={
        <ProtectedRoute allowedRoles={['client']}>
          <FreelancerDirectory />
        </ProtectedRoute>
      } />

      {/* Gig Browse & Detail */}
      <Route path="/gigs"     element={
        <ProtectedRoute>
          <GigFeed />
        </ProtectedRoute>
      } />
      <Route path="/gigs/:id" element={<GigDetail />} />

      {/* Public — User Profile */}
      <Route path="/profile/:id" element={
        <ProtectedRoute>
          <UserProfile />
        </ProtectedRoute>
      } />

      {/* Messaging / Inbox */}
      <Route path="/messages" element={
        <ProtectedRoute>
          <InboxLayout />
        </ProtectedRoute>
      } />
      <Route path="/messages/:conversationId" element={
        <ProtectedRoute>
          <InboxLayout />
        </ProtectedRoute>
      } />

      {/* Reviews */}
      <Route path="/review/:gigId" element={
        <ProtectedRoute>
          <LeaveReviewPage />
        </ProtectedRoute>
      } />

      {/* Wallet */}
      <Route path="/wallet" element={
        <ProtectedRoute>
          <Wallet />
        </ProtectedRoute>
      } />

      {/* Admin (Phase 7+) */}
      <Route path="/admin/*" element={
        <ProtectedRoute allowedRoles={['admin']}>
          <ComingSoon page="Admin Dashboard" />
        </ProtectedRoute>
      } />

      {/* Catch All */}
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

// ─── Root App ─────────────────────────────────────────────────────
function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );
}

export default App;
