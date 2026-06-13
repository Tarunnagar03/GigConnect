import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  User, Mail, Phone, MapPin, Briefcase, Globe,
  Award, DollarSign, Zap, ChevronLeft, Link2,
  BookOpen, Star, Calendar, MessageSquare, Clock, Check, X
} from 'lucide-react';
import api from '../../services/api';
import toast from 'react-hot-toast';
import ReviewCard from '../../components/reviews/ReviewCard';

const UserProfile = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [profileUser, setProfileUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reviews, setReviews] = useState([]);
  const [filterRating, setFilterRating] = useState('All');
  const [sortBy, setSortBy] = useState('recent');

  const processedReviews = reviews
    .filter(r => filterRating === 'All' || r.rating === Number(filterRating))
    .sort((a, b) => {
      if (sortBy === 'recent') return new Date(b.createdAt) - new Date(a.createdAt);
      if (sortBy === 'highest') return b.rating - a.rating;
      if (sortBy === 'lowest') return a.rating - b.rating;
      return 0;
    });

  useEffect(() => {
    const fetchProfile = async () => {
      setLoading(true);
      setError('');
      try {
        const { data } = await api.get(`/profiles/${id}`);
        setProfileUser(data.data.user);
      } catch (err) {
        setError(err.response?.data?.error || 'Profile not found or error loading profile');
        toast.error('Failed to load profile');
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, [id]);

  useEffect(() => {
    const fetchReviews = async () => {
      try {
        const { data } = await api.get(`/reviews/user/${id}`);
        setReviews(data.data.reviews);
      } catch { /* non-critical, silently ignore */ }
    };
    if (id) fetchReviews();
  }, [id]);

  if (loading) {
    return (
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
  }

  if (error || !profileUser) {
    return (
      <div style={{
        minHeight: '100vh', background: 'var(--bg-base)',
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        padding: '2rem', color: 'var(--text-primary)', fontFamily: 'var(--font-sans)',
      }}>
        <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>⚠️</div>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '0.5rem' }}>Oops!</h2>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', textAlign: 'center', maxWidth: 400 }}>
          {error || 'The profile you are looking for does not exist or has been deactivated.'}
        </p>
        <button
          onClick={() => navigate(-1)}
          style={{
            padding: '0.6rem 1.5rem', borderRadius: '10px',
            background: 'linear-gradient(135deg, #7C3AED, #6D28D9)', border: 'none',
            color: 'white', fontWeight: 600, cursor: 'pointer',
          }}
        >
          Go Back
        </button>
      </div>
    );
  }

  const isFreelancer = profileUser.role === 'freelancer';
  const roleColor = isFreelancer ? '#8B5CF6' : '#06B6D4';
  const roleLabel = isFreelancer ? '🧑‍💻 Freelancer' : '🏢 Client';
  const category = isFreelancer ? profileUser.freelancerProfile?.category : profileUser.clientProfile?.industry;

  return (
    <div style={{
      minHeight: '100vh', background: 'var(--bg-base)',
      fontFamily: 'var(--font-sans)', color: 'var(--text-primary)',
      padding: '2rem 1.5rem', position: 'relative', overflow: 'hidden',
    }}>
      {/* Background Orbs */}
      <div style={{
        position: 'fixed', top: '-10%', right: '-10%', width: 500, height: 500,
        borderRadius: '50%', background: `radial-gradient(circle, ${roleColor}15 0%, transparent 70%)`,
        pointerEvents: 'none',
      }} />
      <div style={{
        position: 'fixed', bottom: '-10%', left: '-10%', width: 400, height: 400,
        borderRadius: '50%', background: 'radial-gradient(circle, rgba(124,58,237,0.08) 0%, transparent 70%)',
        pointerEvents: 'none',
      }} />

      <div style={{ maxWidth: 960, margin: '0 auto', position: 'relative', zIndex: 1 }}>
        {/* Back navigation */}
        <button
          onClick={() => navigate(-1)}
          style={{
            display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
            background: 'transparent', border: 'none', color: 'var(--text-secondary)',
            cursor: 'pointer', fontSize: '0.9rem', marginBottom: '2rem', padding: 0,
            transition: 'color 0.2s',
          }}
          onMouseEnter={e => e.currentTarget.style.color = 'white'}
          onMouseLeave={e => e.currentTarget.style.color = 'var(--text-secondary)'}
        >
          <ChevronLeft size={16} /> Back
        </button>

        {/* Profile Card Header */}
        <div style={{
          background: 'rgba(255,255,255,0.02)', backdropFilter: 'blur(20px)',
          border: '1px solid rgba(255,255,255,0.08)', borderRadius: '24px',
          padding: '2.5rem', marginBottom: '2rem',
          display: 'flex', flexDirection: 'column', gap: '2rem',
        }}>
          <div style={{
            display: 'flex', flexDirection: 'column', gap: '1.5rem',
            alignItems: 'center', textAlign: 'center',
            justifyContent: 'flex-start',
          }} className="profile-header-content">
            {/* Avatar */}
            {profileUser.avatar ? (
              <img src={profileUser.avatar} alt={profileUser.name} style={{
                width: 120, height: 120, borderRadius: '50%',
                objectFit: 'cover', flexShrink: 0,
                boxShadow: `0 0 0 4px ${roleColor}25`,
              }} />
            ) : (
              <div style={{
                width: 120, height: 120, borderRadius: '50%',
                background: `linear-gradient(135deg, ${roleColor}, #7C3AED)`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '3rem', fontWeight: 800, color: 'white', flexShrink: 0,
                boxShadow: `0 0 0 4px ${roleColor}25`,
              }}>
                {profileUser.name?.charAt(0)?.toUpperCase()}
              </div>
            )}

            {/* Core Info */}
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                <div style={{
                  display: 'inline-flex', alignSelf: 'center', alignItems: 'center', gap: '0.4rem',
                  background: `${roleColor}20`, border: `1px solid ${roleColor}40`,
                  borderRadius: '999px', padding: '0.25rem 0.8rem',
                  fontSize: '0.78rem', fontWeight: 600, color: roleColor,
                }}>
                  {roleLabel}
                </div>
                <h1 style={{ fontSize: '2rem', fontWeight: 800, color: 'white', margin: 0 }}>
                  {profileUser.name}
                </h1>
                {isFreelancer && profileUser.freelancerProfile?.title && (
                  <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem', margin: 0 }}>
                    {profileUser.freelancerProfile.title}
                  </p>
                )}
                {!isFreelancer && profileUser.clientProfile?.companyName && (
                  <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem', margin: 0 }}>
                    Owner at <span style={{ color: 'white', fontWeight: 600 }}>{profileUser.clientProfile.companyName}</span>
                  </p>
                )}

                {/* Stars / Ratings */}
                {profileUser.rating?.count >= 3 ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', justifyContent: 'center', marginTop: '0.5rem' }}>
                    <div style={{ display: 'flex', color: '#F59E0B' }}>
                      {[...Array(5)].map((_, i) => (
                        <Star key={i} size={16} fill={i < Math.round(profileUser.rating?.average || 0) ? '#F59E0B' : 'none'} style={{ opacity: i < Math.round(profileUser.rating?.average || 0) ? 1 : 0.25 }} />
                      ))}
                    </div>
                    <span style={{ fontSize: '0.9rem', color: 'white', fontWeight: 600 }}>
                      {profileUser.rating?.average || '0.0'}
                    </span>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      ({profileUser.rating?.count || 0} reviews)
                    </span>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.25rem', marginTop: '0.5rem' }}>
                    <span style={{
                      display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
                      background: 'rgba(139,92,246,0.1)', border: '1px solid rgba(139,92,246,0.25)',
                      color: '#A78BFA', padding: '0.2rem 0.75rem', borderRadius: '999px',
                      fontSize: '0.78rem', fontWeight: 600
                    }}>
                      New ({profileUser.rating?.count || 0} {profileUser.rating?.count === 1 ? 'review' : 'reviews'})
                    </span>
                    <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                      (Average rating visible after 3 reviews)
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div style={{
            height: 1, background: 'rgba(255,255,255,0.06)', margin: '0.5rem 0'
          }} />

          {/* Quick contact / locations */}
          <div style={{
            display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '1.25rem', fontSize: '0.9rem', color: 'var(--text-secondary)',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <MapPin size={16} style={{ color: roleColor }} />
              <span>{profileUser.location?.city || 'No Location Specified'}{profileUser.location?.state ? `, ${profileUser.location.state}` : ''}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Mail size={16} style={{ color: roleColor }} />
              <a href={`mailto:${profileUser.email}`} style={{ color: 'inherit', textDecoration: 'none' }}>{profileUser.email}</a>
            </div>
            {profileUser.phone && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Phone size={16} style={{ color: roleColor }} />
                <span>{profileUser.phone}</span>
              </div>
            )}
            {!isFreelancer && profileUser.clientProfile?.companyWebsite && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Globe size={16} style={{ color: roleColor }} />
                <a href={profileUser.clientProfile.companyWebsite} target="_blank" rel="noopener noreferrer" style={{ color: '#06B6D4', textDecoration: 'none' }}>
                  Visit Website
                </a>
              </div>
            )}
          </div>
        </div>

        {/* CSS Stylesheet for User Profile responsive design */}
        <style>{`
          @media (min-width: 640px) {
            .profile-header-content {
              flex-direction: row !important;
              text-align: left !important;
              align-items: flex-start !important;
            }
          }
          @media (min-width: 768px) {
            .profile-details-grid {
              grid-template-columns: 2.5fr 1.2fr !important;
            }
          }
        `}</style>

        {/* Main Profile Details Grid */}
        <div style={{
          display: 'grid', gridTemplateColumns: '1fr', gap: '2rem',
        }} className="profile-details-grid">
          {/* Main Info Columns */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            {/* Bio / Description */}
            <div style={{
              background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.07)',
              borderRadius: '20px', padding: '2rem',
            }}>
              <h2 style={{ fontSize: '1.1rem', color: 'white', fontWeight: 700, marginBottom: '1rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                About
              </h2>
              <p style={{
                color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: 1.7,
                margin: 0, whiteSpace: 'pre-wrap',
              }}>
                {isFreelancer
                  ? profileUser.freelancerProfile?.bio || "This freelancer hasn't written a bio yet."
                  : profileUser.clientProfile?.bio || "This client hasn't written a description yet."
                }
              </p>
            </div>

            {/* Freelancer Specifics (Skills & Portfolio) */}
            {isFreelancer && (
              <>
                {/* Skills tags */}
                <div style={{
                  background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.07)',
                  borderRadius: '20px', padding: '2rem',
                }}>
                  <h2 style={{ fontSize: '1.1rem', color: 'white', fontWeight: 700, marginBottom: '1.25rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Skills & Services
                  </h2>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
                    {profileUser.freelancerProfile?.skills?.map(skill => (
                      <span key={skill} style={{
                        padding: '0.4rem 1rem', borderRadius: '999px',
                        background: 'rgba(124,58,237,0.12)', border: '1px solid rgba(124,58,237,0.25)',
                        color: '#A78BFA', fontSize: '0.85rem', fontWeight: 500,
                      }}>
                        {skill}
                      </span>
                    )) || (
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>No skills listed yet</span>
                    )}
                  </div>
                </div>

                {/* Portfolio items */}
                <div style={{
                  background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.07)',
                  borderRadius: '20px', padding: '2rem',
                }}>
                  <h2 style={{ fontSize: '1.1rem', color: 'white', fontWeight: 700, marginBottom: '1.25rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Portfolio Projects
                  </h2>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1.25rem' }}>
                    {profileUser.freelancerProfile?.portfolio?.map((project, idx) => (
                      <div key={project._id || idx} style={{
                        background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)',
                        borderRadius: '16px', padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.75rem',
                        transition: 'all 0.2s',
                      }}
                        onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(124,58,237,0.3)'; e.currentTarget.style.background = 'rgba(255,255,255,0.03)'; }}
                        onMouseLeave={e => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.06)'; e.currentTarget.style.background = 'rgba(255,255,255,0.02)'; }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ color: 'white', fontWeight: 700, fontSize: '0.98rem' }}>{project.title}</span>
                          {project.link && (
                            <a href={project.link} target="_blank" rel="noopener noreferrer" style={{ color: '#06B6D4' }}>
                              <Link2 size={16} />
                            </a>
                          )}
                        </div>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', lineHeight: 1.5, margin: 0, flex: 1 }}>
                          {project.description}
                        </p>
                      </div>
                    ))}
                    {(!profileUser.freelancerProfile?.portfolio || profileUser.freelancerProfile.portfolio.length === 0) && (
                      <div style={{
                        gridColumn: '1 / -1', textAlign: 'center', padding: '2rem', color: 'var(--text-muted)', fontSize: '0.9rem',
                        border: '1px dashed rgba(255,255,255,0.1)', borderRadius: '12px',
                      }}>
                        No portfolio projects added yet.
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}

            {/* Reviews Section */}
            <div style={{
              background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.07)',
              borderRadius: '20px', padding: '2rem',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
                <h2 style={{ fontSize: '1.1rem', color: 'white', fontWeight: 700, margin: 0, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Reviews
                </h2>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', background: 'rgba(255,255,255,0.06)', padding: '0.2rem 0.7rem', borderRadius: '999px' }}>
                  {reviews.length} {reviews.length === 1 ? 'review' : 'reviews'}
                </span>
              </div>

              {/* Filter and Sort controls */}
              {reviews.length > 0 && (
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '1rem',
                  marginBottom: '1.5rem',
                  paddingBottom: '1rem',
                  borderBottom: '1px solid rgba(255,255,255,0.06)'
                }}>
                  {/* Rating Filters */}
                  <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                    {['All', '5', '4', '3', '2', '1'].map(val => (
                      <button
                        key={val}
                        onClick={() => setFilterRating(val)}
                        style={{
                          padding: '0.35rem 0.8rem',
                          borderRadius: '8px',
                          border: '1px solid',
                          borderColor: filterRating === val ? '#8B5CF6' : 'rgba(255,255,255,0.08)',
                          background: filterRating === val ? 'rgba(139,92,246,0.15)' : 'rgba(255,255,255,0.03)',
                          color: filterRating === val ? '#C084FC' : 'rgba(255,255,255,0.6)',
                          fontSize: '0.8rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                          transition: 'all 0.2s',
                        }}
                        onMouseEnter={e => {
                          if (filterRating !== val) e.currentTarget.style.borderColor = 'rgba(139,92,246,0.3)';
                        }}
                        onMouseLeave={e => {
                          if (filterRating !== val) e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)';
                        }}
                      >
                        {val === 'All' ? 'All Reviews' : `${val} ★`}
                      </button>
                    ))}
                  </div>

                  {/* Sort Selection */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Sort:</span>
                    <select
                      value={sortBy}
                      onChange={e => setSortBy(e.target.value)}
                      style={{
                        padding: '0.4rem 0.8rem',
                        borderRadius: '8px',
                        border: '1px solid rgba(255,255,255,0.1)',
                        background: 'rgba(255,255,255,0.05)',
                        color: 'white',
                        fontSize: '0.8rem',
                        outline: 'none',
                        cursor: 'pointer'
                      }}
                    >
                      <option value="recent">Newest First</option>
                      <option value="highest">Highest Rated</option>
                      <option value="lowest">Lowest Rated</option>
                    </select>
                  </div>
                </div>
              )}

              {reviews.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)', fontSize: '0.9rem',
                  border: '1px dashed rgba(255,255,255,0.08)', borderRadius: '12px' }}>
                  No reviews yet. Reviews appear after completing projects.
                </div>
              ) : processedReviews.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)', fontSize: '0.9rem',
                  border: '1px dashed rgba(255,255,255,0.08)', borderRadius: '12px' }}>
                  No reviews found matching this rating filter.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {processedReviews.map(r => <ReviewCard key={r._id} review={r} />)}
                </div>
              )}
            </div>
          </div>

          {/* Sidebar Info Panels */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            {/* Quick stats / summary sidebar card */}
            <div style={{
              background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.07)',
              borderRadius: '20px', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem',
            }}>
              <h3 style={{ fontSize: '0.9rem', color: 'white', fontWeight: 700, margin: 0, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Summary Details
              </h3>

              {isFreelancer ? (
                <>
                  <SidebarItem icon={<DollarSign size={16} />} label="Hourly Rate" val={`₹${profileUser.freelancerProfile?.hourlyRate || 0} / hr`} />
                  <SidebarItem icon={<Award size={16} />} label="Experience" val={profileUser.freelancerProfile?.experience ? (profileUser.freelancerProfile.experience.charAt(0).toUpperCase() + profileUser.freelancerProfile.experience.slice(1)) : 'Beginner'} />
                  <SidebarItem icon={<Clock size={16} />} label="Response Time" val={profileUser.freelancerProfile?.responseTime || 'Within a day'} />
                  <SidebarItem icon={<Calendar size={16} />} label="Availability" val={
                    profileUser.freelancerProfile?.availability === 'available' ? 'Available ✅' :
                    profileUser.freelancerProfile?.availability === 'busy' ? 'Busy ⚠️' : 'Not Available ❌'
                  } />
                </>
              ) : (
                <>
                  <SidebarItem icon={<Globe size={16} />} label="Industry" val={profileUser.clientProfile?.industry || 'Other'} />
                  <SidebarItem icon={<Briefcase size={16} />} label="Gigs Posted" val={`${profileUser.clientProfile?.totalGigsPosted || 0} jobs`} />
                  <SidebarItem icon={<DollarSign size={16} />} label="Total Spent" val={`₹${profileUser.clientProfile?.totalSpent || 0}`} />
                </>
              )}
            </div>

            {/* Languages card (Freelancer only) */}
            {isFreelancer && profileUser.freelancerProfile?.languages && profileUser.freelancerProfile.languages.length > 0 && (
              <div style={{
                background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.07)',
                borderRadius: '20px', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem',
              }}>
                <h3 style={{ fontSize: '0.9rem', color: 'white', fontWeight: 700, margin: 0, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Languages
                </h3>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                  {profileUser.freelancerProfile.languages.map(lang => (
                    <span key={lang} style={{
                      padding: '0.25rem 0.75rem', borderRadius: '8px',
                      background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)',
                      fontSize: '0.8rem', color: 'var(--text-secondary)',
                    }}>
                      {lang}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// Sidebar Row Helper
const SidebarItem = ({ icon, label, val }) => (
  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.88rem' }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)' }}>
      {icon}
      <span>{label}</span>
    </div>
    <span style={{ color: 'white', fontWeight: 600 }}>{val}</span>
  </div>
);

export default UserProfile;
