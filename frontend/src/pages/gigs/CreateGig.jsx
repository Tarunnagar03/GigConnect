import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { createGig, getGig, updateGig } from '../../services/gigService';

// ─── Constants ───────────────────────────────────────────────────
const CATEGORIES = [
  'Technology', 'Design', 'Writing', 'Marketing',
  'Finance', 'Education', 'Photography', 'Video',
  'Music', 'Translation', 'Legal', 'Other',
];

const POPULAR_SKILLS = {
  Technology: ['React', 'Node.js', 'Python', 'Java', 'TypeScript', 'AWS', 'MongoDB', 'PostgreSQL'],
  Design:     ['Figma', 'Adobe XD', 'Illustrator', 'Photoshop', 'UI/UX', 'Branding', 'Logo Design'],
  Writing:    ['Content Writing', 'Copywriting', 'SEO', 'Blogging', 'Technical Writing', 'Editing'],
  Marketing:  ['SEO', 'Social Media', 'Email Marketing', 'PPC', 'Google Ads', 'Analytics'],
  Finance:    ['Accounting', 'Bookkeeping', 'Tax Filing', 'Financial Planning', 'Excel'],
  Education:  ['Tutoring', 'Curriculum Design', 'E-learning', 'Course Creation'],
  Photography:['Portrait', 'Product Photography', 'Editing', 'Lightroom', 'Event Photography'],
  Video:      ['Video Editing', 'Animation', 'Motion Graphics', 'YouTube', 'Premiere Pro'],
  Music:      ['Music Production', 'Mixing', 'Mastering', 'Composition', 'Voice Over'],
  Translation:['Hindi', 'English', 'French', 'Spanish', 'German', 'Arabic', 'Japanese'],
  Legal:      ['Contract Review', 'IP Law', 'Corporate Law', 'Legal Writing', 'Compliance'],
  Other:      ['Data Entry', 'Virtual Assistant', 'Customer Support', 'Research'],
};

const STEPS = [
  { id: 1, label: 'Basics',            icon: '📝' },
  { id: 2, label: 'Budget & Timeline', icon: '💰' },
  { id: 3, label: 'Location & Publish',icon: '📍' },
];

