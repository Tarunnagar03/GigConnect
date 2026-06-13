import { Link, useNavigate } from 'react-router-dom';
import { Zap, Bell, MessageSquare } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function Navbar() {
  const { user, logout, unreadCount } = useAuth();
  const navigate = useNavigate();

  if (!user) return null;

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const isFreelancer = user.role === 'freelancer';
  const roleColor = isFreelancer ? '#8B5CF6' : '#06B6D4';

  const links = isFreelancer
    ? [
        { to: '/gigs', label: 'Browse Gigs' },
        { to: '/freelancer/applications', label: 'Applications' },
        { to: '/freelancer/profile/edit', label: 'Profile' },
        { to: '/wallet', label: 'Wallet 💳' }
      ]
    : [
        { to: '/client/gigs', label: 'My Gigs' },
        { to: '/client/gigs/create', label: 'Post Gig' },
        { to: '/freelancers', label: 'Freelancers' },
        { to: '/client/profile/edit', label: 'Profile' },
        { to: '/wallet', label: 'Wallet 💳' }
      ];

  return (
    <nav style={{
      position: 'sticky', top: 0, zIndex: 200,
      background: 'rgba(10,10,15,0.85)', backdropFilter: 'blur(16px)',
      borderBottom: '1px solid var(--border)',
      padding: '0 1.5rem', height: 64,
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    }}>
      <Link to="/dashboard" style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', textDecoration: 'none', color: 'inherit' }}>
        <div style={{
          width: 36, height: 36, borderRadius: '10px',
          background: 'linear-gradient(135deg, #7C3AED, #06B6D4)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <Zap size={18} color="white" />
        </div>
        <span style={{ fontWeight: 800, fontSize: '1.15rem', fontFamily: 'var(--font-display)', color: 'white' }}>GigConnect</span>
      </Link>

      <div className="nav-links" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
        {links.map(link => (
          <Link key={link.to} to={link.to} style={{
            padding: '0.4rem 0.85rem', borderRadius: '8px', fontSize: '0.83rem',
            fontWeight: 500, color: 'var(--text-secondary)', transition: 'all 0.2s', textDecoration: 'none'
          }}
            onMouseEnter={e => { e.currentTarget.style.color = 'white'; e.currentTarget.style.background = 'rgba(255,255,255,0.06)'; }}
            onMouseLeave={e => { e.currentTarget.style.color = 'var(--text-secondary)'; e.currentTarget.style.background = 'transparent'; }}
          >
            {link.label}
          </Link>
        ))}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        <Link to="/messages" style={{ position: 'relative', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center' }}
          onMouseEnter={e => e.currentTarget.style.color = 'white'}
          onMouseLeave={e => e.currentTarget.style.color = 'var(--text-secondary)'}
        >
          <MessageSquare size={20} />
          {unreadCount > 0 && (
            <span style={{
              position: 'absolute', top: -6, right: -8,
              background: '#EF4444', color: 'white', fontSize: '0.65rem', fontWeight: 700,
              padding: '0.1rem 0.35rem', borderRadius: '999px', border: '2px solid rgba(10,10,15,1)'
            }}>
              {unreadCount}
            </span>
          )}
        </Link>

        <div style={{ 
          fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase',
          padding: '0.25rem 0.6rem', borderRadius: '6px',
          background: `${roleColor}20`, color: roleColor, letterSpacing: '0.02em'
        }}>
          {user.role}
        </div>
<Link to={`/profile/${user._id}`} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', textDecoration: 'none' }}>
  {user.avatar
    ? <img src={user.avatar} alt="" style={{ width: 32, height: 32, borderRadius: '50%', objectFit: 'cover', border: `2px solid ${roleColor}50` }} />
    : <div style={{
        width: 32, height: 32, borderRadius: '50%',
        background: 'linear-gradient(135deg, #7C3AED, #06B6D4)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: '0.75rem', fontWeight: 800, color: 'white',
        border: `2px solid ${roleColor}50`,
      }}>
        {user.name?.[0]?.toUpperCase()}
      </div>
  }
</Link>
{user && (
  <div style={{
    marginLeft: '0.5rem',
    padding: '0.2rem 0.5rem',
    borderRadius: '999px',
    background: 'rgba(255,255,255,0.1)',
    color: 'rgba(255,255,255,0.8)',
    fontSize: '0.75rem',
    fontWeight: 500,
  }}>
    {user?.profileScore ? `${user.profileScore}%` : '0%'}
  </div>
)}
        <button
          onClick={handleLogout}
          title="Sign out"
          style={{
            padding: '0.45rem 0.9rem', borderRadius: '8px',
            border: '1px solid rgba(255,255,255,0.08)', background: 'transparent',
            color: 'rgba(255,255,255,0.5)', fontSize: '0.82rem', cursor: 'pointer',
            display: 'flex', alignItems: 'center', gap: '0.35rem', transition: 'all 0.2s',
          }}
          onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(239,68,68,0.4)'; e.currentTarget.style.color = '#F87171'; }}
          onMouseLeave={e => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)'; e.currentTarget.style.color = 'rgba(255,255,255,0.5)'; }}
        >
          Sign out
        </button>
      </div>
      <style>{`
        @media (max-width: 768px) {
          .nav-links { display: none !important; }
        }
      `}</style>
    </nav>
  );
}
