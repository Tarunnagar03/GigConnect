import { useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { User, Mail, Lock, Briefcase, Zap, ArrowRight, Check } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Input from '../../components/ui/Input';
import toast from 'react-hot-toast';

const CATEGORIES = [
  { id: 'Technology',        icon: '💻', label: 'Technology' },
  { id: 'Electrical',        icon: '⚡', label: 'Electrical' },
  { id: 'Mechanical',        icon: '🔧', label: 'Mechanical' },
  { id: 'Photography',       icon: '📸', label: 'Photography' },
  { id: 'Design',            icon: '🎨', label: 'Design' },
  { id: 'Writing',           icon: '📝', label: 'Writing' },
  { id: 'Education',         icon: '📚', label: 'Education' },
  { id: 'Civil',             icon: '🏗️', label: 'Civil / Construction' },
  { id: 'Business',          icon: '💼', label: 'Business' },
  { id: 'Creative Arts',     icon: '🎵', label: 'Creative Arts' },
];

const Register = () => {
  const { register } = useAuth();
  const navigate     = useNavigate();

  const [step,     setStep]     = useState(1); // 1=role, 2=details, 3=category(freelancer only)
  const [role,     setRole]     = useState('');
  const [category, setCategory] = useState('');
  const [loading,  setLoading]  = useState(false);
  const [errors,   setErrors]   = useState({});
  const [formData, setFormData] = useState({ name: '', email: '', password: '', confirmPassword: '' });

  // Refs for Enter-key focus chaining
  const emailRef           = useRef(null);
  const passwordRef        = useRef(null);
  const confirmPasswordRef = useRef(null);
  const submitRef          = useRef(null);

  // Move focus to next field or trigger submit on Enter
  const handleFieldEnter = (e, nextRef) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (nextRef?.current) {
        nextRef.current.focus();
      } else {
        submitRef.current?.click();
      }
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(p => ({ ...p, [name]: value }));
    if (errors[name]) setErrors(p => ({ ...p, [name]: '' }));
  };

  const validate = () => {
    const e = {};
    if (!formData.name || formData.name.trim().length < 2)       e.name     = 'Name must be at least 2 characters';
    if (!formData.email || !/\S+@\S+\.\S+/.test(formData.email)) e.email    = 'Enter a valid email';
    if (!formData.password || formData.password.length < 8)       e.password = 'Minimum 8 characters';
    if (formData.password !== formData.confirmPassword)            e.confirmPassword = 'Passwords do not match';
    return e;
  };

  const handleSubmit = async () => {
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) { setErrors(validationErrors); return; }

    setLoading(true);
    try {
      const user = await register({
        name: formData.name.trim(),
        email: formData.email,
        password: formData.password,
        role,
        ...(role === 'freelancer' && category && { category }),
      });
      toast.success(`Account created! Welcome, ${user.name.split(' ')[0]}! 🎉`);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const msg = err.response?.data?.error || 'Registration failed.';
      toast.error(msg);
      setErrors({ general: msg });
      setStep(2);
    } finally {
      setLoading(false);
    }
  };

  const stepVariants = {
    enter:  { opacity: 0, x: 30 },
    center: { opacity: 1, x: 0 },
    exit:   { opacity: 0, x: -30 },
  };

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'var(--bg-base)', fontFamily: 'var(--font-sans)', padding: '2rem',
      position: 'relative', overflow: 'hidden',
    }}>
      {/* Background orbs */}
      <div style={{
        position: 'fixed', top: '-20%', right: '-10%', width: '600px', height: '600px',
        borderRadius: '50%', background: 'radial-gradient(circle, rgba(124,58,237,0.1) 0%, transparent 70%)',
        pointerEvents: 'none',
      }} />
      <div style={{
        position: 'fixed', bottom: '-20%', left: '-10%', width: '500px', height: '500px',
        borderRadius: '50%', background: 'radial-gradient(circle, rgba(6,182,212,0.08) 0%, transparent 70%)',
        pointerEvents: 'none',
      }} />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        style={{
          width: '100%', maxWidth: 520, position: 'relative', zIndex: 1,
          background: 'rgba(255,255,255,0.03)', backdropFilter: 'blur(20px)',
          border: '1px solid rgba(255,255,255,0.08)', borderRadius: '24px', padding: '2.5rem',
        }}
      >
        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '2rem' }}>
          <div style={{
            width: 40, height: 40, borderRadius: '10px',
            background: 'linear-gradient(135deg, #7C3AED, #06B6D4)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Zap size={20} color="white" />
          </div>
          <span style={{ fontSize: '1.3rem', fontWeight: 800, color: 'white', fontFamily: 'var(--font-display)' }}>
            GigConnect
          </span>
        </div>

        {/* Progress bar */}
        <div style={{ marginBottom: '2rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
            <span style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
              Step {step} of {role === 'freelancer' ? 3 : 2}
            </span>
            <span style={{ color: '#8B5CF6', fontSize: '0.8rem', fontWeight: 600 }}>
              {step === 1 ? 'Choose Role' : step === 2 ? 'Your Details' : 'Your Category'}
            </span>
          </div>
          <div style={{ height: 4, background: 'rgba(255,255,255,0.08)', borderRadius: 999 }}>
            <motion.div
              animate={{ width: `${(step / (role === 'freelancer' ? 3 : 2)) * 100}%` }}
              style={{ height: '100%', background: 'linear-gradient(90deg, #7C3AED, #06B6D4)', borderRadius: 999 }}
            />
          </div>
        </div>

        <AnimatePresence mode="wait">
          {/* ── STEP 1: Choose Role ── */}
          {step === 1 && (
            <motion.div key="step1" variants={stepVariants} initial="enter" animate="center" exit="exit">
              <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: 'white', marginBottom: '0.5rem' }}>
                Create your account
              </h1>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem', fontSize: '0.9rem' }}>
                How will you be using GigConnect?
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '2rem' }}>
                {[
                  { value: 'client', icon: <Briefcase size={28} />, title: 'I\'m a Client', desc: 'I want to hire freelancers for my projects' },
                  { value: 'freelancer', icon: <User size={28} />, title: 'I\'m a Freelancer', desc: 'I want to find work and offer my services' },
                ].map((opt) => (
                  <motion.button
                    key={opt.value}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setRole(opt.value)}
                    style={{
                      padding: '1.5rem', borderRadius: '16px', border: '2px solid',
                      borderColor: role === opt.value ? '#7C3AED' : 'rgba(255,255,255,0.08)',
                      background: role === opt.value ? 'rgba(124,58,237,0.1)' : 'rgba(255,255,255,0.03)',
                      cursor: 'pointer', textAlign: 'center', transition: 'all 0.2s',
                      position: 'relative',
                    }}
                  >
                    {role === opt.value && (
                      <div style={{
                        position: 'absolute', top: 10, right: 10, width: 20, height: 20,
                        borderRadius: '50%', background: '#7C3AED',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                      }}>
                        <Check size={12} color="white" />
                      </div>
                    )}
                    <div style={{
                      color: role === opt.value ? '#8B5CF6' : 'rgba(255,255,255,0.5)',
                      marginBottom: '0.75rem', display: 'flex', justifyContent: 'center',
                    }}>{opt.icon}</div>
                    <div style={{ color: 'white', fontWeight: 700, marginBottom: '0.4rem', fontSize: '0.95rem' }}>{opt.title}</div>
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.78rem', lineHeight: 1.4 }}>{opt.desc}</div>
                  </motion.button>
                ))}
              </div>

              <button
                onClick={() => role && setStep(2)}
                disabled={!role}
                style={{
                  width: '100%', padding: '0.875rem',
                  background: role ? 'linear-gradient(135deg, #7C3AED, #6D28D9)' : 'rgba(255,255,255,0.05)',
                  color: role ? 'white' : 'rgba(255,255,255,0.3)',
                  borderRadius: '12px', border: 'none', fontSize: '0.95rem', fontWeight: 600,
                  cursor: role ? 'pointer' : 'not-allowed', fontFamily: 'var(--font-sans)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem',
                  boxShadow: role ? '0 4px 20px rgba(124,58,237,0.3)' : 'none',
                  transition: 'all 0.2s',
                }}
              >
                Continue <ArrowRight size={18} />
              </button>
            </motion.div>
          )}

          {/* ── STEP 2: Details ── */}
          {step === 2 && (
            <motion.div key="step2" variants={stepVariants} initial="enter" animate="center" exit="exit">
              <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: 'white', marginBottom: '0.5rem' }}>
                Your details
              </h1>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem', fontSize: '0.9rem' }}>
                Fill in your information to get started
              </p>

              {errors.general && (
                <div style={{
                  background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)',
                  borderRadius: '12px', padding: '0.875rem', color: '#FCA5A5',
                  fontSize: '0.875rem', marginBottom: '1.5rem',
                }}>
                  {errors.general}
                </div>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', marginBottom: '1.5rem' }}>
                <Input label="Full Name" name="name" type="text" placeholder="John Doe"
                  value={formData.name} onChange={handleChange} error={errors.name}
                  icon={<User size={16} />} required
                  onKeyDown={(e) => handleFieldEnter(e, emailRef)} />
                <Input label="Email Address" name="email" type="email" placeholder="you@example.com"
                  value={formData.email} onChange={handleChange} error={errors.email}
                  icon={<Mail size={16} />} required inputRef={emailRef}
                  onKeyDown={(e) => handleFieldEnter(e, passwordRef)} />
                <Input label="Password" name="password" type="password" placeholder="Min. 8 characters"
                  value={formData.password} onChange={handleChange} error={errors.password}
                  icon={<Lock size={16} />} required inputRef={passwordRef}
                  onKeyDown={(e) => handleFieldEnter(e, confirmPasswordRef)} />
                <Input label="Confirm Password" name="confirmPassword" type="password" placeholder="Repeat your password"
                  value={formData.confirmPassword} onChange={handleChange} error={errors.confirmPassword}
                  icon={<Lock size={16} />} required inputRef={confirmPasswordRef}
                  onKeyDown={(e) => handleFieldEnter(e, null)} />
              </div>

              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <button onClick={() => setStep(1)} style={{
                  flex: 1, padding: '0.875rem', borderRadius: '12px',
                  border: '1px solid rgba(255,255,255,0.1)', background: 'transparent',
                  color: 'rgba(255,255,255,0.6)', cursor: 'pointer', fontFamily: 'var(--font-sans)',
                  fontSize: '0.9rem', fontWeight: 500,
                }}>← Back</button>

                <button
                  ref={submitRef}
                  onClick={() => {
                    const errs = validate();
                    if (Object.keys(errs).length > 0) { setErrors(errs); return; }
                    role === 'freelancer' ? setStep(3) : handleSubmit();
                  }}
                  disabled={loading}
                  style={{
                    flex: 2, padding: '0.875rem', borderRadius: '12px', border: 'none',
                    background: 'linear-gradient(135deg, #7C3AED, #6D28D9)', color: 'white',
                    fontSize: '0.95rem', fontWeight: 600, cursor: loading ? 'not-allowed' : 'pointer',
                    fontFamily: 'var(--font-sans)', display: 'flex', alignItems: 'center',
                    justifyContent: 'center', gap: '0.5rem',
                    boxShadow: '0 4px 20px rgba(124,58,237,0.3)',
                  }}
                >
                  {loading ? 'Creating…' : role === 'freelancer' ? (<>Next <ArrowRight size={18} /></>) : (<>Create Account <ArrowRight size={18} /></>)}
                </button>
              </div>
            </motion.div>
          )}

          {/* ── STEP 3: Category (Freelancer only) ── */}
          {step === 3 && (
            <motion.div key="step3" variants={stepVariants} initial="enter" animate="center" exit="exit">
              <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: 'white', marginBottom: '0.5rem' }}>
                Your expertise
              </h1>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', fontSize: '0.9rem' }}>
                Select your primary category — you can always add more later
              </p>

              <div style={{
                display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)',
                gap: '0.6rem', marginBottom: '1.5rem',
              }}>
                {CATEGORIES.map((cat) => (
                  <motion.button
                    key={cat.id}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => setCategory(cat.id)}
                    style={{
                      padding: '0.75rem', borderRadius: '12px', border: '1.5px solid',
                      borderColor: category === cat.id ? '#7C3AED' : 'rgba(255,255,255,0.08)',
                      background: category === cat.id ? 'rgba(124,58,237,0.12)' : 'rgba(255,255,255,0.03)',
                      cursor: 'pointer', textAlign: 'left', display: 'flex', alignItems: 'center',
                      gap: '0.6rem', transition: 'all 0.15s',
                    }}
                  >
                    <span style={{ fontSize: '1.2rem' }}>{cat.icon}</span>
                    <span style={{
                      color: category === cat.id ? '#A78BFA' : 'rgba(255,255,255,0.7)',
                      fontSize: '0.8rem', fontWeight: category === cat.id ? 600 : 400,
                    }}>{cat.label}</span>
                  </motion.button>
                ))}
              </div>

              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <button onClick={() => setStep(2)} style={{
                  flex: 1, padding: '0.875rem', borderRadius: '12px',
                  border: '1px solid rgba(255,255,255,0.1)', background: 'transparent',
                  color: 'rgba(255,255,255,0.6)', cursor: 'pointer', fontFamily: 'var(--font-sans)',
                  fontSize: '0.9rem', fontWeight: 500,
                }}>← Back</button>

                <button
                  onClick={handleSubmit}
                  disabled={loading}
                  style={{
                    flex: 2, padding: '0.875rem', borderRadius: '12px', border: 'none',
                    background: 'linear-gradient(135deg, #7C3AED, #6D28D9)', color: 'white',
                    fontSize: '0.95rem', fontWeight: 600, cursor: loading ? 'not-allowed' : 'pointer',
                    fontFamily: 'var(--font-sans)', display: 'flex', alignItems: 'center',
                    justifyContent: 'center', gap: '0.5rem',
                    boxShadow: '0 4px 20px rgba(124,58,237,0.3)',
                  }}
                >
                  {loading ? 'Creating…' : (<>Create Account 🎉</>)}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Login link */}
        <p style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '1.5rem' }}>
          Already have an account?{' '}
          <Link to="/login" style={{ color: '#8B5CF6', fontWeight: 600 }}>Sign in →</Link>
        </p>
      </motion.div>
    </div>
  );
};

export default Register;