// ─── Styles ──────────────────────────────────────────────────────
const S = {
  page: {
    minHeight: '100vh',
    background: 'var(--bg-base)',
    fontFamily: 'var(--font-sans)',
    color: 'var(--text-primary)',
    padding: '2rem 1rem',
  },
  container: { maxWidth: 760, margin: '0 auto' },
  header: {
    display: 'flex', alignItems: 'center', gap: '1rem',
    marginBottom: '2.5rem',
  },
  backBtn: {
    padding: '0.5rem 1rem',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-lg)',
    background: 'transparent',
    color: 'var(--text-secondary)',
    cursor: 'pointer',
    fontSize: '0.85rem',
    fontFamily: 'var(--font-sans)',
    transition: 'all var(--transition-fast)',
  },
  title: { fontSize: '1.6rem', fontWeight: 800, flex: 1 },
  // Step progress bar
  stepBar: {
    display: 'flex', alignItems: 'center',
    gap: '0.5rem', marginBottom: '2.5rem',
  },
  stepItem: (active, done) => ({
    display: 'flex', alignItems: 'center', gap: '0.5rem',
    opacity: active || done ? 1 : 0.4,
    transition: 'opacity var(--transition-base)',
    flex: 1,
  }),
  stepCircle: (active, done) => ({
    width: 36, height: 36, borderRadius: '50%',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontSize: done ? '1rem' : '0.85rem',
    fontWeight: 700,
    background: done
      ? 'linear-gradient(135deg, #10B981, #059669)'
      : active
        ? 'linear-gradient(135deg, var(--primary), var(--accent))'
        : 'var(--bg-elevated)',
    border: `2px solid ${done ? '#10B981' : active ? 'var(--primary)' : 'var(--border)'}`,
    color: 'white',
    flexShrink: 0,
    boxShadow: active ? '0 0 16px var(--primary-glow)' : 'none',
    transition: 'all var(--transition-base)',
  }),
  stepLabel: (active) => ({
    fontSize: '0.8rem', fontWeight: active ? 700 : 400,
    color: active ? 'var(--text-primary)' : 'var(--text-muted)',
  }),
  stepLine: (done) => ({
    flex: 1, height: 2,
    background: done ? '#10B981' : 'var(--border)',
    borderRadius: 999,
    transition: 'background var(--transition-base)',
  }),
  // Form card
  card: {
    background: 'var(--bg-surface)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-2xl)',
    padding: '2rem',
    marginBottom: '1.5rem',
    animation: 'fadeIn 0.35s ease',
  },
  // Form fields
  label: {
    display: 'block',
    fontSize: '0.875rem', fontWeight: 600,
    color: 'var(--text-secondary)',
    marginBottom: '0.5rem',
  },
  required: { color: '#EF4444', marginLeft: '0.2rem' },
  hint: { fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.3rem' },
  input: {
    width: '100%',
    padding: '0.75rem 1rem',
    background: 'var(--bg-elevated)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-lg)',
    color: 'var(--text-primary)',
    fontSize: '0.95rem',
    fontFamily: 'var(--font-sans)',
    outline: 'none',
    transition: 'border-color var(--transition-fast)',
    boxSizing: 'border-box',
  },
  textarea: {
    width: '100%', minHeight: 130, resize: 'vertical',
    padding: '0.75rem 1rem',
    background: 'var(--bg-elevated)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-lg)',
    color: 'var(--text-primary)',
    fontSize: '0.95rem',
    fontFamily: 'var(--font-sans)',
    outline: 'none',
    transition: 'border-color var(--transition-fast)',
    boxSizing: 'border-box',
    lineHeight: 1.6,
  },
  select: {
    width: '100%',
    padding: '0.75rem 1rem',
    background: 'var(--bg-elevated)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-lg)',
    color: 'var(--text-primary)',
    fontSize: '0.95rem',
    fontFamily: 'var(--font-sans)',
    outline: 'none',
    cursor: 'pointer',
    appearance: 'none',
  },
  row: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem' },
  fieldGroup: { marginBottom: '1.5rem' },
  // Skill tags
  tagContainer: {
    display: 'flex', flexWrap: 'wrap', gap: '0.5rem',
    padding: '0.75rem',
    background: 'var(--bg-elevated)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-lg)',
    minHeight: 50,
    cursor: 'text',
  },
  tag: (color) => ({
    display: 'inline-flex', alignItems: 'center', gap: '0.35rem',
    padding: '0.3rem 0.75rem',
    background: color || 'rgba(124,58,237,0.15)',
    border: `1px solid ${color ? color + '40' : 'rgba(124,58,237,0.3)'}`,
    borderRadius: 'var(--radius-full)',
    fontSize: '0.8rem', fontWeight: 600,
    color: color || 'var(--primary-light)',
    cursor: 'default',
  }),
  tagX: {
    background: 'none', border: 'none',
    color: 'inherit', cursor: 'pointer',
    padding: 0, lineHeight: 1,
    opacity: 0.7,
    fontFamily: 'inherit',
  },
  tagInput: {
    background: 'none', border: 'none', outline: 'none',
    color: 'var(--text-primary)', fontFamily: 'var(--font-sans)',
    fontSize: '0.9rem', minWidth: 120, flex: 1,
  },
  // Suggestion chips
  suggestions: { display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginTop: '0.6rem' },
  chip: {
    padding: '0.25rem 0.7rem', borderRadius: 'var(--radius-full)',
    background: 'var(--bg-elevated)', border: '1px solid var(--border)',
    fontSize: '0.78rem', cursor: 'pointer',
    color: 'var(--text-secondary)', fontFamily: 'var(--font-sans)',
    transition: 'all var(--transition-fast)',
  },
  // Budget toggles
  budgetToggle: { display: 'flex', gap: '0.75rem', marginBottom: '1.25rem' },
  budgetBtn: (active) => ({
    flex: 1, padding: '0.7rem 1rem', borderRadius: 'var(--radius-lg)',
    border: `2px solid ${active ? 'var(--primary)' : 'var(--border)'}`,
    background: active ? 'rgba(124,58,237,0.15)' : 'var(--bg-elevated)',
    color: active ? 'var(--primary-light)' : 'var(--text-secondary)',
    fontWeight: active ? 700 : 500, cursor: 'pointer',
    fontFamily: 'var(--font-sans)', fontSize: '0.9rem',
    transition: 'all var(--transition-fast)',
  }),
  // Deliverable list
  deliverableRow: {
    display: 'flex', gap: '0.5rem', alignItems: 'center', marginBottom: '0.5rem',
  },
  deliverableInput: {
    flex: 1, padding: '0.6rem 0.9rem',
    background: 'var(--bg-elevated)', border: '1px solid var(--border)',
    borderRadius: 'var(--radius-lg)', color: 'var(--text-primary)',
    fontFamily: 'var(--font-sans)', fontSize: '0.9rem', outline: 'none',
  },
  addBtn: {
    padding: '0.6rem 1rem', borderRadius: 'var(--radius-lg)',
    background: 'var(--bg-overlay)', border: '1px solid var(--border)',
    color: 'var(--text-secondary)', cursor: 'pointer',
    fontFamily: 'var(--font-sans)', fontSize: '0.85rem',
    transition: 'all var(--transition-fast)',
  },
  removeBtn: {
    width: 32, height: 32, borderRadius: '50%',
    background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)',
    color: '#EF4444', cursor: 'pointer', fontFamily: 'var(--font-sans)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontSize: '1rem', flexShrink: 0,
    transition: 'all var(--transition-fast)',
  },
  // Nav buttons
  navRow: { display: 'flex', gap: '1rem', justifyContent: 'flex-end', marginTop: '2rem' },
  btnSecondary: {
    padding: '0.75rem 2rem', borderRadius: 'var(--radius-lg)',
    border: '1px solid var(--border)', background: 'transparent',
    color: 'var(--text-secondary)', cursor: 'pointer',
    fontFamily: 'var(--font-sans)', fontSize: '0.95rem', fontWeight: 600,
    transition: 'all var(--transition-fast)',
  },
  btnPrimary: (loading) => ({
    padding: '0.75rem 2rem', borderRadius: 'var(--radius-lg)',
    border: 'none',
    background: loading
      ? 'var(--bg-overlay)'
      : 'linear-gradient(135deg, var(--primary), var(--accent))',
    color: 'white', cursor: loading ? 'not-allowed' : 'pointer',
    fontFamily: 'var(--font-sans)', fontSize: '0.95rem', fontWeight: 700,
    transition: 'all var(--transition-fast)',
    opacity: loading ? 0.7 : 1,
    boxShadow: loading ? 'none' : '0 4px 16px var(--primary-glow)',
  }),
  btnDraft: (loading) => ({
    padding: '0.75rem 1.75rem', borderRadius: 'var(--radius-lg)',
    border: '1px solid var(--border)',
    background: 'var(--bg-elevated)',
    color: 'var(--text-secondary)', cursor: loading ? 'not-allowed' : 'pointer',
    fontFamily: 'var(--font-sans)', fontSize: '0.95rem', fontWeight: 600,
    transition: 'all var(--transition-fast)',
    opacity: loading ? 0.7 : 1,
  }),
  // Error
  error: {
    background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)',
    borderRadius: 'var(--radius-lg)', padding: '0.85rem 1.25rem',
    color: '#FCA5A5', fontSize: '0.9rem', marginBottom: '1.5rem',
    animation: 'fadeIn 0.3s ease',
  },
  charCount: (over) => ({
    fontSize: '0.75rem', color: over ? '#EF4444' : 'var(--text-muted)',
    textAlign: 'right', marginTop: '0.3rem',
  }),
};

