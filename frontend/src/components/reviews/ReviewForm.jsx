import { useState } from 'react';
import { Star } from 'lucide-react';

const StarPicker = ({ value, onChange, size = 28 }) => {
  const [hovered, setHovered] = useState(0);

  return (
    <div style={{ display: 'flex', gap: '0.25rem' }}>
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          onMouseEnter={() => setHovered(star)}
          onMouseLeave={() => setHovered(0)}
          onClick={() => onChange(star)}
          style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '2px', lineHeight: 1 }}
        >
          <Star
            size={size}
            fill={(hovered || value) >= star ? '#FBBF24' : 'transparent'}
            color={(hovered || value) >= star ? '#FBBF24' : 'rgba(255,255,255,0.2)'}
            style={{ transition: 'all 0.15s' }}
          />
        </button>
      ))}
    </div>
  );
};

const LABELS = { 1: 'Poor', 2: 'Fair', 3: 'Good', 4: 'Very Good', 5: 'Excellent' };

export default function ReviewForm({ gigTitle, revieweeName, onSubmit, loading }) {
  const [rating, setRating] = useState(0);
  const [breakdown, setBreakdown] = useState({ communication: 5, quality: 5, timeliness: 5 });
  const [comment, setComment] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (rating === 0) return;
    onSubmit({ rating, breakdown, comment });
  };

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
      {/* Overall Rating */}
      <div style={{
        background: 'rgba(251,191,36,0.06)', border: '1px solid rgba(251,191,36,0.2)',
        borderRadius: '16px', padding: '1.5rem', textAlign: 'center',
      }}>
        <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.85rem', marginBottom: '0.75rem' }}>
          Overall Rating for <strong style={{ color: 'white' }}>{revieweeName}</strong>
        </p>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '0.5rem' }}>
          <StarPicker value={rating} onChange={setRating} size={36} />
        </div>
        {rating > 0 && (
          <p style={{ color: '#FBBF24', fontWeight: 700, fontSize: '1rem' }}>{LABELS[rating]}</p>
        )}
      </div>

      {/* Breakdown ratings */}
      <div style={{
        background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)',
        borderRadius: '16px', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem',
      }}>
        <h4 style={{ margin: 0, color: 'rgba(255,255,255,0.7)', fontSize: '0.85rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          Detailed Ratings
        </h4>
        {[
          { key: 'communication', label: '💬 Communication' },
          { key: 'quality',       label: '⭐ Work Quality' },
          { key: 'timeliness',    label: '⏰ Timeliness' },
        ].map(({ key, label }) => (
          <div key={key} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
            <span style={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.9rem', minWidth: 140 }}>{label}</span>
            <StarPicker value={breakdown[key]} onChange={(v) => setBreakdown(b => ({ ...b, [key]: v }))} size={20} />
          </div>
        ))}
      </div>

      {/* Written review */}
      <div>
        <label style={{ display: 'block', color: 'rgba(255,255,255,0.5)', fontSize: '0.78rem', fontWeight: 600, marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          Written Review *
        </label>
        <textarea
          value={comment}
          onChange={e => setComment(e.target.value)}
          placeholder={`Share your experience working with ${revieweeName} on "${gigTitle}"...`}
          rows={4}
          required
          minLength={10}
          style={{
            width: '100%', padding: '0.875rem 1rem', borderRadius: '12px',
            border: '1.5px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.05)',
            color: 'white', fontFamily: 'inherit', fontSize: '0.9rem',
            outline: 'none', resize: 'vertical', lineHeight: 1.6, boxSizing: 'border-box',
          }}
        />
        <p style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.3)', textAlign: 'right', marginTop: '0.25rem' }}>
          {comment.length}/1000
        </p>
      </div>

      <button
        type="submit"
        disabled={loading || rating === 0 || comment.length < 10}
        style={{
          padding: '0.95rem', borderRadius: '12px', border: 'none',
          background: loading || rating === 0 || comment.length < 10
            ? 'rgba(124,58,237,0.3)' : 'linear-gradient(135deg, #7C3AED, #06B6D4)',
          color: 'white', fontWeight: 700, fontSize: '1rem', cursor: loading || rating === 0 ? 'not-allowed' : 'pointer',
          boxShadow: '0 4px 20px rgba(124,58,237,0.3)', transition: 'all 0.2s',
        }}
      >
        {loading ? 'Submitting...' : '✨ Submit Review'}
      </button>
    </form>
  );
}
