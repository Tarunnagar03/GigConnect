import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { getGig, hireFreelancer } from '../../services/gigService';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { Star, Clock, DollarSign, Calendar, MapPin, X, Check, Eye, MessageSquare } from 'lucide-react';
import Navbar from '../../components/layout/Navbar';
import MilestonesWidget from '../../components/gigs/MilestonesWidget';

const STATUS_STYLE = {
  active:      { bg: 'rgba(16,185,129,0.12)', border: 'rgba(16,185,129,0.3)',  color: '#34D399', label: '✅ Active — Accepting Applications' },
  draft:       { bg: 'rgba(245,158,11,0.12)', border: 'rgba(245,158,11,0.3)',  color: '#FCD34D', label: '📝 Draft' },
  in_progress: { bg: 'rgba(59,130,246,0.12)', border: 'rgba(59,130,246,0.3)',  color: '#93C5FD', label: '🔄 In Progress — Work Started' },
  completed:   { bg: 'rgba(124,58,237,0.12)', border: 'rgba(124,58,237,0.3)',  color: '#A78BFA', label: '🏆 Completed' },
  cancelled:   { bg: 'rgba(239,68,68,0.10)',  border: 'rgba(239,68,68,0.25)',  color: '#FCA5A5', label: '❌ Cancelled' },
};

const fmtBudget = (budget) => {
  if (!budget) return '—';
  const sym = budget.currency === 'INR' ? '₹' : '$';
  const suffix = budget.type === 'hourly' ? '/hr' : '';
  if (budget.minAmount === budget.maxAmount)
    return `${sym}${Number(budget.maxAmount).toLocaleString()}${suffix}`;
  return `${sym}${Number(budget.minAmount).toLocaleString()} – ${sym}${Number(budget.maxAmount).toLocaleString()}${suffix}`;
};

const fmtDate = (d) => d
  ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
  : 'Flexible';

