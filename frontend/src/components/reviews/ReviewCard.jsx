import { useState } from 'react';
import { Star, Flag, CheckCircle } from 'lucide-react';
import api from '../../services/api';
import toast from 'react-hot-toast';

const StarDisplay = ({ value, size = 14 }) => (
  <div style={{ display: 'flex', gap: '1px' }}>
    {[1, 2, 3, 4, 5].map(s => (
      <Star
        key={s} size={size}
        fill={value >= s ? '#FBBF24' : 'transparent'}
        color={value >= s ? '#FBBF24' : 'rgba(255,255,255,0.15)'}
      />
    ))}
  </div>
);

export default function ReviewCard({ review }) {
  const [flagged, setFlagged] = useState(review.isFlagged);
  const [flagging, setFlagging] = useState(false);

  const formatDate = (iso) => new Date(iso).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric'
  });

  const handleFlag = async () => {
    if (flagged) return;
    setFlagging(true);
    try {
      await api.put(`/reviews/${review._id}/flag`, { reason: 'Inappropriate content' });
      setFlagged(true);
      toast.success('Review flagged for moderation');
    } catch {
      toast.error('Failed to flag review');
    } finally {
      setFlagging(false);
    }
  };

  const reviewer = review.reviewerId;

  return (
    <div style={{
      background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)',
      borderRadius: '16px', padding: '1.25rem',
      transition: 'border-color 0.2s',
    }}
    onMouseEnter={e => e.currentTarget.style.borderColor = 'rgba(255,255,255,0.14)'}
    onMouseLeave={e => e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)'}
    >
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
        {/* Avatar */}
        {reviewer?.avatar ? (
          <img src={reviewer.avatar} alt={reviewer.name} style={{
            width: 42, height: 42, borderRadius: '50%', objectFit: 'cover',
          }} />
        ) : (
          <div style={{
            width: 42, height: 42, borderRadius: '50%', flexShrink: 0,
            background: 'linear-gradient(135deg, #7C3AED, #06B6D4)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontWeight: 700, color: 'white', fontSize: '1rem',
          }}>
            {reviewer?.name?.[0]?.toUpperCase() || '?'}
          </div>
        )}

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontWeight: 700, color: 'white', fontSize: '0.95rem' }}>
              {reviewer?.name || 'Anonymous'}
            </span>
            <span style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.4)' }}>
              {formatDate(review.createdAt)}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.2rem' }}>
            <StarDisplay value={review.rating} />
            <span style={{ fontSize: '0.8rem', color: '#FBBF24', fontWeight: 700 }}>
              {review.rating.toFixed(1)}
            </span>
            {review.gigId?.title && (
              <span style={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.35)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                · {review.gigId.title}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Comment */}
      <p style={{
        color: 'rgba(255,255,255,0.75)', fontSize: '0.88rem', lineHeight: 1.6,
        margin: '0 0 0.875rem 0',
      }}>
        "{review.comment}"
      </p>

      {/* Breakdown */}
      {review.breakdown && (
        <div style={{
          display: 'flex', gap: '1rem', flexWrap: 'wrap',
          borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '0.75rem', marginBottom: '0.75rem'
        }}>
          {[
            { key: 'communication', label: 'Communication' },
            { key: 'quality',       label: 'Quality' },
            { key: 'timeliness',    label: 'Timeliness' },
          ].map(({ key, label }) => (
            <div key={key} style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <span style={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.4)' }}>{label}:</span>
              <StarDisplay value={review.breakdown[key]} size={11} />
            </div>
          ))}
        </div>
      )}

      {/* Footer */}
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        {flagged ? (
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.72rem', color: 'rgba(255,255,255,0.3)' }}>
            <CheckCircle size={12} /> Flagged
          </span>
        ) : (
          <button
            onClick={handleFlag}
            disabled={flagging}
            style={{
              display: 'flex', alignItems: 'center', gap: '0.3rem',
              background: 'none', border: 'none', cursor: 'pointer',
              fontSize: '0.72rem', color: 'rgba(255,255,255,0.3)', transition: 'color 0.2s',
            }}
            onMouseEnter={e => e.currentTarget.style.color = '#F87171'}
            onMouseLeave={e => e.currentTarget.style.color = 'rgba(255,255,255,0.3)'}
          >
            <Flag size={11} /> Report
          </button>
        )}
      </div>
    </div>
  );
}
