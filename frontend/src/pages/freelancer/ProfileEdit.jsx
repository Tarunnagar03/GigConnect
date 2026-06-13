import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  User, Mail, Phone, MapPin, Briefcase, DollarSign,
  Plus, X, Save, Zap, ChevronDown, LogOut, Camera,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import toast from 'react-hot-toast';

const CATEGORIES = [
  'Technology','Electrical','Mechanical','Photography',
  'Design','Writing','Education','Civil','Business','Creative Arts',
];

const SKILLS_SUGGESTIONS = {
  Technology:    ['React','Node.js','Python','Flutter','AI/ML','Cybersecurity','Data Science','DevOps'],
  Electrical:    ['Wiring','Solar Install','EV Charging','Panel Setup','PLC','Automation'],
  Mechanical:    ['AC Repair','Plumbing','Welding','CNC','AutoCAD','3D Printing'],
  Photography:   ['Wedding','Product','Portrait','Drone','Video Editing','Reels'],
  Design:        ['Logo Design','UI/UX','Figma','Motion Graphics','Branding','3D'],
  Writing:       ['Content Writing','Copywriting','SEO','Translation','Proofreading'],
  Education:     ['Math Tutor','Physics','Coding','Exam Coaching','Language'],
  Civil:         ['Architecture','Interior Design','Site Supervision','AutoCAD'],
  Business:      ['Accounting','Marketing','HR','Legal','Consulting','Finance'],
  'Creative Arts':['Music','Voice Over','Acting','Event Management','Dance'],
};

