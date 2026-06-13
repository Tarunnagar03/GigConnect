import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar, Video, MapPin, Phone, X, Check, Clock } from 'lucide-react';
import api from '../../services/api';
import toast from 'react-hot-toast';

export default function MeetingScheduler({ conversationId, onClose }) {
  const [type, setType] = useState('video');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [location, setLocation] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!date || !time) return toast.error('Please select date and time');
    if (type === 'in_person' && !location.trim()) return toast.error('Please provide a location');
    if (type === 'phone_call' && !location.trim()) return toast.error('Please provide a phone number');

    setLoading(true);
    try {
      const dateTime = new Date(`${date}T${time}`).toISOString();
      await api.post(`/chat/conversations/${conversationId}/meetings`, {
        type,
        date: dateTime,
        location: (type === 'in_person' || type === 'phone_call') ? location : undefined,
      });
      toast.success('Meeting proposed!');
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to schedule meeting');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      position: 'absolute', bottom: '100%', left: 0, right: 0,
      background: 'var(--bg-surface)', borderTop: '1px solid var(--border)',
      borderBottom: '1px solid var(--border)', padding: '1rem',
      zIndex: 10, boxShadow: '0 -10px 40px rgba(0,0,0,0.5)',
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h4 style={{ margin: 0, fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Calendar size={16} color="var(--primary)" /> Propose a Meeting
        </h4>
        <button onClick={onClose} style={{ color: 'var(--text-muted)' }}><X size={16} /></button>
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            type="button"
            onClick={() => setType('video')}
            style={{
              flex: 1, padding: '0.5rem', borderRadius: '8px', border: '1px solid',
              borderColor: type === 'video' ? 'var(--primary)' : 'var(--border)',
              background: type === 'video' ? 'rgba(124,58,237,0.1)' : 'transparent',
              color: type === 'video' ? 'var(--primary-light)' : 'var(--text-muted)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', fontSize: '0.85rem'
            }}
          >
            <Video size={14} /> Video Call
          </button>
          <button
            type="button"
            onClick={() => setType('in_person')}
            style={{
              flex: 1, padding: '0.5rem', borderRadius: '8px', border: '1px solid',
              borderColor: type === 'in_person' ? 'var(--primary)' : 'var(--border)',
              background: type === 'in_person' ? 'rgba(124,58,237,0.1)' : 'transparent',
              color: type === 'in_person' ? 'var(--primary-light)' : 'var(--text-muted)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', fontSize: '0.85rem'
            }}
          >
            <MapPin size={14} /> In-Person
          </button>
          <button
            type="button"
            onClick={() => setType('phone_call')}
            style={{
              flex: 1, padding: '0.5rem', borderRadius: '8px', border: '1px solid',
              borderColor: type === 'phone_call' ? 'var(--primary)' : 'var(--border)',
              background: type === 'phone_call' ? 'rgba(124,58,237,0.1)' : 'transparent',
              color: type === 'phone_call' ? 'var(--primary-light)' : 'var(--text-muted)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', fontSize: '0.85rem'
            }}
          >
            <Phone size={14} /> Phone
          </button>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <div style={{ flex: 1 }}>
            <label style={{ display: 'block', fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: '0.2rem' }}>Date</label>
            <input
              type="date"
              value={date}
              min={new Date().toISOString().split('T')[0]}
              onChange={e => setDate(e.target.value)}
              style={{
                width: '100%', padding: '0.5rem', borderRadius: '8px',
                background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border)',
                color: 'white', outline: 'none'
              }}
            />
          </div>
          <div style={{ flex: 1 }}>
            <label style={{ display: 'block', fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: '0.2rem' }}>Time</label>
            <input
              type="time"
              value={time}
              onChange={e => setTime(e.target.value)}
              style={{
                width: '100%', padding: '0.5rem', borderRadius: '8px',
                background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border)',
                color: 'white', outline: 'none'
              }}
            />
          </div>
        </div>

        {(type === 'in_person' || type === 'phone_call') && (
          <div>
            <label style={{ display: 'block', fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: '0.2rem' }}>
              {type === 'phone_call' ? 'Phone Number' : 'Location / Address'}
            </label>
            <input
              type="text"
              placeholder={type === 'phone_call' ? '+1 (555) 000-0000' : 'E.g., Starbucks, Main St...'}
              value={location}
              onChange={e => setLocation(e.target.value)}
              style={{
                width: '100%', padding: '0.5rem', borderRadius: '8px', boxSizing: 'border-box',
                background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border)',
                color: 'white', outline: 'none'
              }}
            />
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          style={{
            padding: '0.6rem', borderRadius: '8px', background: 'var(--primary)',
            color: 'white', fontWeight: 600, border: 'none', cursor: loading ? 'not-allowed' : 'pointer',
            opacity: loading ? 0.7 : 1, marginTop: '0.5rem'
          }}
        >
          {loading ? 'Sending...' : 'Send Proposal'}
        </button>
      </form>
    </div>
  );
}
