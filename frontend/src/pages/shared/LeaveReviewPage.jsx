import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Star, ArrowLeft, CheckCircle } from 'lucide-react';
import api from '../../services/api';
import toast from 'react-hot-toast';
import ReviewForm from '../../components/reviews/ReviewForm';
import Navbar from '../../components/layout/Navbar';

export default function LeaveReviewPage() {
  const { gigId } = useParams();
  const navigate = useNavigate();

  const [eligibility, setEligibility] = useState(null);
  const [reviewee, setReviewee] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    const check = async () => {
      try {
        const { data } = await api.get(`/reviews/can-review/${gigId}`);
        setEligibility(data.data);
        if (data.data.revieweeId) {
          const profileRes = await api.get(`/profiles/${data.data.revieweeId}`);
          setReviewee(profileRes.data.data.user);
        }
      } catch (err) {
        toast.error('Failed to load review details');
      } finally {
        setLoading(false);
      }
    };
    check();
  }, [gigId]);

  const handleSubmit = async ({ rating, breakdown, comment }) => {
    setSubmitting(true);
    try {
      await api.post('/reviews', { gigId, rating, breakdown, comment });
      setSubmitted(true);
      toast.success('Review submitted! 🎉');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to submit review');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-base)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ color: 'var(--text-muted)' }}>Loading...</div>
    </div>
  );

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-base)', fontFamily: 'var(--font-sans)', color: 'var(--text-primary)' }}>
      <Navbar />

      <div style={{ maxWidth: 600, margin: '0 auto', padding: '2.5rem 1.5rem' }}>
        {/* Back */}
        <button
          onClick={() => navigate(-1)}
          style={{
            display: 'flex', alignItems: 'center', gap: '0.4rem',
            background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer',
            fontSize: '0.88rem', marginBottom: '2rem', padding: 0,
          }}
        >
          <ArrowLeft size={16} /> Back
        </button>

        {submitted ? (
          /* Success State */
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            style={{ textAlign: 'center', padding: '3rem 2rem' }}
          >
            <div style={{
              width: 80, height: 80, borderRadius: '50%',
              background: 'rgba(16,185,129,0.15)', border: '2px solid rgba(16,185,129,0.3)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              margin: '0 auto 1.5rem',
            }}>
              <CheckCircle size={40} color="#34D399" />
            </div>
            <h2 style={{ fontSize: '1.75rem', fontWeight: 800, marginBottom: '0.75rem' }}>
              Review Submitted! 🎉
            </h2>
            <p style={{ color: 'var(--text-muted)', lineHeight: 1.7, marginBottom: '0.5rem' }}>
              Your review has been saved. It will become visible once both parties have submitted their reviews.
            </p>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '2rem' }}>
              This blind-reveal system ensures unbiased, honest feedback.
            </p>
            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
              <button
                onClick={() => navigate('/dashboard')}
                style={{
                  padding: '0.75rem 1.75rem', borderRadius: '10px', border: 'none',
                  background: 'var(--primary)', color: 'white', fontWeight: 600, cursor: 'pointer',
                }}
              >
                Go to Dashboard
              </button>
              {reviewee && (
                <button
                  onClick={() => navigate(`/profile/${reviewee._id}`)}
                  style={{
                    padding: '0.75rem 1.75rem', borderRadius: '10px',
                    border: '1px solid var(--border)', background: 'transparent',
                    color: 'var(--text-secondary)', cursor: 'pointer', fontWeight: 600,
                  }}
                >
                  View Profile
                </button>
              )}
            </div>
          </motion.div>
        ) : !eligibility?.canReview ? (
          /* Not Eligible State */
          <div style={{ textAlign: 'center', padding: '3rem 2rem' }}>
            <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>🔒</div>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '0.75rem' }}>Can't Leave a Review</h2>
            <p style={{ color: 'var(--text-muted)' }}>
              {eligibility?.alreadyReviewed
                ? 'You have already submitted a review for this gig.'
                : eligibility?.reason || 'You are not eligible to review this gig.'}
            </p>
            <button
              onClick={() => navigate(-1)}
              style={{
                marginTop: '1.5rem', padding: '0.75rem 1.75rem', borderRadius: '10px',
                border: '1px solid var(--border)', background: 'transparent',
                color: 'var(--text-secondary)', cursor: 'pointer',
              }}
            >
              Go Back
            </button>
          </div>
        ) : (
          /* Review Form */
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
            {/* Header */}
            <div style={{
              background: 'linear-gradient(135deg, rgba(124,58,237,0.12), rgba(6,182,212,0.08))',
              border: '1px solid rgba(124,58,237,0.2)', borderRadius: '20px',
              padding: '1.75rem', marginBottom: '2rem', textAlign: 'center',
            }}>
              <div style={{
                width: 64, height: 64, borderRadius: '50%', margin: '0 auto 1rem',
                background: 'linear-gradient(135deg, #7C3AED, #06B6D4)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '1.75rem', fontWeight: 800, color: 'white',
              }}>
                {reviewee?.name?.[0]?.toUpperCase() || '?'}
              </div>
              <h1 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '0.35rem' }}>
                Review {reviewee?.name || 'Your Partner'}
              </h1>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                For gig: <span style={{ color: 'var(--primary-light)' }}>{eligibility.gigTitle}</span>
              </p>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', justifyContent: 'center', marginTop: '0.5rem' }}>
                <Star size={14} color="#FBBF24" fill="#FBBF24" />
                <span style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.4)' }}>
                  Your review is private until the other party also reviews
                </span>
              </div>
            </div>

            <ReviewForm
              gigTitle={eligibility.gigTitle}
              revieweeName={reviewee?.name || 'Your Partner'}
              onSubmit={handleSubmit}
              loading={submitting}
            />
          </motion.div>
        )}
      </div>
    </div>
  );
}