const FreelancerProfileEdit = () => {
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading]   = useState(false);
  const [saving,  setSaving]    = useState(false);
  const [skillInput, setSkillInput] = useState('');
  const [activeTab, setActiveTab]   = useState('basic'); // basic | professional | portfolio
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
    name:         '',
    phone:        '',
    city:         '',
    state:        '',
    title:        '',
    bio:          '',
    category:     '',
    skills:       [],
    hourlyRate:   '',
    availability: 'available',
    experience:   'beginner',
    languages:    [],
    langInput:    '',
    portfolio:    [],
  });

  // Pre-fill from current user
  useEffect(() => {
    if (user) {
      setForm({
        name:         user.name         || '',
        phone:        user.phone        || '',
        city:         user.location?.city  || '',
        state:        user.location?.state || '',
        title:        user.freelancerProfile?.title        || '',
        bio:          user.freelancerProfile?.bio          || '',
        category:     user.freelancerProfile?.category     || '',
        skills:       user.freelancerProfile?.skills       || [],
        hourlyRate:   user.freelancerProfile?.hourlyRate   || '',
        availability: user.freelancerProfile?.availability || 'available',
        experience:   user.freelancerProfile?.experience   || 'beginner',
        languages:    user.freelancerProfile?.languages    || [],
        langInput:    '',
        portfolio:    user.freelancerProfile?.portfolio    || [],
      });
    }
  }, [user]);

  const set = (key, val) => setForm(f => ({ ...f, [key]: val }));

  const addSkill = (skill) => {
    const s = skill.trim();
    if (s && !form.skills.includes(s) && form.skills.length < 15) {
      set('skills', [...form.skills, s]);
      setSkillInput('');
    }
  };

  const addLanguage = () => {
    const l = form.langInput.trim();
    if (l && !form.languages.includes(l)) {
      set('languages', [...form.languages, l]);
      set('langInput', '');
    }
  };

  const handleSave = async () => {
    if (!form.name.trim()) { toast.error('Name is required'); return; }
    setSaving(true);
    try {
      const { data } = await api.put('/profiles/me', {
        name:         form.name,
        phone:        form.phone,
        location:     { city: form.city, state: form.state },
        title:        form.title,
        bio:          form.bio,
        category:     form.category,
        skills:       form.skills,
        hourlyRate:   Number(form.hourlyRate) || 0,
        availability: form.availability,
        experience:   form.experience,
        languages:    form.languages,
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

  const labelStyle = {
    display: 'block', color: 'rgba(255,255,255,0.65)',
    fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.4rem',
    textTransform: 'uppercase', letterSpacing: '0.05em',
  };

  const tabs = [
    { id: 'basic',        label: 'Basic Info',    icon: User },
    { id: 'professional', label: 'Professional',  icon: Briefcase },
    { id: 'portfolio',    label: 'Portfolio',     icon: Plus },
  ];

  const profileScore = user?.getProfileScore ? user.getProfileScore() : 0;

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-base)', fontFamily: 'var(--font-sans)' }}>
      {/* Fixed top nav */}
      <nav style={{
        position: 'sticky', top: 0, zIndex: 50,
        background: 'rgba(13,13,20,0.85)', backdropFilter: 'blur(20px)',
        borderBottom: '1px solid rgba(255,255,255,0.07)',
        padding: '0 2rem',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        height: 60,
      }}>
        <Link to="/dashboard" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', textDecoration: 'none' }}>
          <div style={{
            width: 32, height: 32, borderRadius: '8px',
            background: 'linear-gradient(135deg, #7C3AED, #06B6D4)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Zap size={16} color="white" />
          </div>
          <span style={{ fontWeight: 800, color: 'white', fontSize: '1.1rem' }}>GigConnect</span>
        </Link>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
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
            background: saving ? 'rgba(124,58,237,0.4)' : 'linear-gradient(135deg, #7C3AED, #6D28D9)',
            color: 'white', fontFamily: 'var(--font-sans)', fontSize: '0.85rem',
            fontWeight: 600, cursor: saving ? 'not-allowed' : 'pointer',
            display: 'flex', alignItems: 'center', gap: '0.4rem',
            boxShadow: '0 2px 12px rgba(124,58,237,0.3)',
          }}>
            <Save size={14} /> {saving ? 'Saving…' : 'Save Profile'}
          </button>
          <button onClick={handleLogout} style={{
            padding: '0.5rem', borderRadius: '8px', background: 'transparent',
            border: '1px solid rgba(255,255,255,0.1)', cursor: 'pointer', color: 'rgba(255,255,255,0.5)',
            display: 'flex', alignItems: 'center',
          }}>
            <LogOut size={16} />
          </button>
        </div>
      </nav>

      <div style={{ maxWidth: 760, margin: '0 auto', padding: '2rem 1.5rem' }}>
        {/* Header */}
        <div style={{ marginBottom: '2rem' }}>
          {/* Avatar / Photo Upload */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', marginBottom: '1.5rem' }}>
            <div style={{ position: 'relative', flexShrink: 0 }}>
              {user?.avatar ? (
                <img src={user.avatar} alt={form.name} style={{
                  width: 80, height: 80, borderRadius: '50%',
                  objectFit: 'cover',
                  boxShadow: '0 0 0 4px rgba(124,58,237,0.2)',
                }} />
              ) : (
                <div style={{
                  width: 80, height: 80, borderRadius: '50%',
                  background: 'linear-gradient(135deg, #7C3AED, #06B6D4)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '2rem', fontWeight: 800, color: 'white',
                  boxShadow: '0 0 0 4px rgba(124,58,237,0.2)',
                }}>
                  {form.name?.charAt(0)?.toUpperCase() || '?'}
                </div>
              )}
              <label style={{
                position: 'absolute', bottom: -4, right: -4,
                width: 28, height: 28, borderRadius: '50%',
                background: '#7C3AED', display: 'flex', alignItems: 'center', justifyContent: 'center',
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
                  background: 'rgba(139,92,246,0.15)', border: '1px solid rgba(139,92,246,0.3)',
                  borderRadius: '999px', padding: '0.2rem 0.8rem',
                  fontSize: '0.78rem', fontWeight: 600, color: '#A78BFA',
                }}>
                  🧑‍💻 Freelancer{form.category && ` · ${form.category}`}
                </div>
                {uploadingAvatar && <span style={{ fontSize: '0.75rem', color: '#A78BFA' }}>Uploading...</span>}
              </div>
            </div>
          </div>

          {/* Profile completeness bar */}
          <div style={{
            background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: '12px', padding: '1rem 1.25rem',
            display: 'flex', alignItems: 'center', gap: '1rem',
          }}>
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
                <span style={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.8rem' }}>Profile Completeness</span>
                <span style={{ color: '#8B5CF6', fontSize: '0.8rem', fontWeight: 700 }}>
                  {[form.name, form.phone, form.title, form.bio, form.category, form.skills.length > 0, form.hourlyRate].filter(Boolean).length * 14}%
                </span>
              </div>
              <div style={{ height: 6, background: 'rgba(255,255,255,0.08)', borderRadius: 999 }}>
                <div style={{
                  height: '100%', borderRadius: 999, transition: 'width 0.5s ease',
                  width: `${[form.name, form.phone, form.title, form.bio, form.category, form.skills.length > 0, form.hourlyRate].filter(Boolean).length * 14}%`,
                  background: 'linear-gradient(90deg, #7C3AED, #06B6D4)',
                }} />
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div style={{
          display: 'flex', gap: '0.25rem',
          background: 'rgba(255,255,255,0.03)', borderRadius: '12px', padding: '0.25rem',
          marginBottom: '2rem', border: '1px solid rgba(255,255,255,0.07)',
        }}>
          {tabs.map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)} style={{
              flex: 1, padding: '0.65rem', borderRadius: '10px', border: 'none',
              background: activeTab === tab.id ? 'rgba(124,58,237,0.2)' : 'transparent',
              color: activeTab === tab.id ? '#A78BFA' : 'rgba(255,255,255,0.4)',
              cursor: 'pointer', fontFamily: 'var(--font-sans)', fontSize: '0.85rem',
              fontWeight: activeTab === tab.id ? 600 : 400,
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem',
              transition: 'all 0.2s',
            }}>
              <tab.icon size={14} /> {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Panels */}
        <motion.div key={activeTab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>

          {/* ── BASIC INFO ── */}
          {activeTab === 'basic' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              <Section title="Personal Details">
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <Field label="Full Name *">
                    <input style={inputStyle} value={form.name} onChange={e => set('name', e.target.value)} placeholder="John Doe" />
                  </Field>
                  <Field label="Phone">
                    <input style={inputStyle} value={form.phone} onChange={e => set('phone', e.target.value)} placeholder="+91 98765 43210" />
                  </Field>
                  <Field label="City">
                    <input style={inputStyle} value={form.city} onChange={e => set('city', e.target.value)} placeholder="Mumbai" />
                  </Field>
                  <Field label="State">
                    <input style={inputStyle} value={form.state} onChange={e => set('state', e.target.value)} placeholder="Maharashtra" />
                  </Field>
                </div>
                <Field label="Email (cannot be changed)">
                  <input style={{ ...inputStyle, opacity: 0.5, cursor: 'not-allowed' }} value={user?.email || ''} disabled />
                </Field>
              </Section>
            </div>
          )}

          {/* ── PROFESSIONAL ── */}
          {activeTab === 'professional' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              <Section title="Professional Details">
                <Field label="Professional Title">
                  <input style={inputStyle} value={form.title} onChange={e => set('title', e.target.value)} placeholder="e.g. Full Stack Developer · Solar Installer · Wedding Photographer" />
                </Field>
                <Field label="Bio / About Me">
                  <textarea
                    value={form.bio}
                    onChange={e => set('bio', e.target.value)}
                    placeholder="Tell clients what you do, your experience, and what makes you unique..."
                    rows={4}
                    style={{ ...inputStyle, resize: 'vertical', lineHeight: 1.6 }}
                  />
                </Field>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <Field label="Category">
                    <div style={{ position: 'relative' }}>
                      <select
                        value={form.category}
                        onChange={e => { set('category', e.target.value); set('skills', []); }}
                        style={{ ...inputStyle, appearance: 'none', paddingRight: '2.5rem' }}
                      >
                        <option value="">Select category</option>
                        {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                      </select>
                      <ChevronDown size={14} style={{ position: 'absolute', right: '0.875rem', top: '50%', transform: 'translateY(-50%)', color: 'rgba(255,255,255,0.4)', pointerEvents: 'none' }} />
                    </div>
                  </Field>
                  <Field label="Hourly Rate (₹)">
                    <input style={inputStyle} type="number" min="0" value={form.hourlyRate} onChange={e => set('hourlyRate', e.target.value)} placeholder="e.g. 500" />
                  </Field>
                  <Field label="Experience Level">
                    <div style={{ position: 'relative' }}>
                      <select value={form.experience} onChange={e => set('experience', e.target.value)} style={{ ...inputStyle, appearance: 'none', paddingRight: '2.5rem' }}>
                        <option value="beginner">Beginner</option>
                        <option value="intermediate">Intermediate</option>
                        <option value="expert">Expert</option>
                      </select>
                      <ChevronDown size={14} style={{ position: 'absolute', right: '0.875rem', top: '50%', transform: 'translateY(-50%)', color: 'rgba(255,255,255,0.4)', pointerEvents: 'none' }} />
                    </div>
                  </Field>
                  <Field label="Availability">
                    <div style={{ position: 'relative' }}>
                      <select value={form.availability} onChange={e => set('availability', e.target.value)} style={{ ...inputStyle, appearance: 'none', paddingRight: '2.5rem' }}>
                        <option value="available">✅ Available</option>
                        <option value="busy">⚠️ Busy</option>
                        <option value="not_available">❌ Not Available</option>
                      </select>
                      <ChevronDown size={14} style={{ position: 'absolute', right: '0.875rem', top: '50%', transform: 'translateY(-50%)', color: 'rgba(255,255,255,0.4)', pointerEvents: 'none' }} />
                    </div>
                  </Field>
                </div>
              </Section>

              {/* Skills */}
              <Section title="Skills">
                <div style={{ marginBottom: '1rem' }}>
                  <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.75rem' }}>
                    <input
                      style={{ ...inputStyle, flex: 1 }}
                      value={skillInput}
                      onChange={e => setSkillInput(e.target.value)}
                      onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addSkill(skillInput); } }}
                      placeholder="Type a skill and press Enter"
                    />
                    <button onClick={() => addSkill(skillInput)} style={{
                      padding: '0 1rem', borderRadius: '10px', border: 'none',
                      background: 'rgba(124,58,237,0.2)', color: '#A78BFA', cursor: 'pointer',
                      fontFamily: 'var(--font-sans)', whiteSpace: 'nowrap',
                    }}>+ Add</button>
                  </div>
                  {/* Suggestions */}
                  {form.category && SKILLS_SUGGESTIONS[form.category] && (
                    <div style={{ marginBottom: '0.75rem' }}>
                      <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.75rem', marginBottom: '0.5rem' }}>Suggestions:</p>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                        {SKILLS_SUGGESTIONS[form.category].filter(s => !form.skills.includes(s)).map(s => (
                          <button key={s} onClick={() => addSkill(s)} style={{
                            padding: '0.3rem 0.75rem', borderRadius: '999px', border: '1px solid rgba(255,255,255,0.1)',
                            background: 'transparent', color: 'rgba(255,255,255,0.5)', cursor: 'pointer',
                            fontSize: '0.78rem', fontFamily: 'var(--font-sans)',
                          }}>+ {s}</button>
                        ))}
                      </div>
                    </div>
                  )}
                  {/* Added skills */}
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                    {form.skills.map(skill => (
                      <span key={skill} style={{
                        display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
                        padding: '0.35rem 0.85rem', borderRadius: '999px',
                        background: 'rgba(124,58,237,0.15)', border: '1px solid rgba(124,58,237,0.3)',
                        color: '#A78BFA', fontSize: '0.82rem', fontWeight: 500,
                      }}>
                        {skill}
                        <button onClick={() => set('skills', form.skills.filter(s => s !== skill))} style={{
                          background: 'none', border: 'none', cursor: 'pointer', color: '#A78BFA',
                          padding: 0, display: 'flex', lineHeight: 1,
                        }}>
                          <X size={12} />
                        </button>
                      </span>
                    ))}
                    {form.skills.length === 0 && (
                      <span style={{ color: 'rgba(255,255,255,0.25)', fontSize: '0.85rem' }}>No skills added yet</span>
                    )}
                  </div>
                </div>
              </Section>

              {/* Languages */}
              <Section title="Languages">
                <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.75rem' }}>
                  <input
                    style={{ ...inputStyle, flex: 1 }}
                    value={form.langInput}
                    onChange={e => set('langInput', e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addLanguage(); } }}
                    placeholder="e.g. English, Hindi, Tamil"
                  />
                  <button onClick={addLanguage} style={{
                    padding: '0 1rem', borderRadius: '10px', border: 'none',
                    background: 'rgba(6,182,212,0.15)', color: '#06B6D4', cursor: 'pointer',
                    fontFamily: 'var(--font-sans)',
                  }}>+ Add</button>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                  {form.languages.map(lang => (
                    <span key={lang} style={{
                      display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
                      padding: '0.35rem 0.85rem', borderRadius: '999px',
                      background: 'rgba(6,182,212,0.1)', border: '1px solid rgba(6,182,212,0.25)',
                      color: '#06B6D4', fontSize: '0.82rem',
                    }}>
                      {lang}
                      <button onClick={() => set('languages', form.languages.filter(l => l !== lang))} style={{
                        background: 'none', border: 'none', cursor: 'pointer', color: '#06B6D4', padding: 0, lineHeight: 1,
                      }}><X size={12} /></button>
                    </span>
                  ))}
                  {form.languages.length === 0 && (
                    <span style={{ color: 'rgba(255,255,255,0.25)', fontSize: '0.85rem' }}>No languages added</span>
                  )}
                </div>
              </Section>
            </div>
          )}

          {/* ── PORTFOLIO ── */}
          {activeTab === 'portfolio' && (
            <Section title="Portfolio Projects">
              <AddPortfolioForm userId={user?._id} onAdded={(item) => set('portfolio', [...form.portfolio, item])} />
              <div style={{ marginTop: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {form.portfolio.length === 0 ? (
                  <div style={{
                    textAlign: 'center', padding: '3rem', color: 'rgba(255,255,255,0.25)',
                    border: '1px dashed rgba(255,255,255,0.1)', borderRadius: '12px',
                  }}>
                    <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>🗂️</div>
                    <p>No portfolio items yet. Add your first project above!</p>
                  </div>
                ) : (
                  form.portfolio.map((item, i) => (
                    <div key={item._id || i} style={{
                      background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)',
                      borderRadius: '12px', padding: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start',
                    }}>
                      <div>
                        <p style={{ color: 'white', fontWeight: 600, marginBottom: '0.25rem' }}>{item.title}</p>
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>{item.description}</p>
                        {item.link && <a href={item.link} target="_blank" rel="noreferrer" style={{ color: '#06B6D4', fontSize: '0.8rem' }}>View Project →</a>}
                      </div>
                      <button onClick={() => set('portfolio', form.portfolio.filter((_, j) => j !== i))} style={{
                        background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)',
                        color: '#F87171', borderRadius: '8px', cursor: 'pointer', padding: '0.4rem', flexShrink: 0,
                      }}><X size={14} /></button>
                    </div>
                  ))
                )}
              </div>
            </Section>
          )}
        </motion.div>

        {/* Bottom Save Button */}
        <div style={{ marginTop: '2rem', display: 'flex', justifyContent: 'flex-end' }}>
          <button onClick={handleSave} disabled={saving} style={{
            padding: '0.875rem 2rem', borderRadius: '12px', border: 'none',
            background: saving ? 'rgba(124,58,237,0.5)' : 'linear-gradient(135deg, #7C3AED, #06B6D4)',
            color: 'white', fontFamily: 'var(--font-sans)', fontSize: '0.95rem', fontWeight: 600,
            cursor: saving ? 'not-allowed' : 'pointer',
            boxShadow: '0 4px 20px rgba(124,58,237,0.3)', display: 'flex', alignItems: 'center', gap: '0.5rem',
          }}>
            <Save size={16} /> {saving ? 'Saving…' : 'Save All Changes'}
          </button>
        </div>
      </div>
    </div>
  );
};