export default function GigDetail() {
  const { id }    = useParams();
  const navigate  = useNavigate();
  const { user }  = useAuth();

  const [gig,     setGig]     = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');

  // Phase 2: Bids & Proposals states
  const [proposals, setProposals] = useState([]);
  const [hasApplied, setHasApplied] = useState(false);
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [coverLetter, setCoverLetter] = useState('');
  const [bidAmount, setBidAmount] = useState('');
  const [estimatedDuration, setEstimatedDuration] = useState('1-2 weeks');
  const [submittingApply, setSubmittingApply] = useState(false);

  // Phase 6: Milestone configuration states
  const [showMilestonesModal, setShowMilestonesModal] = useState(false);
  const [selectedProposal, setSelectedProposal] = useState(null);
  const [milestonesInput, setMilestonesInput] = useState([]);

  const handleOpenMilestonesModal = (proposal) => {
    setSelectedProposal(proposal);
    setMilestonesInput([
      {
        title: 'Milestone 1 - Initial Deliverable',
        description: 'First phase description & deliverables',
        amount: proposal.bidAmount,
        dueDate: ''
      }
    ]);
    setShowMilestonesModal(true);
  };

  const handleAddMilestoneInput = () => {
    const totalAmount = milestonesInput.reduce((sum, m) => sum + Number(m.amount || 0), 0);
    const remaining = Math.max(0, (selectedProposal?.bidAmount || 0) - totalAmount);
    setMilestonesInput([
      ...milestonesInput,
      {
        title: `Milestone ${milestonesInput.length + 1}`,
        description: '',
        amount: remaining || '',
        dueDate: ''
      }
    ]);
  };

  const handleRemoveMilestoneInput = (index) => {
    if (milestonesInput.length === 1) return;
    setMilestonesInput(milestonesInput.filter((_, i) => i !== index));
  };

  const handleMilestoneInputChange = (index, field, value) => {
    const nextList = [...milestonesInput];
    nextList[index] = {
      ...nextList[index],
      [field]: value
    };
    setMilestonesInput(nextList);
  };

  const handleConfirmHire = async () => {
    if (!selectedProposal) return;
    const totalAmount = milestonesInput.reduce((sum, m) => sum + Number(m.amount || 0), 0);
    if (totalAmount !== selectedProposal.bidAmount) {
      toast.error(`Total milestone amount (₹${totalAmount}) must match the proposal bid amount (₹${selectedProposal.bidAmount})`);
      return;
    }

    // Validate inputs
    for (let i = 0; i < milestonesInput.length; i++) {
      const m = milestonesInput[i];
      if (!m.title || !m.title.trim()) {
        toast.error(`Please provide a title for Milestone ${i + 1}`);
        return;
      }
      if (!m.amount || Number(m.amount) <= 0) {
        toast.error(`Please provide a valid amount for Milestone ${i + 1}`);
        return;
      }
    }

    setSubmittingApply(true);
    try {
      console.log('Accepting proposal with custom milestones:', milestonesInput);
      await api.put(`/applications/${selectedProposal._id}/status`, {
        status: 'accepted',
        milestones: milestonesInput.map(m => ({
          title: m.title.trim(),
          description: m.description ? m.description.trim() : '',
          amount: Number(m.amount),
          dueDate: m.dueDate || null,
        }))
      });
      
      toast.success('Proposal accepted & freelancer hired! 🎉');
      setShowMilestonesModal(false);
      
      // Refresh gig details and proposals
      const res = await getGig(id);
      setGig(res.data.gig);
      const propsRes = await api.get(`/applications/gig/${id}`);
      setProposals(propsRes.data.applications || []);
    } catch (err) {
      console.error('Error accepting proposal', err);
      toast.error(err.response?.data?.error || 'Failed to accept proposal');
    } finally {
      setSubmittingApply(false);
    }
  };

  const handleMessageFreelancer = async (gigId, freelancerId) => {
    try {
      const { data } = await api.post('/chat/conversations', { gigId, targetUserId: freelancerId });
      navigate(`/messages/${data.data.conversation._id}`);
    } catch (err) {
      toast.error('Failed to start conversation');
    }
  };

  const client = gig?.clientId;
  const isOwner = user && client && user._id === (client._id || client);
  const hiredId = gig?.assignedFreelancerId?._id || gig?.assignedFreelancerId;
  const isHiredFreelancer = user && hiredId && user._id === hiredId;

  // Fetch proposals (if Client owner) or application check (if Freelancer)
  const fetchStatusAndProposals = useCallback(async () => {
    if (!user) return;
    try {
      if (user.role === 'freelancer') {
        const { data } = await api.get('/applications/mine');
        const list = data.data.applications || [];
        setHasApplied(list.some(app => app.gigId?._id === id));
      } else if (user.role === 'client' && isOwner) {
        const { data } = await api.get(`/applications/gig/${id}`);
        setProposals(data.data.applications || []);
      }
    } catch (err) {
      console.error('Failed to fetch status/proposals', err);
    }
  }, [id, user, isOwner]);

  useEffect(() => {
    (async () => {
      try {
        const res = await getGig(id);
        setGig(res.data.gig);
        // Pre-fill bid amount with the gig's max budget amount
        if (res.data.gig?.budget?.maxAmount) {
          setBidAmount(res.data.gig.budget.maxAmount);
        }
      } catch {
        setError('This gig could not be found or is no longer available.');
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  useEffect(() => {
    if (gig) {
      fetchStatusAndProposals();
    }
  }, [gig, fetchStatusAndProposals]);

  const handleSubmitApply = async () => {
    if (!coverLetter || coverLetter.trim().length < 30) {
      toast.error('Cover letter must be at least 30 characters');
      return;
    }
    if (!bidAmount || Number(bidAmount) < 1) {
      toast.error('Please enter a valid bid amount');
      return;
    }

    setSubmittingApply(true);
    try {
      await api.post(`/applications/gig/${id}`, {
        coverLetter: coverLetter.trim(),
        bidAmount: Number(bidAmount),
        estimatedDuration,
      });
      toast.success('Proposal submitted successfully! 🚀');
      setHasApplied(true);
      setShowApplyModal(false);
      // Refresh gig details to show updated application counter
      const res = await getGig(id);
      setGig(res.data.gig);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to submit proposal');
    } finally {
      setSubmittingApply(false);
    }
  };

  const handleProposalStatus = async (proposalId, status) => {
    const confirmMsg = status === 'accepted'
      ? 'Are you sure you want to accept this proposal? This will hire this freelancer and mark all other proposals as declined.'
      : 'Are you sure you want to decline this proposal?';
    
    if (!window.confirm(confirmMsg)) return;

    try {
      console.log('Attempting to update proposal', proposalId, 'to', status);
      const response = await api.put(`/applications/${proposalId}/status`, { status });
      console.log('API response', response);
      toast.success(`Proposal ${status === 'accepted' ? 'accepted' : 'declined'}!`);
      // If accepted, call hireFreelancer service
      if (status === 'accepted') {
        // find freelancer ID from proposals list
        const acceptedProposal = proposals.find(p => p._id === proposalId);
        const freelancerId = acceptedProposal?.freelancerId?._id || acceptedProposal?.freelancerId;
        if (freelancerId) {
          await hireFreelancer(id, freelancerId);
          toast.success('Freelancer hired successfully');
        }
      }
      // Refresh gig details and proposal list
      const res = await getGig(id);
      setGig(res.data.gig);
      const propsRes = await api.get(`/applications/gig/${id}`);
      setProposals(propsRes.data.applications || []);
    } catch (err) {
      console.error('Error updating proposal status', err);
      toast.error(err.response?.data?.error || 'Failed to update proposal status');
    }
  };

  if (loading) return (
    <div style={{
      minHeight: '100vh', background: 'var(--bg-base)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>
      <div style={{
        width: 44, height: 44,
        border: '3px solid rgba(124,58,237,0.2)',
        borderTop: '3px solid var(--primary)',
        borderRadius: '50%',
        animation: 'spin 0.8s linear infinite',
      }} />
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );

  if (error || !gig) return (
    <div style={{
      minHeight: '100vh', background: 'var(--bg-base)',
      display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      fontFamily: 'var(--font-sans)', color: 'var(--text-primary)',
      textAlign: 'center', padding: '2rem',
    }}>
      <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🔍</div>
      <h1 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '0.5rem' }}>Gig Not Found</h1>
      <p style={{ color: 'var(--text-muted)', marginBottom: '2rem' }}>
        {error || 'This gig may have been removed or is no longer active.'}
      </p>
      <button
        onClick={() => navigate(-1)}
        style={{
          padding: '0.75rem 2rem', borderRadius: 'var(--radius-xl)',
          background: 'linear-gradient(135deg,var(--primary),var(--accent))',
          border: 'none', color: 'white', cursor: 'pointer',
          fontFamily: 'var(--font-sans)', fontWeight: 700,
        }}
      >
        ← Go Back
      </button>
    </div>
  );

  const statusInfo = STATUS_STYLE[gig.status] || STATUS_STYLE.active;
  const isFreelancer = user?.role === 'freelancer';

  return (
    <>
      <div style={{
        minHeight: '100vh', background: 'var(--bg-base)',
        fontFamily: 'var(--font-sans)', color: 'var(--text-primary)',
      }}>
      <style>{`
        @keyframes fadeIn { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:translateY(0); } }
        @keyframes spin    { to { transform: rotate(360deg); } }
        .apply-btn:hover { transform: translateY(-2px); box-shadow: 0 8px 24px var(--primary-glow) !important; }
        .back-btn:hover  { background: var(--bg-elevated) !important; }
        .skill-tag { transition: all 0.2s; }
        .skill-tag:hover { background: rgba(124,58,237,0.25) !important; }
      `}</style>

      <Navbar />

      {/* Back button below Navbar */}
      <div style={{ maxWidth: 900, margin: '0 auto', padding: '0.75rem 1.5rem' }}>
        <button
          className="back-btn"
          onClick={() => navigate(-1)}
          style={{
            padding: '0.4rem 1rem', borderRadius: 'var(--radius-lg)',
            border: '1px solid var(--border)', background: 'transparent',
            color: 'var(--text-secondary)', cursor: 'pointer',
            fontFamily: 'var(--font-sans)', fontSize: '0.85rem',
            transition: 'all 0.2s',
          }}
        >
          ← Back
        </button>
      </div>

      {/* Hero banner */}
      <div style={{
        background: 'linear-gradient(180deg, rgba(124,58,237,0.08) 0%, transparent 100%)',
        borderBottom: '1px solid var(--border)',
        padding: '3rem 1.5rem 2.5rem',
      }}>
        <div style={{ maxWidth: 900, margin: '0 auto', animation: 'fadeIn 0.5s ease' }}>
          {/* Status badge */}
          <div style={{
            display: 'inline-flex', alignItems: 'center',
            padding: '0.3rem 0.9rem', borderRadius: 'var(--radius-full)',
            background: statusInfo.bg, border: `1px solid ${statusInfo.border}`,
            color: statusInfo.color, fontSize: '0.8rem', fontWeight: 700,
            marginBottom: '1.25rem',
          }}>
            {statusInfo.label}
          </div>

          {/* Title */}
          <h1 style={{
            fontSize: 'clamp(1.6rem, 4vw, 2.4rem)',
            fontWeight: 900, lineHeight: 1.2,
            marginBottom: '1rem',
            background: 'linear-gradient(135deg, #fff 60%, var(--primary-light))',
            WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
          }}>
            {gig.title}
          </h1>

          {/* Meta row */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.5rem', alignItems: 'center' }}>
            {[
              { icon: '🏷️', label: gig.category },
              { icon: '💰', label: fmtBudget(gig.budget) },
              {
                icon: '⏱️',
                label: gig.budget?.type === 'hourly' ? 'Hourly Rate' : 'Fixed Price',
              },
              { icon: '📅', label: `Due: ${fmtDate(gig.deadline)}` },
              ...(gig.location?.city ? [{ icon: '📍', label: `${gig.location.city}${gig.location.state ? ', ' + gig.location.state : ''}` }] : []),
              { icon: '👁️', label: `${gig.viewCount || 0} views` },
            ].map((m, i) => (
              <div key={i} style={{
                display: 'flex', alignItems: 'center', gap: '0.4rem',
                fontSize: '0.9rem', color: 'var(--text-secondary)',
              }}>
                <span>{m.icon}</span>
                <span>{m.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Body */}
      <div style={{
        maxWidth: 900, margin: '0 auto',
        padding: '2.5rem 1.5rem',
        display: 'grid',
        gridTemplateColumns: '1fr 320px',
        gap: '2rem',
        animation: 'fadeIn 0.5s ease 0.1s both',
      }}>
        {/* Left column — main content */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>

          {/* Description */}
          <section style={{
            background: 'var(--bg-surface)', border: '1px solid var(--border)',
            borderRadius: 'var(--radius-2xl)', padding: '2rem',
          }}>
            <h2 style={{ fontSize: '1.15rem', fontWeight: 800, marginBottom: '1.25rem' }}>
              📄 Project Description
            </h2>
            <p style={{
              color: 'var(--text-secondary)', lineHeight: 1.8,
              fontSize: '0.95rem', whiteSpace: 'pre-wrap',
            }}>
              {gig.description}
            </p>
          </section>

          {/* Deliverables */}
          {gig.deliverables?.length > 0 && (
            <section style={{
              background: 'var(--bg-surface)', border: '1px solid var(--border)',
              borderRadius: 'var(--radius-2xl)', padding: '2rem',
            }}>
              <h2 style={{ fontSize: '1.15rem', fontWeight: 800, marginBottom: '1.25rem' }}>
                ✅ Deliverables
              </h2>
              <ul style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {gig.deliverables.filter(Boolean).map((d, i) => (
                  <li key={i} style={{
                    display: 'flex', alignItems: 'flex-start', gap: '0.75rem',
                    padding: '0.75rem 1rem',
                    background: 'var(--bg-elevated)',
                    borderRadius: 'var(--radius-lg)',
                    fontSize: '0.9rem', color: 'var(--text-secondary)',
                  }}>
                    <span style={{
                      width: 22, height: 22, borderRadius: '50%',
                      background: 'rgba(16,185,129,0.15)',
                      border: '1px solid rgba(16,185,129,0.3)',
                      color: '#34D399', display: 'flex',
                      alignItems: 'center', justifyContent: 'center',
                      fontSize: '0.75rem', fontWeight: 700, flexShrink: 0,
                    }}>{i + 1}</span>
                    {d}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Skills required */}
          {gig.skills?.length > 0 && (
            <section style={{
              background: 'var(--bg-surface)', border: '1px solid var(--border)',
              borderRadius: 'var(--radius-2xl)', padding: '2rem',
            }}>
              <h2 style={{ fontSize: '1.15rem', fontWeight: 800, marginBottom: '1.25rem' }}>
                🛠️ Skills Required
              </h2>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
                {gig.skills.map(s => (
                  <span
                    key={s}
                    className="skill-tag"
                    style={{
                      padding: '0.4rem 1rem', borderRadius: 'var(--radius-full)',
                      background: 'rgba(124,58,237,0.12)',
                      border: '1px solid rgba(124,58,237,0.25)',
                      fontSize: '0.875rem', fontWeight: 600,
                      color: 'var(--primary-light)',
                    }}
                  >
                    {s}
                  </span>
                ))}
              </div>
            </section>
          )}

          {/* Milestones & Payment Escrow Widget */}
          {(gig.status === 'in_progress' || gig.status === 'completed') && (
            <section style={{
              background: 'var(--bg-surface)', border: '1px solid var(--border)',
              borderRadius: 'var(--radius-2xl)', padding: '2rem',
            }}>
              <MilestonesWidget gig={gig} user={user} />
            </section>
          )}

          {/* Client Owner: Proposals Received */}
          {isOwner && (
            <section style={{
              background: 'var(--bg-surface)', border: '1px solid var(--border)',
              borderRadius: 'var(--radius-2xl)', padding: '2rem',
              marginTop: '0.2rem',
            }}>
              <h2 style={{ fontSize: '1.2rem', fontWeight: 800, marginBottom: '1.5rem', color: 'white', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span>📋 Proposals Received</span>
                <span style={{ fontSize: '0.8rem', background: '#7C3AED', color: 'white', padding: '0.2rem 0.6rem', borderRadius: '999px' }}>
                  {proposals.length}
                </span>
              </h2>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                {proposals.map(proposal => {
                  const freelancer = proposal.freelancerId || {};
                  return (
                    <div key={proposal._id} style={{
                      background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)',
                      borderRadius: '16px', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem',
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
                        <Link to={`/profile/${freelancer._id}`} style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', textDecoration: 'none', color: 'inherit' }}>
                          {freelancer.avatar ? (
                            <img src={freelancer.avatar} alt="" style={{ width: 40, height: 40, borderRadius: '50%', objectFit: 'cover' }} />
                          ) : (
                            <div style={{
                              width: 40, height: 40, borderRadius: '50%', background: '#7C3AED',
                              display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 700,
                            }}>
                              {freelancer.name?.charAt(0)?.toUpperCase()}
                            </div>
                          )}
                          <div>
                            <div style={{ fontWeight: 700, color: 'white' }}>{freelancer.name}</div>
                            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                              {freelancer.rating?.count >= 3 ? (
                                <>⭐ {freelancer.rating.average.toFixed(1)} ({freelancer.rating.count} reviews)</>
                              ) : (
                                <span style={{
                                  color: '#8B5CF6', background: 'rgba(139,92,246,0.1)',
                                  padding: '0.1rem 0.4rem', borderRadius: '4px', fontWeight: 600, fontSize: '0.7rem'
                                }}>New Freelancer</span>
                              )}
                            </div>
                          </div>
                        </Link>

                        <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                          Bid: <strong style={{ color: '#34D399' }}>₹{proposal.bidAmount.toLocaleString()}</strong> in <strong>{proposal.estimatedDuration}</strong>
                        </div>
                      </div>

                      <p style={{
                        color: 'var(--text-secondary)', fontSize: '0.88rem', lineHeight: 1.6, margin: 0,
                        whiteSpace: 'pre-wrap', background: 'rgba(255,255,255,0.01)', padding: '1rem', borderRadius: '10px',
                        border: '1px solid rgba(255,255,255,0.03)',
                      }}>
                        {proposal.coverLetter}
                      </p>

                      {proposal.status === 'pending' || proposal.status === 'in_review' ? (
                        <div style={{ display: 'flex', gap: '0.75rem', alignSelf: 'flex-end' }}>
                          <button
                            onClick={() => handleProposalStatus(proposal._id, 'rejected')}
                            style={{
                              padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid rgba(239,68,68,0.2)',
                              background: 'rgba(239,68,68,0.05)', color: '#F87171', cursor: 'pointer', fontSize: '0.8rem',
                            }}
                          >
                            Decline
                          </button>
                          <button
                            onClick={() => handleOpenMilestonesModal(proposal)}
                            style={{
                              padding: '0.5rem 1.25rem', borderRadius: '8px', border: 'none',
                              background: 'linear-gradient(135deg, #10B981, #059669)', color: 'white', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600,
                              boxShadow: '0 2px 10px rgba(16,185,129,0.2)',
                            }}
                          >
                            Accept & Hire
                          </button>
                          <button
                            onClick={() => handleMessageFreelancer(gig._id, proposal.freelancerId._id)}
                            style={{
                              padding: '0.5rem 1.25rem', borderRadius: '8px', border: '1px solid var(--primary)',
                              background: 'transparent', color: 'var(--primary-light)', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600,
                              display: 'flex', alignItems: 'center', gap: '0.4rem',
                            }}
                          >
                            <MessageSquare size={14} /> Message
                          </button>
                        </div>
                      ) : (
                        <div style={{
                          alignSelf: 'flex-end', fontSize: '0.8rem', fontWeight: 700,
                          padding: '0.35rem 0.85rem', borderRadius: '999px',
                          background: proposal.status === 'accepted' ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)',
                          border: `1px solid ${proposal.status === 'accepted' ? 'rgba(16,185,129,0.3)' : 'rgba(239,68,68,0.2)'}`,
                          color: proposal.status === 'accepted' ? '#34D399' : '#F87171',
                        }}>
                          {proposal.status === 'accepted' ? 'Hired ✅' : 'Declined ❌'}
                        </div>
                      )}
                      
                      {/* Show Message button for accepted proposals too */}
                      {proposal.status === 'accepted' && (
                        <div style={{ alignSelf: 'flex-end', marginTop: '0.75rem' }}>
                          <button
                            onClick={() => handleMessageFreelancer(gig._id, proposal.freelancerId._id)}
                            style={{
                              padding: '0.5rem 1.25rem', borderRadius: '8px', border: 'none',
                              background: 'var(--primary)', color: 'white', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600,
                              display: 'flex', alignItems: 'center', gap: '0.4rem',
                            }}
                          >
                            <MessageSquare size={14} /> Message Freelancer
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}

                {proposals.length === 0 && (
                  <div style={{
                    textAlign: 'center', padding: '3rem', color: 'var(--text-muted)', fontSize: '0.9rem',
                    border: '1px dashed rgba(255,255,255,0.08)', borderRadius: '12px',
                  }}>
                    No proposals received yet.
                  </div>
                )}
              </div>
            </section>
          )}
        </div>

        {/* Right column — sidebar */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>

          {/* Apply / action card */}
          <div style={{
            background: 'linear-gradient(135deg, rgba(124,58,237,0.12), rgba(6,182,212,0.08))',
            border: '1px solid rgba(124,58,237,0.25)',
            borderRadius: 'var(--radius-2xl)', padding: '1.75rem',
            textAlign: 'center',
          }}>
            <div style={{ fontSize: '2.5rem', marginBottom: '0.75rem' }}>💰</div>
            <div style={{
              fontSize: '1.75rem', fontWeight: 900,
              background: 'linear-gradient(135deg, var(--primary-light), var(--accent))',
              WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
              marginBottom: '0.25rem',
            }}>
              {fmtBudget(gig.budget)}
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
              {gig.budget?.type === 'hourly' ? 'Hourly Rate' : 'Fixed Price Budget'}
            </div>

            {gig.status === 'completed' && (isOwner || isHiredFreelancer) ? (
              <Link
                to={`/review/${gig._id}`}
                style={{
                  display: 'block', padding: '0.85rem',
                  borderRadius: 'var(--radius-xl)',
                  background: 'linear-gradient(135deg, #7C3AED, #06B6D4)',
                  color: 'white', fontWeight: 700, fontSize: '0.95rem',
                  textDecoration: 'none', textAlign: 'center',
                  boxShadow: '0 4px 16px rgba(124,58,237,0.25)',
                  transition: 'all 0.2s',
                }}
              >
                ⭐ Leave a Review
              </Link>
            ) : isOwner ? (
              <Link
                to={`/client/gigs/${gig._id}/edit`}
                style={{
                  display: 'block', padding: '0.85rem',
                  borderRadius: 'var(--radius-xl)',
                  background: 'linear-gradient(135deg,var(--primary),var(--accent))',
                  color: 'white', fontWeight: 700, fontSize: '0.95rem',
                  textDecoration: 'none', textAlign: 'center',
                  transition: 'all 0.2s',
                }}
              >
                ✏️ Edit This Gig
              </Link>
            ) : isFreelancer && gig.status === 'active' ? (
              hasApplied ? (
                <button
                  disabled
                  style={{
                    width: '100%', padding: '0.9rem',
                    borderRadius: 'var(--radius-xl)',
                    background: 'rgba(16,185,129,0.12)',
                    border: '1px solid rgba(16,185,129,0.25)',
                    color: '#34D399', fontWeight: 700, fontSize: '0.95rem',
                    cursor: 'not-allowed',
                  }}
                >
                  Applied ✅
                </button>
              ) : (
                <button
                  className="apply-btn"
                  style={{
                    width: '100%', padding: '0.9rem',
                    borderRadius: 'var(--radius-xl)',
                    background: 'linear-gradient(135deg,var(--primary),var(--accent))',
                    border: 'none', color: 'white', fontWeight: 700, fontSize: '0.95rem',
                    cursor: 'pointer', fontFamily: 'var(--font-sans)',
                    boxShadow: '0 4px 16px var(--primary-glow)',
                    transition: 'all 0.2s',
                  }}
                  onClick={() => setShowApplyModal(true)}
                >
                  🚀 Apply Now
                </button>
              )
            ) : !user ? (
              <Link
                to="/login"
                style={{
                  display: 'block', padding: '0.85rem',
                  borderRadius: 'var(--radius-xl)',
                  background: 'linear-gradient(135deg,var(--primary),var(--accent))',
                  color: 'white', fontWeight: 700, fontSize: '0.95rem',
                  textDecoration: 'none', textAlign: 'center',
                }}
              >
                Login to Apply
              </Link>
            ) : (
              <div style={{
                padding: '1rem', borderRadius: 'var(--radius-xl)',
                background: gig.status === 'in_progress' ? 'rgba(16,185,129,0.06)' : 'var(--bg-elevated)',
                border: gig.status === 'in_progress' ? '1px solid rgba(16,185,129,0.2)' : '1px solid var(--border)',
                color: gig.status === 'in_progress' ? '#34D399' : 'var(--text-muted)',
                fontSize: '0.875rem', textAlign: 'left',
              }}>
                <div style={{ fontWeight: 700, marginBottom: gig.status === 'in_progress' && gig.assignedFreelancerId ? '0.4rem' : 0 }}>
                  {gig.status === 'in_progress' ? '🔄 Work in Progress' : '📋 Not accepting applications'}
                </div>
                {gig.status === 'in_progress' && gig.assignedFreelancerId && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    {gig.assignedFreelancerId.avatar ? (
                      <img src={gig.assignedFreelancerId.avatar} alt="" style={{ width: 20, height: 20, borderRadius: '50%', objectFit: 'cover' }} />
                    ) : (
                      <div style={{ width: 20, height: 20, borderRadius: '50%', background: '#7C3AED', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.6' + 'rem', color: 'white', fontWeight: 700 }}>
                        {gig.assignedFreelancerId.name?.charAt(0)?.toUpperCase()}
                      </div>
                    )}
                    <span style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.7)' }}>
                      Hired: <strong>{gig.assignedFreelancerId.name}</strong>
                    </span>
                  </div>
                )}
              </div>
            )}

            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.85rem' }}>
              📩 {gig.applicationCount || 0} applications so far
            </p>
          </div>

          {/* Client info */}
          {client && typeof client === 'object' && (
            <div style={{
              background: 'var(--bg-surface)', border: '1px solid var(--border)',
              borderRadius: 'var(--radius-2xl)', padding: '1.5rem',
            }}>
              <h3 style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '1rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Posted By
              </h3>
              <Link to={`/profile/${client._id}`} style={{ display: 'flex', gap: '0.85rem', alignItems: 'center', textDecoration: 'none', color: 'inherit' }}>
                {client.avatar ? (
                  <img
                    src={client.avatar}
                    alt={client.name}
                    style={{ width: 48, height: 48, borderRadius: '50%', objectFit: 'cover' }}
                  />
                ) : (
                  <div style={{
                    width: 48, height: 48, borderRadius: '50%', flexShrink: 0,
                    background: 'linear-gradient(135deg,var(--primary),var(--accent))',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontWeight: 800, fontSize: '1.1rem', color: 'white',
                  }}>
                    {client.name?.[0]?.toUpperCase() || '?'}
                  </div>
                )}
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.95rem', transition: 'color 0.2s' }}
                    onMouseEnter={e => e.currentTarget.style.color = 'var(--primary-light)'}
                    onMouseLeave={e => e.currentTarget.style.color = 'inherit'}
                  >
                    {client.name}
                  </div>
                  {client.clientProfile?.companyName && (
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      🏢 {client.clientProfile.companyName}
                    </div>
                  )}
                  {client.location?.city && (
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      📍 {client.location.city}
                    </div>
                  )}
                </div>
              </Link>

              {client.rating?.count >= 3 ? (
                <div style={{
                  marginTop: '1rem',
                  display: 'flex', gap: '0.5rem', alignItems: 'center',
                  padding: '0.6rem 0.9rem',
                  background: 'var(--bg-elevated)', borderRadius: 'var(--radius-lg)',
                }}>
                  <span style={{ color: '#FCD34D', fontSize: '0.9rem' }}>⭐</span>
                  <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>
                    {client.rating.average.toFixed(1)}
                  </span>
                  <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    ({client.rating.count} reviews)
                  </span>
                </div>
              ) : (
                <div style={{
                  marginTop: '1rem',
                  display: 'inline-flex', gap: '0.5rem', alignItems: 'center',
                  padding: '0.4rem 0.8rem',
                  background: 'rgba(6,182,212,0.1)', border: '1px solid rgba(6,182,212,0.2)',
                  borderRadius: 'var(--radius-lg)', color: '#22D3EE', fontSize: '0.8rem', fontWeight: 600
                }}>
                  New Client
                </div>
              )}
            </div>
          )}

          {/* Quick info card */}
          <div style={{
            background: 'var(--bg-surface)', border: '1px solid var(--border)',
            borderRadius: 'var(--radius-2xl)', padding: '1.5rem',
          }}>
            <h3 style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '1rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Gig Details
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
              {[
                ['Category',    gig.category],
                ['Budget Type', gig.budget?.type === 'fixed' ? 'Fixed Price' : 'Hourly Rate'],
                ['Deadline',    fmtDate(gig.deadline)],
                ['Location',    gig.location?.city
                  ? `${gig.location.city}${gig.location.state ? ', ' + gig.location.state : ''}`
                  : 'Remote / Any'],
                ['Posted',      new Date(gig.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })],
              ].map(([k, v]) => (
                <div key={k} style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
                  <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>{k}</span>
                  <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)', textAlign: 'right' }}>{v}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Mobile: sticky apply button */}
      <style>{`
        @media (max-width: 768px) {
          .gig-detail-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>

    {/* Proposal Submission Modal */}
    {showApplyModal && (
      <div style={{
        position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 1000,
        background: 'rgba(10,10,15,0.8)', backdropFilter: 'blur(8px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.5rem',
      }}>
        <div style={{
          background: 'var(--bg-surface)', border: '1px solid var(--border)',
          borderRadius: '24px', padding: '2rem', width: '100%', maxWidth: 520,
          display: 'flex', flexDirection: 'column', gap: '1.5rem',
          position: 'relative', boxShadow: '0 10px 40px rgba(0,0,0,0.5)',
        }}>
          <button
            onClick={() => setShowApplyModal(false)}
            style={{
              position: 'absolute', top: '1.25rem', right: '1.25rem',
              background: 'transparent', border: 'none', color: 'var(--text-muted)',
              cursor: 'pointer', display: 'flex', padding: 0
            }}
          >
            <X size={20} />
          </button>

          <div>
            <h3 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'white', margin: 0 }}>
              Submit Proposal
            </h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem', marginTop: '0.25rem' }}>
              Specify your bid details and cover letter to apply
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {/* Bid Amount */}
            <div>
              <label style={{ display: 'block', color: 'rgba(255,255,255,0.6)', fontSize: '0.78rem', fontWeight: 600, marginBottom: '0.4rem', textTransform: 'uppercase' }}>
                Your Bid (₹) *
              </label>
              <div style={{ position: 'relative' }}>
                <span style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'rgba(255,255,255,0.4)', fontSize: '0.9rem', fontWeight: 600 }}>₹</span>
                <input
                  type="number"
                  min="1"
                  value={bidAmount}
                  onChange={e => setBidAmount(e.target.value)}
                  style={{
                    padding: '0.75rem 1rem 0.75rem 2.25rem', borderRadius: '10px',
                    border: '1.5px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.05)',
                    color: 'white', fontFamily: 'var(--font-sans)', fontSize: '0.9rem',
                    outline: 'none', width: '100%', boxSizing: 'border-box'
                  }}
                  placeholder={`Budget range: ${gig.budget?.minAmount} - ${gig.budget?.maxAmount}`}
                />
              </div>
            </div>

            {/* Delivery Duration */}
            <div>
              <label style={{ display: 'block', color: 'rgba(255,255,255,0.6)', fontSize: '0.78rem', fontWeight: 600, marginBottom: '0.4rem', textTransform: 'uppercase' }}>
                Estimated Duration *
              </label>
              <select
                value={estimatedDuration}
                onChange={e => setEstimatedDuration(e.target.value)}
                style={{
                  padding: '0.75rem 1rem', borderRadius: '10px',
                  border: '1.5px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.05)',
                  color: 'white', fontFamily: 'var(--font-sans)', fontSize: '0.9rem',
                  outline: 'none', width: '100%', boxSizing: 'border-box', cursor: 'pointer'
                }}
              >
                <option value="Less than 1 week">Less than 1 week</option>
                <option value="1-2 weeks">1-2 weeks</option>
                <option value="2-4 weeks">2-4 weeks</option>
                <option value="1-3 months">1-3 months</option>
                <option value="More than 3 months">More than 3 months</option>
              </select>
            </div>

            {/* Cover Letter */}
            <div>
              <label style={{ display: 'block', color: 'rgba(255,255,255,0.6)', fontSize: '0.78rem', fontWeight: 600, marginBottom: '0.4rem', textTransform: 'uppercase' }}>
                Cover Letter (min. 30 chars) *
              </label>
              <textarea
                rows={5}
                value={coverLetter}
                onChange={e => setCoverLetter(e.target.value)}
                placeholder="Explain why you are the best fit for this project. Highlight your skills, relevant experience, and approach..."
                style={{
                  padding: '0.75rem 1rem', borderRadius: '10px',
                  border: '1.5px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.05)',
                  color: 'white', fontFamily: 'var(--font-sans)', fontSize: '0.9rem',
                  outline: 'none', width: '100%', boxSizing: 'border-box', resize: 'vertical',
                  lineHeight: 1.5
                }}
              />
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
            <button
              onClick={() => setShowApplyModal(false)}
              style={{
                flex: 1, padding: '0.75rem', borderRadius: '12px',
                border: '1px solid rgba(255,255,255,0.1)', background: 'transparent',
                color: 'rgba(255,255,255,0.6)', cursor: 'pointer', fontFamily: 'var(--font-sans)',
                fontSize: '0.9rem',
              }}
            >
              Cancel
            </button>
            <button
              onClick={handleSubmitApply}
              disabled={submittingApply}
              style={{
                flex: 2, padding: '0.75rem', borderRadius: '12px', border: 'none',
                background: 'linear-gradient(135deg, #7C3AED, #6D28D9)', color: 'white',
                fontSize: '0.95rem', fontWeight: 600, cursor: submittingApply ? 'not-allowed' : 'pointer',
                fontFamily: 'var(--font-sans)', display: 'flex', alignItems: 'center',
                justifyContent: 'center', gap: '0.5rem',
                boxShadow: '0 4px 20px rgba(124,58,237,0.3)',
              }}
            >
              {submittingApply ? 'Submitting...' : 'Submit Proposal 🚀'}
            </button>
          </div>
        </div>
      </div>
    )}

    {/* Milestones Configuration Modal */}
    {showMilestonesModal && selectedProposal && (
      <div style={{
        position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 1000,
        background: 'rgba(10,10,15,0.8)', backdropFilter: 'blur(8px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.5rem',
      }}>
        <div style={{
          background: 'var(--bg-surface)', border: '1px solid var(--border)',
          borderRadius: '24px', padding: '2rem', width: '100%', maxWidth: 650,
          display: 'flex', flexDirection: 'column', gap: '1.5rem',
          position: 'relative', boxShadow: '0 10px 40px rgba(0,0,0,0.5)',
          maxHeight: '90vh', overflowY: 'auto'
        }}>
          <button
            onClick={() => setShowMilestonesModal(false)}
            style={{
              position: 'absolute', top: '1.25rem', right: '1.25rem',
              background: 'transparent', border: 'none', color: 'var(--text-muted)',
              cursor: 'pointer', display: 'flex', padding: 0
            }}
          >
            <X size={20} />
          </button>

          <div>
            <h3 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'white', margin: 0 }}>
              Configure Milestones & Hire
            </h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '0.25rem' }}>
              Split the freelancer's bid amount <strong style={{ color: '#34D399' }}>₹{selectedProposal.bidAmount.toLocaleString()}</strong> into one or more milestones.
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {milestonesInput.map((m, index) => (
              <div key={index} style={{
                background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)',
                borderRadius: '16px', padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.75rem',
                position: 'relative'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'rgba(255,255,255,0.5)' }}>
                    MILESTONE {index + 1}
                  </span>
                  {milestonesInput.length > 1 && (
                    <button
                      onClick={() => handleRemoveMilestoneInput(index)}
                      style={{
                        background: 'transparent', border: 'none', color: '#EF4444',
                        cursor: 'pointer', fontSize: '0.75rem', fontWeight: 600
                      }}
                    >
                      Remove
                    </button>
                  )}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '0.75rem' }}>
                  <div>
                    <label style={{ display: 'block', color: 'rgba(255,255,255,0.6)', fontSize: '0.75rem', marginBottom: '0.25rem' }}>Title *</label>
                    <input
                      type="text"
                      placeholder="e.g. Phase 1: Design & Mockups"
                      value={m.title}
                      onChange={e => handleMilestoneInputChange(index, 'title', e.target.value)}
                      style={{
                        width: '100%', padding: '0.6rem 0.8rem', borderRadius: '8px',
                        border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.03)',
                        color: 'white', outline: 'none', boxSizing: 'border-box', fontSize: '0.85rem'
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', color: 'rgba(255,255,255,0.6)', fontSize: '0.75rem', marginBottom: '0.25rem' }}>Amount (₹) *</label>
                    <input
                      type="number"
                      placeholder="Amount"
                      value={m.amount}
                      onChange={e => handleMilestoneInputChange(index, 'amount', e.target.value)}
                      style={{
                        width: '100%', padding: '0.6rem 0.8rem', borderRadius: '8px',
                        border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.03)',
                        color: 'white', outline: 'none', boxSizing: 'border-box', fontSize: '0.85rem'
                      }}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '0.75rem' }}>
                  <div>
                    <label style={{ display: 'block', color: 'rgba(255,255,255,0.6)', fontSize: '0.75rem', marginBottom: '0.25rem' }}>Description (optional)</label>
                    <input
                      type="text"
                      placeholder="Scope of work details..."
                      value={m.description}
                      onChange={e => handleMilestoneInputChange(index, 'description', e.target.value)}
                      style={{
                        width: '100%', padding: '0.6rem 0.8rem', borderRadius: '8px',
                        border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.03)',
                        color: 'white', outline: 'none', boxSizing: 'border-box', fontSize: '0.85rem'
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', color: 'rgba(255,255,255,0.6)', fontSize: '0.75rem', marginBottom: '0.25rem' }}>Due Date (optional)</label>
                    <input
                      type="date"
                      value={m.dueDate}
                      onChange={e => handleMilestoneInputChange(index, 'dueDate', e.target.value)}
                      style={{
                        width: '100%', padding: '0.55rem 0.8rem', borderRadius: '8px',
                        border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.03)',
                        color: 'white', outline: 'none', boxSizing: 'border-box', fontSize: '0.85rem', cursor: 'pointer'
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}

            <button
              onClick={handleAddMilestoneInput}
              style={{
                padding: '0.5rem 1rem', borderRadius: '8px', border: '1px dashed rgba(255,255,255,0.2)',
                background: 'transparent', color: 'var(--primary-light)', cursor: 'pointer', fontSize: '0.82rem',
                fontWeight: 600, display: 'inline-block', alignSelf: 'flex-start', marginTop: '0.25rem'
              }}
            >
              + Add Milestone
            </button>
          </div>

          {/* Sum check area */}
          {(() => {
            const totalAllocated = milestonesInput.reduce((sum, m) => sum + Number(m.amount || 0), 0);
            const isMatch = totalAllocated === selectedProposal.bidAmount;
            return (
              <div style={{
                background: isMatch ? 'rgba(16,185,129,0.06)' : 'rgba(245,158,11,0.06)',
                border: `1px solid ${isMatch ? 'rgba(16,185,129,0.2)' : 'rgba(245,158,11,0.2)'}`,
                borderRadius: '12px', padding: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center'
              }}>
                <div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Total Allocated / Freelancer Bid</div>
                  <strong style={{ fontSize: '1.1rem', color: isMatch ? '#34D399' : '#FBBF24' }}>
                    ₹{totalAllocated.toLocaleString()} / ₹{selectedProposal.bidAmount.toLocaleString()}
                  </strong>
                </div>
                <div style={{ fontSize: '0.8rem', fontWeight: 600, color: isMatch ? '#34D399' : '#FBBF24' }}>
                  {isMatch ? 'Allocated perfectly! ✅' : `Remaining: ₹${(selectedProposal.bidAmount - totalAllocated).toLocaleString()}`}
                </div>
              </div>
            );
          })()}

          <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
            <button
              onClick={() => setShowMilestonesModal(false)}
              style={{
                flex: 1, padding: '0.75rem', borderRadius: '12px',
                border: '1px solid rgba(255,255,255,0.1)', background: 'transparent',
                color: 'rgba(255,255,255,0.6)', cursor: 'pointer', fontFamily: 'var(--font-sans)',
                fontSize: '0.9rem',
              }}
            >
              Cancel
            </button>
            <button
              onClick={handleConfirmHire}
              disabled={submittingApply || (milestonesInput.reduce((sum, m) => sum + Number(m.amount || 0), 0) !== selectedProposal.bidAmount)}
              style={{
                flex: 2, padding: '0.75rem', borderRadius: '12px', border: 'none',
                background: (submittingApply || (milestonesInput.reduce((sum, m) => sum + Number(m.amount || 0), 0) !== selectedProposal.bidAmount))
                  ? 'rgba(16,185,129,0.4)'
                  : 'linear-gradient(135deg, #10B981, #059669)',
                color: 'white',
                fontSize: '0.95rem', fontWeight: 600,
                cursor: (submittingApply || (milestonesInput.reduce((sum, m) => sum + Number(m.amount || 0), 0) !== selectedProposal.bidAmount)) ? 'not-allowed' : 'pointer',
                fontFamily: 'var(--font-sans)', display: 'flex', alignItems: 'center',
                justifyContent: 'center', gap: '0.5rem',
                boxShadow: '0 4px 20px rgba(16,185,129,0.2)',
              }}
            >
              {submittingApply ? 'Hiring...' : 'Confirm & Hire 🤝'}
            </button>
          </div>
        </div>
      </div>
    )}
    </>
  );
}
