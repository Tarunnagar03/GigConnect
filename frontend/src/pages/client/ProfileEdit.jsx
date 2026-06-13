import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Briefcase, Globe, Save, Zap, LogOut, ChevronDown, Camera } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import toast from 'react-hot-toast';

const INDUSTRIES = [
  'Technology', 'E-Commerce', 'Healthcare', 'Education', 'Finance',
  'Real Estate', 'Manufacturing', 'Media & Entertainment',
  'Government', 'Non-Profit', 'Other',
];

const ClientProfileEdit = () => {
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const handleAvatarChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image size must be less than 5MB');
      return;
    }

    const formData = new FormData();
    formData.append('avatar', file);

    setUploadingAvatar(true);
    try {
      const { data } = await api.post('/profiles/me/avatar', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      updateUser({ ...user, avatar: data.data.avatarUrl });
      toast.success('Avatar updated! 🎉');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to upload avatar');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const [form, setForm] = useState({
    name:           '',
    phone:          '',
    city:           '',
    state:          '',
    companyName:    '',
    companyWebsite: '',
    industry:       '',
    clientBio:      '',
  });

  useEffect(() => {
    if (user) {
      setForm({
        name:           user.name              || '',
        phone:          user.phone             || '',
        city:           user.location?.city    || '',
        state:          user.location?.state   || '',
        companyName:    user.clientProfile?.companyName    || '',
        companyWebsite: user.clientProfile?.companyWebsite || '',
        industry:       user.clientProfile?.industry       || '',
        clientBio:      user.clientProfile?.bio            || '',
      });
    }
  }, [user]);

  const set = (key, val) => setForm(f => ({ ...f, [key]: val }));

  const handleSave = async () => {
    if (!form.name.trim()) { toast.error('Name is required'); return; }
    setSaving(true);
    try {
      const { data } = await api.put('/profiles/me', {
        name:           form.name,
        phone:          form.phone,
        location:       { city: form.city, state: form.state },
        companyName:    form.companyName,
        companyWebsite: form.companyWebsite,
        industry:       form.industry,
        clientBio:      form.clientBio,
      });
      updateUser(data.data.user);
      toast.success('Profile saved! 🎉');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const inputStyle = {
    width: '100%', padding: '0.75rem 1rem', borderRadius: '10px',
    border: '1.5px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.05)',
    color: 'white', fontFamily: 'var(--font-sans)', fontSize: '0.9rem',
    outline: 'none', boxSizing: 'border-box', transition: 'border-color 0.2s',
  };

  // Completeness calc
  const fields = [form.name, form.phone, form.city, form.companyName, form.industry, form.clientBio];
  const filled = fields.filter(Boolean).length;
  const pct    = Math.round((filled / fields.length) * 100);

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-base)', fontFamily: 'var(--font-sans)' }}>
      {/* Nav */}
      <nav style={{
        position: 'sticky', top: 0, zIndex: 50,
        background: 'rgba(13,13,20,0.85)', backdropFilter: 'blur(20px)',
        borderBottom: '1px solid rgba(255,255,255,0.07)',
        padding: '0 2rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 60,
      }}>
        <Link to="/dashboard" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', textDecoration: 'none' }}>
          <div style={{
            width: 32, height: 32, borderRadius: '8px',
            background: 'linear-gradient(135deg, #06B6D4, #7C3AED)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Zap size={16} color="white" />
          </div>
          <span style={{ fontWeight: 800, color: 'white', fontSize: '1.1rem' }}>GigConnect</span>
        </Link>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <Link to="/dashboard" style={{
            padding: '0.5rem 1rem', borderRadius: '10px',
            border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.02)',
            color: 'rgba(255,255,255,0.7)', textDecoration: 'none', fontSize: '0.85rem', fontWeight: 600,
            display: 'flex', alignItems: 'center', gap: '0.35rem', transition: 'all 0.2s',
          }}>
            ← Dashboard
          </Link>
          <button onClick={handleSave} disabled={saving} style={{
            padding: '0.5rem 1.25rem', borderRadius: '10px', border: 'none',
            background: saving ? 'rgba(6,182,212,0.3)' : 'linear-gradient(135deg, #06B6D4, #0891B2)',
            color: 'white', fontFamily: 'var(--font-sans)', fontSize: '0.85rem', fontWeight: 600,
            cursor: saving ? 'not-allowed' : 'pointer',
            display: 'flex', alignItems: 'center', gap: '0.4rem',
            boxShadow: '0 2px 12px rgba(6,182,212,0.3)',
          }}>
            <Save size={14} /> {saving ? 'Saving…' : 'Save Profile'}
          </button>
          <button onClick={handleLogout} style={{
            padding: '0.5rem', borderRadius: '8px', background: 'transparent',
            border: '1px solid rgba(255,255,255,0.1)', cursor: 'pointer', color: 'rgba(255,255,255,0.5)',
            display: 'flex',
          }}>
            <LogOut size={16} />
          </button>
        </div>
      </nav>

      <div style={{ maxWidth: 700, margin: '0 auto', padding: '2rem 1.5rem' }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', marginBottom: '2rem' }}>
          <div style={{ position: 'relative', flexShrink: 0 }}>
            {user?.avatar ? (
              <img src={user.avatar} alt={form.name} style={{
                width: 80, height: 80, borderRadius: '50%',
                objectFit: 'cover',
                boxShadow: '0 0 0 4px rgba(6,182,212,0.2)',
              }} />
            ) : (
              <div style={{
                width: 80, height: 80, borderRadius: '50%',
                background: 'linear-gradient(135deg, #06B6D4, #7C3AED)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '2rem', fontWeight: 800, color: 'white',
                boxShadow: '0 0 0 4px rgba(6,182,212,0.2)',
              }}>
                {form.name?.charAt(0)?.toUpperCase() || '?'}
              </div>
            )}
            <label style={{
              position: 'absolute', bottom: -4, right: -4,
              width: 28, height: 28, borderRadius: '50%',
              background: '#06B6D4', display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: 'pointer', border: '2px solid var(--bg-base)',
              boxShadow: '0 2px 8px rgba(0,0,0,0.3)', transition: 'all 0.2s',
            }}
              onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.1)'}
              onMouseLeave={e => e.currentTarget.style.transform = 'none'}
            >
              <Camera size={14} color="white" />
              <input type="file" accept="image/*" onChange={handleAvatarChange} style={{ display: 'none' }} disabled={uploadingAvatar} />
            </label>
          </div>
          <div>
            <h1 style={{ color: 'white', fontWeight: 800, fontSize: '1.4rem', marginBottom: '0.25rem' }}>
              {form.name || 'Your Name'}
            </h1>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <div style={{
                display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
                background: 'rgba(6,182,212,0.15)', border: '1px solid rgba(6,182,212,0.3)',
                borderRadius: '999px', padding: '0.2rem 0.8rem',
                fontSize: '0.78rem', fontWeight: 600, color: '#06B6D4',
              }}>
                🏢 Client{form.industry && ` · ${form.industry}`}
              </div>
              {uploadingAvatar && <span style={{ fontSize: '0.75rem', color: '#06B6D4' }}>Uploading...</span>}
            </div>
          </div>
        </div>

        {/* Completeness */}
        <div style={{
          background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)',
          borderRadius: '12px', padding: '1rem 1.25rem', marginBottom: '2rem',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
            <span style={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.8rem' }}>Profile Completeness</span>
            <span style={{ color: '#06B6D4', fontSize: '0.8rem', fontWeight: 700 }}>{pct}%</span>
          </div>
          <div style={{ height: 6, background: 'rgba(255,255,255,0.08)', borderRadius: 999 }}>
            <div style={{
              height: '100%', borderRadius: 999, transition: 'width 0.5s ease',
              width: `${pct}%`, background: 'linear-gradient(90deg, #06B6D4, #7C3AED)',
            }} />
          </div>
        </div>

        {/* Form */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

            {/* Personal */}
            <SectionBox title="Personal Details">
              <TwoCol>
                <FieldBox label="Full Name *">
                  <input style={inputStyle} value={form.name} onChange={e => set('name', e.target.value)} placeholder="Jane Smith" />
                </FieldBox>
                <FieldBox label="Phone">
                  <input style={inputStyle} value={form.phone} onChange={e => set('phone', e.target.value)} placeholder="+91 98765 43210" />
                </FieldBox>
                <FieldBox label="City">
                  <input style={inputStyle} value={form.city} onChange={e => set('city', e.target.value)} placeholder="Bangalore" />
                </FieldBox>
                <FieldBox label="State">
                  <input style={inputStyle} value={form.state} onChange={e => set('state', e.target.value)} placeholder="Karnataka" />
                </FieldBox>
              </TwoCol>
              <FieldBox label="Email (cannot be changed)">
                <input style={{ ...inputStyle, opacity: 0.5, cursor: 'not-allowed' }} value={user?.email || ''} disabled />
              </FieldBox>
            </SectionBox>

            {/* Company */}
            <SectionBox title="Company / Organisation">
              <TwoCol>
                <FieldBox label="Company Name">
                  <input style={inputStyle} value={form.companyName} onChange={e => set('companyName', e.target.value)} placeholder="Acme Pvt. Ltd." />
                </FieldBox>
                <FieldBox label="Website">
                  <input style={inputStyle} value={form.companyWebsite} onChange={e => set('companyWebsite', e.target.value)} placeholder="https://acme.com" />
                </FieldBox>
                <FieldBox label="Industry">
                  <div style={{ position: 'relative' }}>
                    <select value={form.industry} onChange={e => set('industry', e.target.value)}
                      style={{ ...inputStyle, appearance: 'none', paddingRight: '2.5rem' }}>
                      <option value="">Select industry</option>
                      {INDUSTRIES.map(i => <option key={i} value={i}>{i}</option>)}
                    </select>
                    <ChevronDown size={14} style={{ position: 'absolute', right: '0.875rem', top: '50%', transform: 'translateY(-50%)', color: 'rgba(255,255,255,0.4)', pointerEvents: 'none' }} />
                  </div>
                </FieldBox>
              </TwoCol>
              <FieldBox label="About / Bio">
                <textarea rows={4} style={{ ...inputStyle, resize: 'vertical', lineHeight: 1.6 }}
                  value={form.clientBio} onChange={e => set('clientBio', e.target.value)}
                  placeholder="Tell freelancers about your company, the kind of projects you post, and what you look for in talent..." />
              </FieldBox>
            </SectionBox>

          </div>
        </motion.div>

        <div style={{ marginTop: '2rem', display: 'flex', justifyContent: 'flex-end' }}>
          <button onClick={handleSave} disabled={saving} style={{
            padding: '0.875rem 2rem', borderRadius: '12px', border: 'none',
            background: saving ? 'rgba(6,182,212,0.4)' : 'linear-gradient(135deg, #06B6D4, #0891B2)',
            color: 'white', fontFamily: 'var(--font-sans)', fontSize: '0.95rem', fontWeight: 600,
            cursor: saving ? 'not-allowed' : 'pointer',
            boxShadow: '0 4px 20px rgba(6,182,212,0.3)', display: 'flex', alignItems: 'center', gap: '0.5rem',
          }}>
            <Save size={16} /> {saving ? 'Saving…' : 'Save All Changes'}
          </button>
        </div>
      </div>
    </div>
  );
};

const SectionBox = ({ title, children }) => (
  <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '16px', padding: '1.5rem' }}>
    <h3 style={{ color: 'rgba(255,255,255,0.8)', fontWeight: 700, fontSize: '0.95rem', marginBottom: '1.25rem' }}>{title}</h3>
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>{children}</div>
  </div>
);

const TwoCol = ({ children }) => (
  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '1rem' }}>{children}</div>
);

const FieldBox = ({ label, children }) => (
  <div>
    <label style={{ display: 'block', color: 'rgba(255,255,255,0.5)', fontSize: '0.78rem', fontWeight: 600, marginBottom: '0.4rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{label}</label>
    {children}
  </div>
);

export default ClientProfileEdit;
