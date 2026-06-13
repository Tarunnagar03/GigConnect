import { useState, useEffect, useRef } from 'react';
import { Send, Calendar as CalendarIcon, Video, MapPin, Phone, Check, CheckCheck, X } from 'lucide-react';
import api from '../../services/api';
import { getSocket } from '../../services/socket';
import { useAuth } from '../../context/AuthContext';
import MeetingScheduler from './MeetingScheduler';

const formatTime = (iso) => new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
const formatDate = (iso) => new Date(iso).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });

export default function ChatWindow({ conversation, onBack }) {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [partnerTyping, setPartnerTyping] = useState(false);
  const [showScheduler, setShowScheduler] = useState(false);
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  const socket = getSocket();
  const partner = conversation.participants.find(p => p._id !== user._id);

  useEffect(() => {
    if (!conversation?._id) return;

    const fetchMessages = async () => {
      try {
        const { data } = await api.get(`/chat/conversations/${conversation._id}/messages`);
        setMessages(data.data.messages);
        scrollToBottom();
        // Mark as read
        await api.put(`/chat/conversations/${conversation._id}/read`);
      } catch (err) {
        console.error('Failed to load messages', err);
      }
    };

    fetchMessages();

    if (socket) {
      socket.emit('join_chat', conversation._id);

      socket.on('new_message', (msg) => {
        if (msg.conversationId === conversation._id) {
          setMessages(prev => [...prev, msg]);
          if (msg.senderId !== user._id) {
            api.put(`/chat/conversations/${conversation._id}/read`);
          }
          scrollToBottom();
        }
      });

      socket.on('typing', ({ userId, isTyping: typingStatus }) => {
        if (userId !== user._id) {
          setPartnerTyping(typingStatus);
          scrollToBottom();
        }
      });
      
      socket.on('meeting_updated', (updatedMeeting) => {
        setMessages(prev => prev.map(m => 
          m.meetingId?._id === updatedMeeting._id ? { ...m, meetingId: updatedMeeting } : m
        ));
      });

      socket.on('messages_read', ({ readBy }) => {
        if (readBy?.toString() !== user._id?.toString()) {
          setMessages(prev => prev.map(m => {
            const mSenderId = (m.senderId?._id || m.senderId)?.toString();
            return mSenderId === user._id?.toString() && !m.isRead ? { ...m, isRead: true } : m;
          }));
        }
      });
    }

    return () => {
      if (socket) {
        socket.emit('leave_chat', conversation._id);
        socket.off('new_message');
        socket.off('typing');
        socket.off('meeting_updated');
        socket.off('messages_read');
      }
    };
  }, [conversation._id, socket, user._id]);

  const scrollToBottom = () => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  const handleTyping = (e) => {
    setInput(e.target.value);
    
    if (!isTyping) {
      setIsTyping(true);
      socket?.emit('typing', { conversationId: conversation._id, isTyping: true });
    }

    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
      socket?.emit('typing', { conversationId: conversation._id, isTyping: false });
    }, 2000);
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!input.trim()) return;

    const content = input;
    setInput('');
    clearTimeout(typingTimeoutRef.current);
    setIsTyping(false);
    socket?.emit('typing', { conversationId: conversation._id, isTyping: false });

    try {
      // Optimistic update omitted for simplicity, relying on socket broadcast
      await api.post(`/chat/conversations/${conversation._id}/messages`, { content });
    } catch (err) {
      console.error('Failed to send', err);
    }
  };

  const handleMeetingUpdate = async (meetingId, updates) => {
    try {
      await api.put(`/chat/meetings/${meetingId}`, updates);
    } catch (err) {
      console.error('Failed to update meeting', err);
    }
  };

  const renderMessage = (msg, i) => {
    const isMe = (msg.senderId?._id || msg.senderId)?.toString() === user._id?.toString();
    const isSystem = msg.type === 'system';

    if (isSystem) {
      return (
        <div key={msg._id} style={{ textAlign: 'center', margin: '1rem 0', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
          {msg.content} • {formatTime(msg.createdAt)}
        </div>
      );
    }

    if (msg.type === 'meeting' && msg.meetingId) {
      const meeting = msg.meetingId;
      const isRequester = meeting.requesterId?.toString() === user._id?.toString();
      const isPending = meeting.status === 'pending';
      const isAccepted = meeting.status === 'accepted';

      return (
        <div key={msg._id} style={{ display: 'flex', justifyContent: isMe ? 'flex-end' : 'flex-start', marginBottom: '1rem' }}>
          <div style={{
            background: 'var(--bg-elevated)', border: '1px solid var(--border)',
            borderRadius: '12px', padding: '1rem', maxWidth: '85%', minWidth: 260
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem', color: 'var(--primary-light)', fontWeight: 600 }}>
              <CalendarIcon size={16} /> Meeting Proposal
            </div>
            
            <div style={{ fontSize: '0.85rem', marginBottom: '0.2rem', display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
              {meeting.type === 'video' && <Video size={14} color="var(--text-muted)"/>}
              {meeting.type === 'in_person' && <MapPin size={14} color="var(--text-muted)"/>}
              {meeting.type === 'phone_call' && <Phone size={14} color="var(--text-muted)"/>}
              <span style={{ textTransform: 'capitalize', color: 'var(--text-secondary)' }}>{meeting.type.replace('_', ' ')}</span>
            </div>
            <div style={{ fontSize: '0.9rem', fontWeight: 600, marginBottom: '0.2rem' }}>
              {formatDate(meeting.date)} at {formatTime(meeting.date)}
            </div>
            {meeting.location && (
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>📍 {meeting.location}</div>
            )}
            
            <div style={{ marginTop: '0.75rem', borderTop: '1px solid var(--border)', paddingTop: '0.75rem' }}>
              {isPending && !isRequester && (
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button onClick={() => handleMeetingUpdate(meeting._id, { status: 'accepted' })} style={{ flex: 1, padding: '0.4rem', background: 'rgba(16,185,129,0.1)', color: '#34D399', border: '1px solid rgba(16,185,129,0.3)', borderRadius: '6px', fontSize: '0.8rem', cursor: 'pointer' }}>Accept</button>
                  <button onClick={() => handleMeetingUpdate(meeting._id, { status: 'rejected' })} style={{ flex: 1, padding: '0.4rem', background: 'rgba(239,68,68,0.1)', color: '#F87171', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '6px', fontSize: '0.8rem', cursor: 'pointer' }}>Decline</button>
                  <button onClick={() => { handleMeetingUpdate(meeting._id, { status: 'rescheduled' }); setShowScheduler(true); }} style={{ flex: 1, padding: '0.4rem', background: 'rgba(245,158,11,0.1)', color: '#F59E0B', border: '1px solid rgba(245,158,11,0.3)', borderRadius: '6px', fontSize: '0.8rem', cursor: 'pointer' }}>Suggest Time</button>
                </div>
              )}
              {isPending && isRequester && (
                <div style={{ fontSize: '0.8rem', color: '#F59E0B', textAlign: 'center', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <span>⏳ Waiting for response...</span>
                  <button onClick={() => { handleMeetingUpdate(meeting._id, { status: 'rescheduled' }); setShowScheduler(true); }} style={{ padding: '0.4rem', background: 'transparent', color: 'var(--text-muted)', border: '1px solid var(--border)', borderRadius: '6px', fontSize: '0.75rem', cursor: 'pointer' }}>Reschedule</button>
                </div>
              )}
              {isAccepted && meeting.link && meeting.type === 'video' && (
                <a href={meeting.link} target="_blank" rel="noopener noreferrer" style={{ display: 'block', textAlign: 'center', padding: '0.5rem', background: 'var(--primary)', color: 'white', borderRadius: '6px', fontSize: '0.8rem', textDecoration: 'none', fontWeight: 600, marginBottom: '0.5rem' }}>
                  Join Video Call
                </a>
              )}
              {isAccepted && (
                <div style={{ marginTop: '0.5rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <input 
                    type="text" 
                    placeholder="Meeting notes..." 
                    defaultValue={meeting.notes}
                    onBlur={(e) => { if(e.target.value !== meeting.notes) handleMeetingUpdate(meeting._id, { notes: e.target.value }) }}
                    style={{ background: 'rgba(0,0,0,0.2)', border: '1px solid var(--border)', padding: '0.4rem', borderRadius: '4px', fontSize: '0.8rem', color: 'white', width: '100%', boxSizing: 'border-box' }}
                  />
                  {!meeting.isMissed && (
                     <button onClick={() => handleMeetingUpdate(meeting._id, { isMissed: true })} style={{ alignSelf: 'flex-start', background: 'transparent', border: 'none', color: 'var(--text-muted)', fontSize: '0.7rem', cursor: 'pointer', textDecoration: 'underline' }}>Mark as Missed</button>
                  )}
                  {meeting.isMissed && <span style={{ fontSize: '0.75rem', color: '#F87171' }}>⚠️ Marked as Missed</span>}
                </div>
              )}
              {meeting.status !== 'pending' && (!isAccepted || (!meeting.link && meeting.type === 'video')) && (
                <div style={{ fontSize: '0.8rem', color: meeting.status === 'accepted' ? '#34D399' : '#F87171', textAlign: 'center', textTransform: 'capitalize', fontWeight: 600 }}>
                  {meeting.status}
                </div>
              )}
            </div>
          </div>
        </div>
      );
    }

    // Regular Text Message
    return (
      <div key={msg._id} style={{
        display: 'flex', justifyContent: isMe ? 'flex-end' : 'flex-start',
        marginBottom: '0.75rem', padding: '0 0.5rem'
      }}>
        {!isMe && (
          <div style={{
            width: 28, height: 28, borderRadius: '50%', background: 'var(--primary-dark)',
            color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '0.7rem', fontWeight: 700, marginRight: '0.5rem', alignSelf: 'flex-end'
          }}>
            {partner?.name?.[0]?.toUpperCase()}
          </div>
        )}
        <div style={{
          background: isMe ? 'var(--primary)' : 'rgba(255,255,255,0.05)',
          color: 'white', padding: '0.65rem 1rem',
          borderRadius: isMe ? '16px 16px 2px 16px' : '16px 16px 16px 2px',
          maxWidth: '75%', fontSize: '0.9rem', lineHeight: 1.4,
        }}>
          {msg.content}
          <div style={{
            fontSize: '0.65rem', color: isMe ? 'rgba(255,255,255,0.6)' : 'var(--text-muted)',
            textAlign: 'right', marginTop: '0.2rem', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '4px'
          }}>
            {formatTime(msg.createdAt)}
            {isMe && (
              msg.isRead ? <CheckCheck size={14} color="#60A5FA" /> : <Check size={14} />
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', position: 'relative' }}>
      
      {/* Header */}
      <div style={{
        padding: '1rem', borderBottom: '1px solid var(--border)', background: 'var(--bg-surface)',
        display: 'flex', alignItems: 'center', gap: '1rem'
      }}>
        <button onClick={onBack} className="mobile-only" style={{ color: 'var(--text-secondary)' }}>←</button>
        <div style={{
          width: 40, height: 40, borderRadius: '50%', background: 'linear-gradient(135deg, #7C3AED, #06B6D4)',
          color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700
        }}>
          {partner?.name?.[0]?.toUpperCase()}
        </div>
        <div>
          <h3 style={{ margin: 0, fontSize: '1.05rem' }}>{partner?.name || 'User'}</h3>
          <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            Regarding: <span style={{ color: 'var(--primary-light)' }}>{conversation?.gigId?.title}</span>
          </p>
        </div>
      </div>

      {/* Messages Area */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '1rem', background: 'var(--bg-base)' }}>
        {messages.length === 0 ? (
          <div style={{ textAlign: 'center', color: 'var(--text-muted)', marginTop: '40%' }}>
            Say hello to {partner?.name.split(' ')[0]}!
          </div>
        ) : (
          messages.map(renderMessage)
        )}
        
        {partnerTyping && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', margin: '0.5rem 1rem', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
            <div className="typing-dots"><span>.</span><span>.</span><span>.</span></div>
            {partner?.name.split(' ')[0]} is typing
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div style={{ position: 'relative', padding: '1rem', background: 'var(--bg-surface)', borderTop: '1px solid var(--border)' }}>
        {showScheduler && <MeetingScheduler conversationId={conversation._id} onClose={() => setShowScheduler(false)} />}
        
        <form onSubmit={sendMessage} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <button
            type="button"
            onClick={() => setShowScheduler(!showScheduler)}
            style={{
              width: 40, height: 40, borderRadius: '50%', background: 'rgba(255,255,255,0.05)',
              color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center',
              border: 'none', cursor: 'pointer', transition: 'background 0.2s'
            }}
            title="Schedule Meeting"
          >
            <CalendarIcon size={18} />
          </button>
          
          <input
            type="text"
            value={input}
            onChange={handleTyping}
            placeholder="Type a message..."
            style={{
              flex: 1, padding: '0.8rem 1rem', borderRadius: '24px', background: 'rgba(255,255,255,0.03)',
              border: '1px solid var(--border)', color: 'white', outline: 'none', fontSize: '0.9rem'
            }}
          />
          
          <button
            type="submit"
            disabled={!input.trim()}
            style={{
              width: 40, height: 40, borderRadius: '50%', background: 'var(--primary)',
              color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center',
              border: 'none', cursor: input.trim() ? 'pointer' : 'not-allowed', opacity: input.trim() ? 1 : 0.5
            }}
          >
            <Send size={18} style={{ transform: 'translateX(1px)' }}/>
          </button>
        </form>
      </div>
      
      <style>{`
        .mobile-only { display: none; }
        @media (max-width: 768px) {
          .mobile-only { display: block; background: none; border: none; font-size: 1.2rem; margin-right: 0.5rem; }
        }
        .typing-dots span { animation: blink 1.4s infinite both; }
        .typing-dots span:nth-child(2) { animation-delay: 0.2s; }
        .typing-dots span:nth-child(3) { animation-delay: 0.4s; }
        @keyframes blink { 0% { opacity: .2; } 20% { opacity: 1; } 100% { opacity: .2; } }
      `}</style>
    </div>
  );
}
