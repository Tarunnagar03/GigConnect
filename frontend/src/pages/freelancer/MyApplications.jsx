import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Briefcase, Calendar, DollarSign, Clock, ChevronRight, HelpCircle, ArrowLeft, MessageSquare, Star } from 'lucide-react';
import api from '../../services/api';
import toast from 'react-hot-toast';

const STATUS_STYLE = {
  pending:   { bg: 'rgba(245,158,11,0.12)',  border: 'rgba(245,158,11,0.3)',  color: '#FCD34D', label: '⏳ Pending Review' },
  in_review: { bg: 'rgba(59,130,246,0.12)',  border: 'rgba(59,130,246,0.3)',  color: '#93C5FD', label: '🔍 Under Review' },
  accepted:  { bg: 'rgba(16,185,129,0.12)',  border: 'rgba(16,185,129,0.3)',  color: '#34D399', label: '🎉 Proposal Accepted (Hired)' },
  rejected:  { bg: 'rgba(239,68,68,0.10)',   border: 'rgba(239,68,68,0.25)',  color: '#FCA5A5', label: '❌ Declined' },
};

const MyApplications = () => {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState(null);
  const navigate = useNavigate();

  const handleMessageClient = async (gigId, clientId) => {
    try {
      const { data } = await api.post('/chat/conversations', { gigId, targetUserId: clientId });
      navigate(`/messages/${data.data.conversation._id}`);
    } catch (err) {
      toast.error('Failed to start conversation');
    }
  };

  useEffect(() => {
    const fetchApplications = async () => {
      try {
        const { data } = await api.get('/applications/mine');
        setApplications(data.data.applications || []);
      } catch (err) {
        toast.error('Failed to load your applications');
      } finally {
        setLoading(false);
      }
    };
    fetchApplications();
  }, []);

  const toggleExpand = (id) => {
    setExpandedId(expandedId === id ? null : id);
  };

  if (loading) {
    return (
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        minHeight: '100vh', background: 'var(--bg-base)',
      }}>
        <div style={{
          width: 36, height: 36, border: '3px solid rgba(124,58,237,0.2)',
          borderTop: '3px solid #7C3AED', borderRadius: '50%',
          animation: 'spin 0.8s linear infinite',
        }} />
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: '100vh', background: 'var(--bg-base)',
      fontFamily: 'var(--font-sans)', color: 'var(--text-primary)',
      padding: '2rem 1.5rem', position: 'relative', overflow: 'hidden',
    }}>
      {/* Background radial orb */}
      <div style={{
        position: 'fixed', top: '-10%', right: '-10%', width: 500, height: 500,
        borderRadius: '50%', background: 'radial-gradient(circle, rgba(124,58,237,0.06) 0%, transparent 70%)',
        pointerEvents: 'none',
      }} />

      <div style={{ maxWidth: 840, margin: '0 auto', position: 'relative', zIndex: 1 }}>
        {/* Back Link */}
        <Link to="/dashboard" style={{
          display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
          color: 'var(--text-secondary)', textDecoration: 'none', fontSize: '0.9rem',
          marginBottom: '2rem', transition: 'color 0.2s',
        }}
          onMouseEnter={e => e.target.style.color = 'white'}
          onMouseLeave={e => e.target.style.color = 'var(--text-secondary)'}
        >
          <ArrowLeft size={16} /> Back to Dashboard
        </Link>

        {/* Title */}
        <div style={{ marginBottom: '2.5rem' }}>
          <h1 style={{
            fontSize: '1.8rem', fontWeight: 800, margin: 0,
            background: 'linear-gradient(135deg, #fff 60%, #8B5CF6)',
            WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
          }}>
            My Applications
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginTop: '0.25rem' }}>
            Track details, budgets, and response statuses of your submitted job proposals
          </p>
        </div>

        {/* Proposals List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {applications.map((app) => {
            const gig = app.gigId || {};
            const client = gig.clientId || {};
            const statusConfig = STATUS_STYLE[app.status] || STATUS_STYLE.pending;
            const isExpanded = expandedId === app._id;

            return (
              <div
                key={app._id}
                style={{
                  background: 'rgba(255,255,255,0.02)', backdropFilter: 'blur(20px)',
                  border: '1px solid rgba(255,255,255,0.07)', borderRadius: '20px',
                  padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem',
                  transition: 'border-color 0.2s',
                }}
              >
                {/* Header: Gig Title & Status Badge */}
                <div style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start',
                  flexWrap: 'wrap', gap: '1rem'
                }}>
                  <div>
                    {gig._id ? (
                      <Link to={`/gigs/${gig._id}`} style={{ textDecoration: 'none' }}>
                        <h2 style={{
                          fontSize: '1.15rem', fontWeight: 800, color: 'white', margin: 0,
                          transition: 'color 0.2s'
                        }}
                          onMouseEnter={e => e.target.style.color = '#C084FC'}
                          onMouseLeave={e => e.target.style.color = 'white'}
                        >
                          {gig.title}
                        </h2>
                      </Link>
                    ) : (
                      <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'rgba(255,255,255,0.4)', margin: 0 }}>
                        [Deleted Listing / Archives]
                      </h2>
                    )}
                    
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.4rem' }}>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                        Client: <strong style={{ color: 'white' }}>{client.name || 'Anonymous'}</strong>
                      </span>
                      {client.location?.city && (
                        <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          • 📍 {client.location.city}
                        </span>
                      )}
                    </div>
                  </div>

                  <span style={{
                    padding: '0.35rem 0.85rem', borderRadius: 'var(--radius-full)',
                    background: statusConfig.bg, border: `1px solid ${statusConfig.border}`,
                    color: statusConfig.color, fontSize: '0.78rem', fontWeight: 700,
                    whiteSpace: 'nowrap',
                  }}>
                    {statusConfig.label}
                  </span>
                </div>

                {/* Proposal Bid Summary Grid */}
                <div style={{
                  display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
                  gap: '1rem', background: 'rgba(255,255,255,0.01)', border: '1px solid rgba(255,255,255,0.04)',
                  borderRadius: '12px', padding: '1rem', marginTop: '0.25rem'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <div style={{
                      width: 32, height: 32, borderRadius: '8px', background: 'rgba(52,211,153,0.1)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#34D399'
                    }}>
                      <DollarSign size={16} />
                    </div>
                    <div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Your Bid Price</div>
                      <div style={{ fontSize: '0.9rem', fontWeight: 700, color: 'white' }}>₹{app.bidAmount.toLocaleString()}</div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <div style={{
                      width: 32, height: 32, borderRadius: '8px', background: 'rgba(139,92,246,0.1)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#A78BFA'
                    }}>
                      <Clock size={16} />
                    </div>
                    <div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Estimated Delivery</div>
                      <div style={{ fontSize: '0.9rem', fontWeight: 700, color: 'white' }}>{app.estimatedDuration}</div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <div style={{
                      width: 32, height: 32, borderRadius: '8px', background: 'rgba(255,255,255,0.03)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'rgba(255,255,255,0.5)'
                    }}>
                      <Calendar size={16} />
                    </div>
                    <div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Applied Date</div>
                      <div style={{ fontSize: '0.9rem', fontWeight: 600, color: 'white' }}>
                        {new Date(app.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Cover Letter Section (Expandable) */}
                <div>
                  <button
                    onClick={() => toggleExpand(app._id)}
                    style={{
                      background: 'transparent', border: 'none', color: '#A78BFA',
                      cursor: 'pointer', padding: 0, fontSize: '0.82rem', fontWeight: 600,
                      display: 'inline-flex', alignItems: 'center', gap: '0.25rem',
                    }}
                  >
                    {isExpanded ? 'Hide Cover Letter ▲' : 'Show Submitted Cover Letter ▼'}
                  </button>

                  <AnimatePresence>
                    {isExpanded && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        style={{ overflow: 'hidden' }}
                      >
                        <p style={{
                          color: 'var(--text-secondary)', fontSize: '0.85rem', lineHeight: 1.6,
                          background: 'rgba(255,255,255,0.02)', padding: '1rem', borderRadius: '10px',
                          border: '1px solid rgba(255,255,255,0.04)', margin: '0.5rem 0 0 0',
                          whiteSpace: 'pre-wrap',
                        }}>
                          {app.coverLetter}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
                
                {/* Actions Footer */}
                {app.status === 'accepted' && client._id && (
                  <div style={{ marginTop: '0.5rem', display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '1rem', flexWrap: 'wrap' }}>
                    <button
                      onClick={() => handleMessageClient(gig._id, client._id)}
                      style={{
                        padding: '0.65rem 1.25rem', borderRadius: '8px', background: 'var(--primary)',
                        color: 'white', border: 'none', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600,
                        display: 'flex', alignItems: 'center', gap: '0.5rem', transition: 'background 0.2s',
                      }}
                    >
                      <MessageSquare size={16} /> Message Client
                    </button>
                    {gig.status === 'completed' && (
                      <button
                        onClick={() => navigate(`/review/${gig._id}`)}
                        style={{
                          padding: '0.65rem 1.25rem', borderRadius: '8px',
                          background: 'rgba(251,191,36,0.12)', border: '1px solid rgba(251,191,36,0.3)',
                          color: '#FBBF24', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600,
                          display: 'flex', alignItems: 'center', gap: '0.5rem',
                        }}
                      >
                        <Star size={15} /> Leave Review
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {applications.length === 0 && (
            <div style={{
              textAlign: 'center', padding: '5rem 2rem',
              border: '1px dashed rgba(255,255,255,0.1)', borderRadius: '24px',
              background: 'rgba(255,255,255,0.01)',
            }}>
              <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📋</div>
              <h3 style={{ color: 'white', fontWeight: 700, margin: '0 0 0.5rem 0' }}>No active applications</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', maxWidth: 380, margin: '0 auto', marginBottom: '1.5rem' }}>
                You haven't submitted proposals to any gigs yet. Browse the discover feed to find projects matching your profile!
              </p>
              <Link
                to="/gigs"
                style={{
                  display: 'inline-block', padding: '0.65rem 1.75rem', borderRadius: '10px',
                  background: 'linear-gradient(135deg, #7C3AED, #6D28D9)', color: 'white',
                  textDecoration: 'none', fontWeight: 600, fontSize: '0.88rem',
                  boxShadow: '0 4px 15px rgba(124,58,237,0.3)',
                }}
              >
                Browse Job Feed
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MyApplications;