// ── Section wrapper ──────────────────────────────────────────────────
const Section = ({ title, children }) => (
  <div style={{
    background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)',
    borderRadius: '16px', padding: '1.5rem',
  }}>
    <h3 style={{ color: 'rgba(255,255,255,0.8)', fontWeight: 700, fontSize: '0.95rem', marginBottom: '1.25rem', letterSpacing: '0.02em' }}>
      {title}
    </h3>
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {children}
    </div>
  </div>
);

// ── Field wrapper ───────────────────────────────────────────────────
const Field = ({ label, children }) => (
  <div>
    <label style={{
      display: 'block', color: 'rgba(255,255,255,0.5)',
      fontSize: '0.78rem', fontWeight: 600, marginBottom: '0.4rem',
      textTransform: 'uppercase', letterSpacing: '0.06em',
    }}>{label}</label>
    {children}
  </div>
);

// ── Add Portfolio Form ───────────────────────────────────────────────
const AddPortfolioForm = ({ userId, onAdded }) => {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', link: '' });

  const handleAdd = async () => {
    if (!form.title.trim()) { toast.error('Project title is required'); return; }
    setLoading(true);
    try {
      const { data } = await api.post('/profiles/me/portfolio', form);
      const portfolio = data.data.portfolio;
      onAdded(portfolio[portfolio.length - 1]);
      setForm({ title: '', description: '', link: '' });
      setOpen(false);
      toast.success('Portfolio item added!');
    } catch {
      toast.error('Failed to add portfolio item');
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = {
    width: '100%', padding: '0.75rem 1rem', borderRadius: '10px',
    border: '1.5px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.05)',
    color: 'white', fontFamily: 'var(--font-sans)', fontSize: '0.9rem',
    outline: 'none', boxSizing: 'border-box',
  };

  return (
    <div>
      {!open ? (
        <button onClick={() => setOpen(true)} style={{
          width: '100%', padding: '0.875rem', borderRadius: '12px',
          border: '1.5px dashed rgba(124,58,237,0.3)', background: 'rgba(124,58,237,0.05)',
          color: '#A78BFA', cursor: 'pointer', fontFamily: 'var(--font-sans)',
          fontSize: '0.9rem', fontWeight: 500, display: 'flex', alignItems: 'center',
          justifyContent: 'center', gap: '0.5rem',
        }}>
          <Plus size={16} /> Add Portfolio Project
        </button>
      ) : (
        <div style={{
          background: 'rgba(124,58,237,0.05)', border: '1px solid rgba(124,58,237,0.2)',
          borderRadius: '12px', padding: '1.25rem',
          display: 'flex', flexDirection: 'column', gap: '0.75rem',
        }}>
          <input style={inputStyle} value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="Project Title *" />
          <textarea style={{ ...inputStyle, resize: 'vertical' }} rows={3} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Short description..." />
          <input style={inputStyle} value={form.link} onChange={e => setForm(f => ({ ...f, link: e.target.value }))} placeholder="Project URL (optional)" />
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <button onClick={() => setOpen(false)} style={{ flex: 1, padding: '0.75rem', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.1)', background: 'transparent', color: 'rgba(255,255,255,0.5)', cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>Cancel</button>
            <button onClick={handleAdd} disabled={loading} style={{ flex: 2, padding: '0.75rem', borderRadius: '10px', border: 'none', background: 'linear-gradient(135deg, #7C3AED, #6D28D9)', color: 'white', cursor: loading ? 'not-allowed' : 'pointer', fontFamily: 'var(--font-sans)', fontWeight: 600 }}>
              {loading ? 'Adding…' : 'Add Project'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default FreelancerProfileEdit;