// ─── Main Component ───────────────────────────────────────────────
export default function CreateGig() {
  const navigate = useNavigate();
  const { id } = useParams(); // If present, we're in edit mode
  const isEditing = Boolean(id);

  const [step,    setStep]    = useState(1);
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState('');
  const [skillInput, setSkillInput] = useState('');

  // Form state
  const [form, setForm] = useState({
    title:       '',
    description: '',
    category:    '',
    skills:      [],
    budget: { type: 'fixed', minAmount: '', maxAmount: '', currency: 'INR' },
    deadline:    '',
    deliverables:[],
    location:    { city: '', state: '', country: 'India' },
  });

  // Load gig for editing
  useEffect(() => {
    if (!isEditing) return;
    (async () => {
      try {
        const res = await getGig(id);
        const g   = res.data.gig;
        setForm({
          title:        g.title       || '',
          description:  g.description || '',
          category:     g.category    || '',
          skills:       g.skills      || [],
          budget: {
            type:      g.budget?.type      || 'fixed',
            minAmount: g.budget?.minAmount ?? '',
            maxAmount: g.budget?.maxAmount ?? '',
            currency:  g.budget?.currency  || 'INR',
          },
          deadline:    g.deadline ? g.deadline.slice(0, 10) : '',
          deliverables:g.deliverables || [],
          location:    g.location    || { city: '', state: '', country: 'India' },
        });
      } catch {
        setError('Could not load gig for editing.');
      }
    })();
  }, [id, isEditing]);

  // ─── Field setters ──────────────────────────────────────────────
  const set = (path, value) => {
    setForm(prev => {
      const parts = path.split('.');
      if (parts.length === 1) return { ...prev, [path]: value };
      return {
        ...prev,
        [parts[0]]: { ...prev[parts[0]], [parts[1]]: value },
      };
    });
  };

  // ─── Skills ─────────────────────────────────────────────────────
  const addSkill = useCallback((skill) => {
    const s = skill.trim();
    if (!s || form.skills.includes(s) || form.skills.length >= 15) return;
    set('skills', [...form.skills, s]);
    setSkillInput('');
  }, [form.skills]);

  const removeSkill = (s) => set('skills', form.skills.filter(x => x !== s));

  const handleSkillKeyDown = (e) => {
    if ((e.key === 'Enter' || e.key === ',') && skillInput.trim()) {
      e.preventDefault();
      addSkill(skillInput);
    }
    if (e.key === 'Backspace' && !skillInput && form.skills.length > 0) {
      removeSkill(form.skills[form.skills.length - 1]);
    }
  };

  // ─── Deliverables ───────────────────────────────────────────────
  const addDeliverable = () => {
    set('deliverables', [...form.deliverables, '']);
  };
  const setDeliverable = (i, val) => {
    const arr = [...form.deliverables];
    arr[i] = val;
    set('deliverables', arr);
  };
  const removeDeliverable = (i) => {
    set('deliverables', form.deliverables.filter((_, idx) => idx !== i));
  };

  // ─── Validation per step ────────────────────────────────────────
  const validateStep = (s) => {
    if (s === 1) {
      if (!form.title.trim() || form.title.trim().length < 10)
        return 'Title must be at least 10 characters';
      if (!form.description.trim() || form.description.trim().length < 30)
        return 'Description must be at least 30 characters';
      if (!form.category)
        return 'Please select a category';
    }
    if (s === 2) {
      const { minAmount, maxAmount } = form.budget;
      if (!minAmount || Number(minAmount) < 1)
        return 'Minimum budget must be at least ₹1';
      if (!maxAmount || Number(maxAmount) < Number(minAmount))
        return 'Maximum budget must be ≥ minimum budget';
    }
    return null;
  };

  const handleNext = () => {
    const err = validateStep(step);
    if (err) { setError(err); return; }
    setError('');
    setStep(s => s + 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBack = () => {
    setError('');
    setStep(s => s - 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // ─── Submit ─────────────────────────────────────────────────────
  const handleSubmit = async (publishNow) => {
    const err = validateStep(3);
    if (err) { setError(err); return; }

    setLoading(true);
    setError('');

    const payload = {
      ...form,
      budget: {
        ...form.budget,
        minAmount: Number(form.budget.minAmount),
        maxAmount: Number(form.budget.maxAmount),
      },
      deliverables: form.deliverables.filter(d => d.trim()),
      publishNow,
    };

    try {
      if (isEditing) {
        if (publishNow) payload.status = 'active';
        await updateGig(id, payload);
      } else {
        await createGig(payload);
      }
      navigate('/client/gigs');
    } catch (e) {
      setError(e.response?.data?.error || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // ─── Render step content ─────────────────────────────────────────
  const suggestions = form.category ? POPULAR_SKILLS[form.category] || [] : [];

  return (
    <div style={S.page}>
      <style>{`
        @keyframes fadeIn { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:translateY(0); } }
        input:focus, textarea:focus, select:focus { border-color: var(--primary) !important; box-shadow: 0 0 0 3px var(--primary-glow); }
        .back-btn:hover { background: var(--bg-elevated) !important; color: var(--text-primary) !important; }
        .chip-btn:hover  { background: rgba(124,58,237,0.15) !important; border-color: var(--primary) !important; color: var(--primary-light) !important; }
        .add-del:hover   { background: var(--bg-overlay) !important; border-color: var(--border-strong) !important; }
        .rem-del:hover   { background: rgba(239,68,68,0.2) !important; }
        .btn-sec:hover   { background: var(--bg-elevated) !important; color: var(--text-primary) !important; }
        .btn-pri:hover   { transform: translateY(-1px); box-shadow: 0 8px 24px var(--primary-glow); }
      `}</style>

      <div style={S.container}>
        {/* Header */}
        <div style={S.header}>
          <button
            className="back-btn"
            style={S.backBtn}
            onClick={() => navigate('/client/gigs')}
          >
            ← Back
          </button>
          <h1 style={S.title}>
            {isEditing ? '✏️ Edit Gig' : '📢 Post a New Gig'}
          </h1>
        </div>

        {/* Step Progress Bar */}
        <div style={S.stepBar}>
          {STEPS.map((s, idx) => {
            const isActive = step === s.id;
            const isDone   = step > s.id;
            return (
              <div key={s.id} style={{ display: 'flex', alignItems: 'center', flex: 1 }}>
                <div style={S.stepItem(isActive, isDone)}>
                  <div style={S.stepCircle(isActive, isDone)}>
                    {isDone ? '✓' : s.icon}
                  </div>
                  <span style={S.stepLabel(isActive)}>{s.label}</span>
                </div>
                {idx < STEPS.length - 1 && (
                  <div style={S.stepLine(isDone)} />
                )}
              </div>
            );
          })}
        </div>

        {/* Error */}
        {error && <div style={S.error}>⚠️ {error}</div>}

        {/* ── STEP 1: Basics ─────────────────────────────────────── */}
        {step === 1 && (
          <div style={S.card}>
            <div style={{ marginBottom: '1.75rem' }}>
              <h2 style={{ fontSize: '1.2rem', fontWeight: 800, marginBottom: '0.25rem' }}>
                Tell us about the gig
              </h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                A clear title and description attracts the best freelancers.
              </p>
            </div>

            {/* Title */}
            <div style={S.fieldGroup}>
              <label style={S.label}>
                Gig Title <span style={S.required}>*</span>
              </label>
              <input
                style={S.input}
                type="text"
                placeholder="e.g. Build a React e-commerce website with payment integration"
                value={form.title}
                onChange={e => set('title', e.target.value)}
                maxLength={100}
              />
              <div style={S.charCount(form.title.length > 90)}>
                {form.title.length}/100
              </div>
            </div>

            {/* Category */}
            <div style={S.fieldGroup}>
              <label style={S.label}>
                Category <span style={S.required}>*</span>
              </label>
              <div style={{ position: 'relative' }}>
                <select
                  style={S.select}
                  value={form.category}
                  onChange={e => set('category', e.target.value)}
                >
                  <option value="">Select a category…</option>
                  {CATEGORIES.map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <span style={{
                  position: 'absolute', right: '1rem', top: '50%',
                  transform: 'translateY(-50%)', pointerEvents: 'none',
                  color: 'var(--text-muted)',
                }}>▾</span>
              </div>
            </div>

            {/* Description */}
            <div style={S.fieldGroup}>
              <label style={S.label}>
                Description <span style={S.required}>*</span>
              </label>
              <textarea
                style={S.textarea}
                placeholder="Describe what you need done, any specific requirements, expected outputs, and what success looks like…"
                value={form.description}
                onChange={e => set('description', e.target.value)}
                maxLength={3000}
              />
              <div style={S.charCount(form.description.length > 2800)}>
                {form.description.length}/3000 (min 30)
              </div>
            </div>

            {/* Skills */}
            <div style={S.fieldGroup}>
              <label style={S.label}>Required Skills</label>
              <div
                style={S.tagContainer}
                onClick={() => document.getElementById('skill-input')?.focus()}
              >
                {form.skills.map(s => (
                  <span key={s} style={S.tag()}>
                    {s}
                    <button style={S.tagX} onClick={() => removeSkill(s)}>×</button>
                  </span>
                ))}
                <input
                  id="skill-input"
                  style={S.tagInput}
                  value={skillInput}
                  onChange={e => setSkillInput(e.target.value)}
                  onKeyDown={handleSkillKeyDown}
                  placeholder={form.skills.length === 0 ? 'Type a skill and press Enter…' : ''}
                />
              </div>
              <p style={S.hint}>Press Enter or comma to add. Up to 15 skills.</p>

              {suggestions.length > 0 && (
                <div style={S.suggestions}>
                  {suggestions
                    .filter(s => !form.skills.includes(s))
                    .map(s => (
                      <button
                        key={s} className="chip-btn"
                        style={S.chip}
                        onClick={() => addSkill(s)}
                      >
                        + {s}
                      </button>
                    ))
                  }
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── STEP 2: Budget & Timeline ──────────────────────────── */}
        {step === 2 && (
          <div style={S.card}>
            <div style={{ marginBottom: '1.75rem' }}>
              <h2 style={{ fontSize: '1.2rem', fontWeight: 800, marginBottom: '0.25rem' }}>
                Budget & Timeline
              </h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                Set a realistic budget to attract the right talent.
              </p>
            </div>

            {/* Budget type toggle */}
            <div style={S.fieldGroup}>
              <label style={S.label}>Budget Type <span style={S.required}>*</span></label>
              <div style={S.budgetToggle}>
                <button
                  style={S.budgetBtn(form.budget.type === 'fixed')}
                  onClick={() => set('budget.type', 'fixed')}
                >
                  🎯 Fixed Price
                </button>
                <button
                  style={S.budgetBtn(form.budget.type === 'hourly')}
                  onClick={() => set('budget.type', 'hourly')}
                >
                  ⏱️ Hourly Rate
                </button>
              </div>
            </div>

            {/* Budget range */}
            <div style={{ ...S.fieldGroup }}>
              <label style={S.label}>
                Budget Range (₹) <span style={S.required}>*</span>
              </label>
              <div style={S.row}>
                <div>
                  <input
                    style={S.input}
                    type="number" min={1}
                    placeholder="Min (e.g. 5000)"
                    value={form.budget.minAmount}
                    onChange={e => set('budget.minAmount', e.target.value)}
                  />
                  <p style={S.hint}>Minimum</p>
                </div>
                <div>
                  <input
                    style={S.input}
                    type="number" min={1}
                    placeholder="Max (e.g. 15000)"
                    value={form.budget.maxAmount}
                    onChange={e => set('budget.maxAmount', e.target.value)}
                  />
                  <p style={S.hint}>Maximum</p>
                </div>
              </div>
              {form.budget.type === 'hourly' && (
                <p style={{ ...S.hint, marginTop: '0.5rem' }}>
                  💡 Hourly gigs bill per hour worked. Freelancers will quote their rate in this range.
                </p>
              )}
            </div>

            {/* Deadline */}
            <div style={S.fieldGroup}>
              <label style={S.label}>Project Deadline</label>
              <input
                style={S.input}
                type="date"
                min={new Date().toISOString().slice(0, 10)}
                value={form.deadline}
                onChange={e => set('deadline', e.target.value)}
              />
              <p style={S.hint}>Optional — leave blank if flexible</p>
            </div>

            {/* Deliverables */}
            <div style={S.fieldGroup}>
              <label style={S.label}>Deliverables</label>
              {form.deliverables.map((d, i) => (
                <div key={i} style={S.deliverableRow}>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem', minWidth: 20 }}>
                    {i + 1}.
                  </span>
                  <input
                    style={S.deliverableInput}
                    type="text"
                    placeholder={`e.g. Fully responsive homepage design`}
                    value={d}
                    onChange={e => setDeliverable(i, e.target.value)}
                    maxLength={120}
                  />
                  <button
                    className="rem-del"
                    style={S.removeBtn}
                    onClick={() => removeDeliverable(i)}
                    title="Remove"
                  >
                    ×
                  </button>
                </div>
              ))}
              <button
                className="add-del"
                style={S.addBtn}
                onClick={addDeliverable}
                disabled={form.deliverables.length >= 10}
              >
                + Add Deliverable
              </button>
              <p style={S.hint}>List specific items that the freelancer must deliver (max 10)</p>
            </div>
          </div>
        )}

        {/* ── STEP 3: Location & Publish ─────────────────────────── */}
        {step === 3 && (
          <div style={S.card}>
            <div style={{ marginBottom: '1.75rem' }}>
              <h2 style={{ fontSize: '1.2rem', fontWeight: 800, marginBottom: '0.25rem' }}>
                Location & Publish
              </h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                Adding a location helps freelancers near you find this gig first.
              </p>
            </div>

            <div style={{ ...S.row, ...S.fieldGroup }}>
              <div>
                <label style={S.label}>City</label>
                <input
                  style={S.input}
                  type="text"
                  placeholder="e.g. Bengaluru"
                  value={form.location.city}
                  onChange={e => set('location.city', e.target.value)}
                />
              </div>
              <div>
                <label style={S.label}>State</label>
                <input
                  style={S.input}
                  type="text"
                  placeholder="e.g. Karnataka"
                  value={form.location.state}
                  onChange={e => set('location.state', e.target.value)}
                />
              </div>
            </div>

            <p style={S.hint}>Location is optional for remote work.</p>

            {/* Summary card */}
            <div style={{
              marginTop: '2rem',
              background: 'rgba(124,58,237,0.07)',
              border: '1px solid rgba(124,58,237,0.2)',
              borderRadius: 'var(--radius-xl)',
              padding: '1.5rem',
            }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '1rem', color: 'var(--primary-light)' }}>
                📋 Gig Summary
              </h3>
              <div style={{ display: 'grid', gap: '0.6rem' }}>
                {[
                  ['Title',    form.title    || '—'],
                  ['Category', form.category || '—'],
                  ['Budget Type', form.budget.type === 'fixed' ? 'Fixed Price' : 'Hourly Rate'],
                  ['Budget',   form.budget.minAmount && form.budget.maxAmount
                    ? `₹${Number(form.budget.minAmount).toLocaleString()} – ₹${Number(form.budget.maxAmount).toLocaleString()}`
                    : '—'],
                  ['Deadline', form.deadline || 'Flexible'],
                  ['Skills',   form.skills.length ? form.skills.join(', ') : '—'],
                  ['Location', [form.location.city, form.location.state].filter(Boolean).join(', ') || 'Remote / Any'],
                  ['Deliverables', form.deliverables.filter(Boolean).length
                    ? `${form.deliverables.filter(Boolean).length} item(s)`
                    : 'None specified'],
                ].map(([k, v]) => (
                  <div key={k} style={{ display: 'flex', gap: '0.5rem' }}>
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem', minWidth: 120 }}>{k}:</span>
                    <span style={{ color: 'var(--text-primary)', fontSize: '0.85rem', fontWeight: 500 }}>{v}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Navigation */}
        <div style={S.navRow}>
          {step > 1 && (
            <button className="btn-sec" style={S.btnSecondary} onClick={handleBack}>
              ← Back
            </button>
          )}

          {step < 3 ? (
            <button
              className="btn-pri"
              style={S.btnPrimary(false)}
              onClick={handleNext}
            >
              Continue →
            </button>
          ) : (
            <>
              <button
                style={S.btnDraft(loading)}
                onClick={() => handleSubmit(false)}
                disabled={loading}
              >
                {loading ? 'Saving…' : '💾 Save as Draft'}
              </button>
              <button
                className="btn-pri"
                style={S.btnPrimary(loading)}
                onClick={() => handleSubmit(true)}
                disabled={loading}
              >
                {loading ? 'Publishing…' : '🚀 Publish Gig'}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
