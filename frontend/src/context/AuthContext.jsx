import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api.js';
import { connectSocket, disconnectSocket } from '../services/socket.js';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user,    setUser]    = useState(null);
  const [loading, setLoading] = useState(true); // true = checking session on mount
  const [unreadCount, setUnreadCount] = useState(0);

  // ─── On mount: restore session ──────────────────────────────────
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const { data } = await api.get('/auth/me');
        setUser(data.data.user);
        connectSocket(localStorage.getItem('gigconnect_token'));
      } catch {
        setUser(null);
      } finally {
        setLoading(false);
      }
    };
    checkAuth();
  }, []);

  // Fetch initial unread count when user changes
  useEffect(() => {
    if (user) {
      api.get('/chat/conversations')
        .then(({ data }) => {
          let count = 0;
          data.data.conversations.forEach(c => {
            count += c.unreadCounts?.[user._id] || 0;
          });
          setUnreadCount(count);
        })
        .catch(console.error);

      // Socket is already connected by checkAuth/login/register – just get the instance
      const socket = connectSocket(localStorage.getItem('gigconnect_token'));

      const onNewNotification = () => setUnreadCount(prev => prev + 1);
      const onMessagesRead = ({ readBy }) => {
        if (readBy?.toString() === user._id?.toString()) {
          api.get('/chat/conversations').then(({ data }) => {
            let count = 0;
            data.data.conversations.forEach(c => { count += c.unreadCounts?.[user._id] || 0; });
            setUnreadCount(count);
          });
        }
      };

      socket.on('new_message_notification', onNewNotification);
      socket.on('messages_read', onMessagesRead);

      return () => {
        socket.off('new_message_notification', onNewNotification);
        socket.off('messages_read', onMessagesRead);
      };
    }
  }, [user]);

  // ─── Register ───────────────────────────────────────────────────
  const register = useCallback(async (formData) => {
    const { data } = await api.post('/auth/register', formData);
    localStorage.setItem('gigconnect_token', data.data.accessToken);
    setUser(data.data.user);
    connectSocket(data.data.accessToken);
    return data.data.user;
  }, []);

  // ─── Login ──────────────────────────────────────────────────────
  const login = useCallback(async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('gigconnect_token', data.data.accessToken);
    setUser(data.data.user);
    connectSocket(data.data.accessToken);
    return data.data.user;
  }, []);

  // ─── Logout ─────────────────────────────────────────────────────
  const logout = useCallback(async () => {
    try { await api.post('/auth/logout'); } catch {}
    localStorage.removeItem('gigconnect_token');
    setUser(null);
    disconnectSocket();
  }, []);

  // ─── Update user in state ────────────────────────────────────────
  const updateUser = useCallback((updatedUser) => {
    setUser(updatedUser);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, unreadCount, setUnreadCount, login, register, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
};

// Custom hook
export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};

export default AuthContext;
