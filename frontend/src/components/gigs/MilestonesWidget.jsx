import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Lock, CheckCircle, Clock, AlertTriangle, ArrowRight,
  ExternalLink, Send, AlertCircle, X, ShieldAlert
} from 'lucide-react';
import api from '../../services/api';
import toast from 'react-hot-toast';

export default function MilestonesWidget({ gig, user }) {
  const [milestones, setMilestones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showSubmitModal, setShowSubmitModal] = useState(null); // stores milestone object if active
  const [showFundModal, setShowFundModal] = useState(null); // stores milestone object if active
  const [useWalletBalance, setUseWalletBalance] = useState(false);
  const [clientWallet, setClientWallet] = useState(null);

  // Submit Work Fields
  const [comment, setComment] = useState('');
  const [workLink, setWorkLink] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  // Card Simulator details for direct funding
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');

  const isClient = gig.clientId._id === user?._id || gig.clientId === user?._id;
  const isFreelancer = gig.assignedFreelancerId?._id === user?._id || gig.assignedFreelancerId === user?._id;

  const loadMilestones = async () => {
    try {
      const { data } = await api.get(`/payments/milestones/gig/${gig._id}`);
      setMilestones(data.data.milestones);
    } catch {
      toast.error('Failed to load milestones');
    } finally {
      setLoading(false);
    }
  };

  const loadClientWallet = async () => {
    if (isClient) {
      try {
        const { data } = await api.get('/payments/wallet');
        setClientWallet(data.data.wallet);
      } catch {}
    }
  };

  useEffect(() => {
    if (gig?._id) {
      loadMilestones();
      loadClientWallet();
    }
  }, [gig?._id]);

  const handleFund = async (e) => {
    e.preventDefault();
    if (!useWalletBalance && (cardNumber.replace(/\s/g, '').length !== 16 || expiry.length !== 5 || cvv.length !== 3)) {
      toast.error('Please enter valid card details');
      return;
    }

    setActionLoading(true);
    try {
      const { data } = await api.post(`/payments/milestones/${showFundModal._id}/fund`, {
        useWalletBalance
      });
      toast.success(data.message);
      
      // Update locally
      setMilestones(prev => prev.map(m => m._id === showFundModal._id ? { ...m, status: 'funded', fundedAt: new Date() } : m));
      setShowFundModal(null);
      setCardNumber('');
      setExpiry('');
      setCvv('');
      loadClientWallet(); // refresh client wallet balance
    } catch (err) {
      toast.error(err.response?.data?.error || 'Funding failed');
    } finally {
      setActionLoading(false);
    }
  };

  const handleSubmitWork = async (e) => {
    e.preventDefault();
    if (!comment || comment.trim().length < 10) {
      toast.error('Submission comment must be at least 10 characters');
      return;
    }

    setActionLoading(true);
    try {
      const { data } = await api.post(`/payments/milestones/${showSubmitModal._id}/submit`, {
        comment,
        link: workLink
      });
      toast.success(data.message);
      setMilestones(prev => prev.map(m => m._id === showSubmitModal._id ? data.data.milestone : m));
      setShowSubmitModal(null);
      setComment('');
      setWorkLink('');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Submission failed');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRelease = async (milestoneId) => {
    if (!window.confirm('Are you sure you want to approve this milestone and release payment to the freelancer? This action is irreversible.')) {
      return;
    }

    try {
      const { data } = await api.post(`/payments/milestones/${milestoneId}/release`);
      toast.success(data.message);
      loadMilestones();
      if (data.data.gigCompleted) {
        toast('Gig project marked as completed! Review page unlocked.', { icon: '🎉' });
        // Optionally refresh full gig details in parent page
        setTimeout(() => window.location.reload(), 2000);
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to release payment');
    }
  };

  const handleDispute = async (milestoneId) => {
    if (!window.confirm('Are you sure you want to dispute this milestone? Admin mediation will be requested to review your project history.')) {
      return;
    }

    try {
      const { data } = await api.post(`/payments/milestones/${milestoneId}/dispute`);
      toast.success(data.message);
      setMilestones(prev => prev.map(m => m._id === milestoneId ? { ...m, status: 'disputed' } : m));
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to file dispute');
    }
  };

  const getStatusBadge = (status) => {
    let bg = 'rgba(255,255,255,0.05)';
    let color = '#fff';
    let text = 'Pending';
    let icon = <Clock size={12} />;

    switch (status) {
      case 'pending':
        bg = 'rgba(245,158,11,0.12)';
        color = '#F59E0B';
        text = 'Unfunded';
        icon = <Clock size={12} />;
        break;
      case 'funded':
        bg = 'rgba(6,182,212,0.12)';
        color = '#22D3EE';
        text = 'Escrow Funded';
        icon = <Lock size={12} />;
        break;
      case 'submitted':
        bg = 'rgba(59,130,246,0.12)';
        color = '#60A5FA';
        text = 'Work Submitted';
        icon = <Send size={12} />;
        break;
      case 'released':
        bg = 'rgba(16,185,129,0.12)';
        color = '#34D399';
        text = 'Released';
        icon = <CheckCircle size={12} />;
        break;
      case 'disputed':
        bg = 'rgba(239,68,68,0.12)';
        color = '#F87171';
        text = 'Disputed';
        icon = <ShieldAlert size={12} />;
        break;
    }

    return (
      <span style={{
        display: 'inline-flex', alignItems: 'center', gap: '0.35rem',
        padding: '0.2rem 0.65rem', borderRadius: '6px',
        background: bg, border: `1px solid ${color}30`,
        color: color, fontSize: '0.75rem', fontWeight: 600,
        textTransform: 'capitalize'
      }}>
        {icon} {text}
      </span>
    );
  };

  if (loading) return <div>Loading payment milestones...</div>;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h3 style={{ fontSize: '1rem', color: 'white', fontWeight: 700, margin: 0, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          Project Milestones & Escrow
        </h3>
        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
          {milestones.filter(m => m.status === 'released').length} / {milestones.length} Released
        </span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {milestones.map((milestone, idx) => (
          <div
            key={milestone._id}
            style={{
              background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)',
              borderRadius: '16px', padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.75rem',
              position: 'relative'
            }}
          >
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div>
                <span style={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.4)', fontWeight: 600, display: 'block', marginBottom: '0.15rem' }}>
                  MILESTONE {idx + 1}
                </span>
                <strong style={{ color: 'white', fontSize: '0.95rem' }}>{milestone.title}</strong>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                {getStatusBadge(milestone.status)}
                <span style={{ fontSize: '1.05rem', fontWeight: 800, color: '#34D399' }}>
                  ₹{milestone.amount.toLocaleString()}
                </span>
              </div>
            </div>

            {/* Description */}
            {milestone.description && (
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.82rem', lineHeight: 1.5, margin: 0 }}>
                {milestone.description}
              </p>
            )}

            {/* Work Submission Info */}
            {milestone.status === 'submitted' && milestone.workSubmission && (
              <div style={{
                background: 'rgba(59,130,246,0.05)', border: '1px solid rgba(59,130,246,0.15)',
                borderRadius: '10px', padding: '0.75rem 1rem', fontSize: '0.8rem', display: 'flex', flexDirection: 'column', gap: '0.4rem'
              }}>
                <span style={{ color: '#93C5FD', fontWeight: 600 }}>Freelancer Deliverable Submission:</span>
                <p style={{ margin: 0, color: 'var(--text-secondary)', fontStyle: 'italic' }}>
                  "{milestone.workSubmission.comment}"
                </p>
                {milestone.workSubmission.link && (
                  <a
                    href={milestone.workSubmission.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: '#06B6D4', display: 'inline-flex', alignItems: 'center', gap: '0.25rem', textDecoration: 'none', fontWeight: 500, marginTop: '0.25rem' }}
                  >
                    View Deliverables Link <ExternalLink size={12} />
                  </a>
                )}
              </div>
            )}

            {/* Actions Footer */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', borderTop: '1px solid rgba(255,255,255,0.04)', paddingTop: '0.75rem', marginTop: '0.25rem' }}>
              {/* Client Action: Fund Escrow */}
              {isClient && milestone.status === 'pending' && (
                <button
                  onClick={() => setShowFundModal(milestone)}
                  style={{
                    padding: '0.45rem 1rem', borderRadius: '8px', border: 'none',
                    background: 'linear-gradient(135deg, #06B6D4, #0891B2)', color: 'white',
                    fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer',
                    boxShadow: '0 2px 8px rgba(6,182,212,0.15)'
                  }}
                >
                  🔒 Secure Funds (Escrow)
                </button>
              )}

              {/* Freelancer Action: Submit Work */}
              {isFreelancer && (milestone.status === 'funded' || milestone.status === 'submitted') && (
                <button
                  onClick={() => setShowSubmitModal(milestone)}
                  style={{
                    padding: '0.45rem 1rem', borderRadius: '8px', border: '1px solid rgba(139,92,246,0.3)',
                    background: 'rgba(139,92,246,0.08)', color: '#C084FC',
                    fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer',
                  }}
                >
                  🚀 Submit Deliverables
                </button>
              )}

              {/* Client Action: Approve & Release */}
              {isClient && (milestone.status === 'submitted' || milestone.status === 'funded') && (
                <button
                  onClick={() => handleRelease(milestone._id)}
                  style={{
                    padding: '0.45rem 1rem', borderRadius: '8px', border: 'none',
                    background: 'linear-gradient(135deg, #10B981, #059669)', color: 'white',
                    fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer',
                    boxShadow: '0 2px 8px rgba(16,185,129,0.15)'
                  }}
                >
                  💸 Approve & Release Payment
                </button>
              )}

              {/* Dispute Button (Both) */}
              {(milestone.status === 'funded' || milestone.status === 'submitted') && (
                <button
                  onClick={() => handleDispute(milestone._id)}
                  style={{
                    padding: '0.45rem 0.75rem', borderRadius: '8px', border: '1px solid rgba(239,68,68,0.2)',
                    background: 'rgba(239,68,68,0.04)', color: '#FCA5A5',
                    fontSize: '0.78rem', fontWeight: 500, cursor: 'pointer',
                  }}
                >
                  Dispute
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* ── Fund Milestone Modal ────────────────────────────────── */}
      <AnimatePresence>
        {showFundModal && (
          <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              style={{ background: '#0e0e18', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '24px', padding: '2rem', width: '100%', maxWidth: 440, boxSizing: 'border-box', position: 'relative' }}
            >
              <button onClick={() => setShowFundModal(null)} style={{ position: 'absolute', top: '1.25rem', right: '1.25rem', background: 'none', border: 'none', color: 'rgba(255,255,255,0.4)', cursor: 'pointer' }}>
                <X size={20} />
              </button>

              <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'white', margin: '0 0 1rem 0' }}>
                🔒 Secure Escrow Funds
              </h2>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', margin: '0 0 1.25rem 0', lineHeight: 1.5 }}>
                Deposit funds for milestone: <strong>"{showFundModal.title}"</strong> (amount: <strong>₹{showFundModal.amount.toLocaleString()}</strong>). The money will be held securely in escrow by GigConnect and only released when you approve the deliverables.
              </p>

              <form onSubmit={handleFund} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                {clientWallet && clientWallet.balance >= showFundModal.amount && (
                  <div>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'white', fontSize: '0.85rem', cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={useWalletBalance}
                        onChange={e => setUseWalletBalance(e.target.checked)}
                        style={{ width: 16, height: 16 }}
                      />
                      <span>Use available wallet balance (₹{clientWallet.balance.toLocaleString()})</span>
                    </label>
                  </div>
                )}

                {!useWalletBalance && (
                  <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '16px', padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'rgba(255,255,255,0.6)', textTransform: 'uppercase' }}>Mock Credit Card Payment</span>
                      <span style={{ display: 'flex', gap: '4px', fontSize: '0.72rem', background: 'rgba(6,182,212,0.1)', color: '#22D3EE', padding: '0.15rem 0.4rem', borderRadius: '4px', fontWeight: 600 }}>Secured by Razorpay</span>
                    </div>
                    
                    <input
                      type="text"
                      placeholder="Card Number"
                      value={cardNumber}
                      onChange={e => setCardNumber(e.target.value.replace(/\D/g, '').slice(0, 16))}
                      required
                      style={{ width: '100%', padding: '0.65rem 0.8rem', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.03)', color: 'white', outline: 'none', boxSizing: 'border-box', fontFamily: 'monospace' }}
                    />

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                      <input
                        type="text"
                        placeholder="MM/YY"
                        value={expiry}
                        onChange={e => {
                          let val = e.target.value.replace(/\D/g, '');
                          if (val.length > 2) val = `${val.slice(0, 2)}/${val.slice(2, 4)}`;
                          setExpiry(val.slice(0, 5));
                        }}
                        required
                        style={{ width: '100%', padding: '0.65rem 0.8rem', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.03)', color: 'white', outline: 'none', boxSizing: 'border-box', fontFamily: 'monospace' }}
                      />
                      <input
                        type="password"
                        placeholder="CVV"
                        value={cvv}
                        onChange={e => setCvv(e.target.value.replace(/\D/g, '').slice(0, 3))}
                        required
                        style={{ width: '100%', padding: '0.65rem 0.8rem', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.03)', color: 'white', outline: 'none', boxSizing: 'border-box', fontFamily: 'monospace' }}
                      />
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={actionLoading}
                  style={{
                    padding: '0.85rem', borderRadius: '12px', border: 'none',
                    background: actionLoading ? 'rgba(6,182,212,0.4)' : 'linear-gradient(135deg, #06B6D4, #0891B2)',
                    color: 'white', fontWeight: 700, fontSize: '0.95rem', cursor: actionLoading ? 'not-allowed' : 'pointer',
                    boxShadow: '0 4px 15px rgba(6,182,212,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem'
                  }}
                >
                  {actionLoading ? 'Processing...' : `Fund Escrow: ₹${showFundModal.amount.toLocaleString()}`}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ── Submit Work Modal ───────────────────────────────────── */}
      <AnimatePresence>
        {showSubmitModal && (
          <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              style={{ background: '#0e0e18', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '24px', padding: '2rem', width: '100%', maxWidth: 440, boxSizing: 'border-box', position: 'relative' }}
            >
              <button onClick={() => setShowSubmitModal(null)} style={{ position: 'absolute', top: '1.25rem', right: '1.25rem', background: 'none', border: 'none', color: 'rgba(255,255,255,0.4)', cursor: 'pointer' }}>
                <X size={20} />
              </button>

              <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'white', margin: '0 0 1rem 0' }}>
                🚀 Submit Project Deliverables
              </h2>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', margin: '0 0 1.25rem 0', lineHeight: 1.5 }}>
                Submit work completed for milestone: <strong>"{showSubmitModal.title}"</strong>. The client will be notified to review and release the escrow funds.
              </p>

              <form onSubmit={handleSubmitWork} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <div>
                  <label style={{ display: 'block', color: 'rgba(255,255,255,0.5)', fontSize: '0.75rem', fontWeight: 600, marginBottom: '0.5rem', textTransform: 'uppercase' }}>Written Summary / Message *</label>
                  <textarea
                    placeholder="Describe what you have delivered for this milestone..."
                    value={comment}
                    onChange={e => setComment(e.target.value)}
                    required
                    minLength={10}
                    rows={4}
                    style={{ width: '100%', padding: '0.75rem 0.9rem', borderRadius: '10px', border: '1.5px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.05)', color: 'white', outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit', resize: 'vertical', lineHeight: 1.5 }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', color: 'rgba(255,255,255,0.5)', fontSize: '0.75rem', fontWeight: 600, marginBottom: '0.5rem', textTransform: 'uppercase' }}>Work Link / URL (optional)</label>
                  <input
                    type="url"
                    placeholder="e.g. GitHub link, Figma link, staging URL"
                    value={workLink}
                    onChange={e => setWorkLink(e.target.value)}
                    style={{ width: '100%', padding: '0.75rem 0.9rem', borderRadius: '10px', border: '1.5px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.05)', color: 'white', outline: 'none', boxSizing: 'border-box' }}
                  />
                </div>

                <button
                  type="submit"
                  disabled={actionLoading}
                  style={{
                    padding: '0.85rem', borderRadius: '12px', border: 'none',
                    background: actionLoading ? 'rgba(139,92,246,0.4)' : 'linear-gradient(135deg, #8B5CF6, #7C3AED)',
                    color: 'white', fontWeight: 700, fontSize: '0.95rem', cursor: actionLoading ? 'not-allowed' : 'pointer',
                    boxShadow: '0 4px 15px rgba(139,92,246,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem'
                  }}
                >
                  {actionLoading ? 'Submitting...' : 'Send Work to Client'}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
