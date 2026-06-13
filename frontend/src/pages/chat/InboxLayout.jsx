import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getSocket } from '../../services/socket';
import api from '../../services/api';
import ChatWindow from '../../components/chat/ChatWindow';
import Navbar from '../../components/layout/Navbar';

export default function InboxLayout() {
  const { user } = useAuth();
  const { conversationId } = useParams();
  const navigate = useNavigate();
  
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeChat, setActiveChat] = useState(null);

  const socket = getSocket();

  useEffect(() => {
    const fetchInbox = async () => {
      try {
        const { data } = await api.get('/chat/conversations');
        setConversations(data.data.conversations);
      } catch (err) {
        console.error('Failed to load inbox', err);
      } finally {
        setLoading(false);
      }
    };
    fetchInbox();
  }, []);

  useEffect(() => {
    if (conversationId && conversations.length > 0) {
      const chat = conversations.find(c => c._id === conversationId);
      if (chat) {
        setActiveChat(chat);
        // Clear unread badge locally when opening
        setConversations(prev => prev.map(c => 
          c._id === conversationId ? { ...c, unreadCounts: { ...c.unreadCounts, [user._id]: 0 } } : c
        ));
      }
    } else {
      setActiveChat(null);
    }
  }, [conversationId, conversations, user._id]);

  useEffect(() => {
    if (socket) {
      socket.on('new_message_notification', ({ conversationId: cId, message }) => {
        setConversations(prev => {
          const index = prev.findIndex(c => c._id === cId);
          if (index > -1) {
            const updated = [...prev];
            const chat = { ...updated[index] };
            chat.lastMessage = message;
            if (activeChat?._id !== cId) {
              chat.unreadCounts[user._id] = (chat.unreadCounts[user._id] || 0) + 1;
            }
            // Move to top
            updated.splice(index, 1);
            return [chat, ...updated];
          }
          return prev; // If totally new, relies on page refresh for now (or could fetch)
        });
      });
    }
    return () => {
      if (socket) socket.off('new_message_notification');
    };
  }, [socket, activeChat, user._id]);

  if (loading) return <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>Loading Inbox...</div>;

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar />
      <div style={{ display: 'flex', flex: 1, background: 'var(--bg-base)', overflow: 'hidden' }}>
      
      {/* Sidebar - Conversation List */}
      <div style={{
        width: 320, borderRight: '1px solid var(--border)', background: 'var(--bg-surface)',
        display: activeChat ? 'none' : 'flex', flexDirection: 'column',
      }} className="inbox-sidebar">
        
        <div style={{ padding: '1.5rem 1rem 1rem', borderBottom: '1px solid var(--border)' }}>
          <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800 }}>Messages</h2>
        </div>

        <div style={{ flex: 1, overflowY: 'auto' }}>
          {conversations.length === 0 ? (
            <div style={{ padding: '2rem 1rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
              No messages yet.<br/>Conversations will appear here when you connect with someone.
            </div>
          ) : (
            conversations.map(chat => {
              const partner = chat.participants.find(p => p._id !== user._id);
              const isActive = activeChat?._id === chat._id;
              const unread = chat.unreadCounts?.[user._id] || 0;
              
              return (
                <div
                  key={chat._id}
                  onClick={() => navigate(`/messages/${chat._id}`)}
                  style={{
                    padding: '1rem', borderBottom: '1px solid rgba(255,255,255,0.03)',
                    cursor: 'pointer', background: isActive ? 'rgba(124,58,237,0.1)' : 'transparent',
                    display: 'flex', gap: '0.75rem', alignItems: 'center', transition: 'background 0.2s',
                    position: 'relative'
                  }}
                  onMouseEnter={e => { if(!isActive) e.currentTarget.style.background = 'rgba(255,255,255,0.02)' }}
                  onMouseLeave={e => { if(!isActive) e.currentTarget.style.background = 'transparent' }}
                >
                  {isActive && <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 3, background: 'var(--primary)' }} />}
                  
                  <div style={{
                    width: 44, height: 44, borderRadius: '50%', background: 'linear-gradient(135deg, #7C3AED, #06B6D4)',
                    color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, flexShrink: 0
                  }}>
                    {partner?.name?.[0]?.toUpperCase()}
                  </div>
                  
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '0.2rem' }}>
                      <span style={{ fontWeight: 700, fontSize: '0.95rem', color: 'white', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {partner?.name || 'User'}
                      </span>
                      {chat.lastMessage && (
                        <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                          {new Date(chat.lastMessage.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                        </span>
                      )}
                    </div>
                    
                    <div style={{ fontSize: '0.75rem', color: 'var(--primary-light)', marginBottom: '0.15rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {chat.gigId?.title}
                    </div>
                    
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.8rem', color: unread > 0 ? 'white' : 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: unread > 0 ? 600 : 400 }}>
                        {chat.lastMessage ? (
                          chat.lastMessage.type === 'meeting' ? '🗓️ Meeting Proposal' : chat.lastMessage.content
                        ) : 'New conversation'}
                      </span>
                      {unread > 0 && (
                        <span style={{ background: 'var(--primary)', color: 'white', fontSize: '0.65rem', fontWeight: 700, padding: '0.1rem 0.4rem', borderRadius: '999px' }}>
                          {unread}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Main Chat Area */}
      <div style={{
        flex: 1, display: activeChat ? 'block' : 'none',
      }} className="inbox-main">
        {activeChat ? (
          <ChatWindow conversation={activeChat} onBack={() => navigate('/messages')} />
        ) : (
          <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', flexDirection: 'column' }}>
            <div style={{ width: 80, height: 80, borderRadius: '50%', background: 'rgba(255,255,255,0.02)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2rem', marginBottom: '1rem' }}>💬</div>
            <p>Select a conversation to start messaging</p>
          </div>
        )}
      </div>

      <style>{`
        @media (min-width: 768px) {
          .inbox-sidebar { display: flex !important; }
          .inbox-main { display: block !important; }
        }
      `}</style>
      </div>
    </div>
  );
}
