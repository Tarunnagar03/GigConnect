import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CreditCard, Wallet as WalletIcon, ArrowUpRight, ArrowDownLeft,
  Clock, CheckCircle, Download, X, HelpCircle, Lock, Landmark
} from 'lucide-react';
import api from '../../services/api';
import toast from 'react-hot-toast';
import Navbar from '../../components/layout/Navbar';

export default function Wallet() {
  const [wallet, setWallet] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showDepositModal, setShowDepositModal] = useState(false);
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [depositAmount, setDepositAmount] = useState('');
  const [paymentGateway, setPaymentGateway] = useState('stripe');
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [selectedTx, setSelectedTx] = useState(null); // For Invoice Modal
  const [actionLoading, setActionLoading] = useState(false);

  // Card Simulator State
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');

  const loadData = async () => {
    try {
      const [walletRes, txRes] = await Promise.all([
        api.get('/payments/wallet'),
        api.get('/payments/transactions')
      ]);
      setWallet(walletRes.data.data.wallet);
      setTransactions(txRes.data.data.transactions);
    } catch (err) {
      toast.error('Failed to load wallet data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleDeposit = async (e) => {
    e.preventDefault();
    if (!depositAmount || Number(depositAmount) < 100) {
      toast.error('Minimum deposit is ₹100');
      return;
    }
    if (cardNumber.replace(/\s/g, '').length !== 16 || expiry.length !== 5 || cvv.length !== 3) {
      toast.error('Please enter valid card details');
      return;
    }

    setActionLoading(true);
    try {
      const { data } = await api.post('/payments/wallet/deposit', {
        amount: Number(depositAmount),
        paymentGateway
      });
      toast.success(data.message);
      setWallet(data.data.wallet);
      setTransactions(prev => [data.data.transaction, ...prev]);
      setShowDepositModal(false);
      setDepositAmount('');
      setCardNumber('');
      setExpiry('');
      setCvv('');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Deposit failed');
    } finally {
      setActionLoading(false);
    }
  };

  const handleWithdraw = async (e) => {
    e.preventDefault();
    if (!withdrawAmount || Number(withdrawAmount) < 100) {
      toast.error('Minimum withdrawal is ₹100');
      return;
    }
    if (!bankName || !accountNumber) {
      toast.error('Bank details are required');
      return;
    }

    setActionLoading(true);
    try {
      const { data } = await api.post('/payments/wallet/withdraw', {
        amount: Number(withdrawAmount),
        bankName,
        accountNumber
      });
      toast.success(data.message);
      setWallet(data.data.wallet);
      setTransactions(prev => [data.data.transaction, ...prev]);
      setShowWithdrawModal(false);
      setWithdrawAmount('');
      setBankName('');
      setAccountNumber('');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Withdrawal failed');
    } finally {
      setActionLoading(false);
    }
  };

  const printInvoice = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      toast.error('Please allow popups to print invoices');
      return;
    }

    const txDate = new Date(selectedTx.createdAt).toLocaleDateString('en-IN', {
      day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit'
    });

    const isFreelancer = selectedTx.receiverId?._id === wallet?.userId;
    const isDeposit = selectedTx.type === 'deposit';
    const isWithdrawal = selectedTx.type === 'withdrawal';

    let payerName = selectedTx.senderId?.name || 'External Payment Gateway';
    let payeeName = selectedTx.receiverId?.name || 'External Bank Account';
    if (isDeposit) {
      payerName = selectedTx.receiverId?.name;
      payeeName = 'GigConnect Wallet';
    } else if (isWithdrawal) {
      payerName = 'GigConnect Wallet';
      payeeName = selectedTx.senderId?.name;
    }

    const htmlContent = `
      <html>
        <head>
          <title>Invoice - ${selectedTx.invoiceNumber}</title>
          <style>
            body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; color: #333; margin: 40px; }
            .invoice-box { max-width: 800px; margin: auto; padding: 30px; border: 1px solid #eee; box-shadow: 0 0 10px rgba(0, 0, 0, .15); font-size: 16px; line-height: 24px; color: #555; }
            .invoice-header { display: flex; justify-content: space-between; border-bottom: 2px solid #7C3AED; padding-bottom: 20px; margin-bottom: 20px; }
            .logo { font-size: 24px; font-weight: 800; color: #7C3AED; }
            .title { font-size: 28px; font-weight: 300; text-align: right; }
            .details-table { width: 100%; text-align: left; margin-bottom: 30px; border-collapse: collapse; }
            .details-table td { padding: 10px 0; vertical-align: top; }
            .items-table { width: 100%; border-collapse: collapse; margin-bottom: 40px; }
            .items-table th { background: #f9fafb; border-bottom: 1px solid #eee; padding: 12px; font-weight: bold; text-align: left; }
            .items-table td { padding: 12px; border-bottom: 1px solid #eee; }
            .totals { float: right; width: 300px; margin-top: 20px; }
            .totals-row { display: flex; justify-content: space-between; padding: 6px 0; }
            .footer { border-top: 1px solid #eee; padding-top: 20px; margin-top: 100px; font-size: 12px; color: #999; text-align: center; }
            .btn-print { background: #7C3AED; color: white; border: none; padding: 8px 16px; border-radius: 6px; font-weight: 600; cursor: pointer; margin-bottom: 20px; }
            @media print { .btn-print { display: none; } }
          </style>
        </head>
        <body>
          <div style="max-width: 800px; margin: auto; text-align: right;">
            <button class="btn-print" onclick="window.print()">Print Invoice / Save PDF</button>
          </div>
          <div class="invoice-box">
            <div class="invoice-header">
              <div>
                <div class="logo">⚡ GigConnect</div>
                <div>Hyperlocal Freelance Platform</div>
              </div>
              <div class="title">
                INVOICE<br>
                <span style="font-size: 14px; color: #777;">Invoice No: ${selectedTx.invoiceNumber}</span>
              </div>
            </div>
            
            <table class="details-table">
              <tr>
                <td>
                  <strong>Billed To:</strong><br>
                  ${payeeName}<br>
                  ${selectedTx.receiverId?.email || ''}
                </td>
                <td style="text-align: right;">
                  <strong>Payer Details:</strong><br>
                  ${payerName}<br>
                  ${selectedTx.senderId?.email || ''}
                </td>
              </tr>
              <tr>
                <td>
                  <strong>Date Issued:</strong> ${txDate}<br>
                  <strong>Payment Status:</strong> SUCCESS
                </td>
                <td style="text-align: right;">
                  <strong>Transaction ID:</strong> ${selectedTx._id}<br>
                  <strong>Payment Method:</strong> ${selectedTx.paymentGateway.toUpperCase()}
                </td>
              </tr>
            </table>

            <table class="items-table">
              <thead>
                <tr>
                  <th>Description</th>
                  <th style="text-align: right;">Amount</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>
                    ${selectedTx.type === 'deposit' ? 'Wallet Funds Deposit' :
                      selectedTx.type === 'withdrawal' ? 'Wallet Funds Withdrawal' :
                      selectedTx.type === 'milestone_fund' ? `Milestone Escrow Funding - ${selectedTx.gigId?.title || 'Gig Project'}` :
                      `Milestone Escrow Payout - ${selectedTx.gigId?.title || 'Gig Project'}`}
                  </td>
                  <td style="text-align: right;">₹${selectedTx.amount.toLocaleString()}</td>
                </tr>
              </tbody>
            </table>

            <div class="totals">
              <div class="totals-row">
                <span>Subtotal:</span>
                <span>₹${selectedTx.amount.toLocaleString()}</span>
              </div>
              ${selectedTx.commissionAmount > 0 ? `
                <div class="totals-row" style="color: #EF4444;">
                  <span>Platform Fee (${process.env.PLATFORM_COMMISSION_PERCENT || 10}%):</span>
                  <span>-₹${selectedTx.commissionAmount.toLocaleString()}</span>
                </div>
              ` : ''}
              <div class="totals-row" style="font-weight: bold; border-top: 1px solid #ddd; padding-top: 10px; font-size: 18px;">
                <span>Total Received:</span>
                <span>₹${(selectedTx.amount - (selectedTx.commissionAmount || 0)).toLocaleString()}</span>
              </div>
            </div>

            <div style="clear: both;"></div>
            
            <div class="footer">
              Thank you for using GigConnect! If you have any questions, please contact support@gigconnect.com.
            </div>
          </div>
        </body>
      </html>
    `;

    printWindow.document.write(htmlContent);
    printWindow.document.close();
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', background: 'var(--bg-base)' }}>
        <div style={{ width: 40, height: 40, border: '3px solid rgba(124,58,237,0.3)', borderTop: '3px solid #7C3AED', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  const isClient = wallet?.userId && transactions.some(tx => tx.senderId?._id === wallet.userId || tx.type === 'deposit');

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-base)', fontFamily: 'var(--font-sans)', color: 'var(--text-primary)' }}>
      <Navbar />

      <div style={{ maxWidth: 1000, margin: '0 auto', padding: '2.5rem 1.5rem' }}>
        {/* Title */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
          <div>
            <h1 style={{ fontSize: '2rem', fontWeight: 800, background: 'linear-gradient(135deg, #fff 60%, #8B5CF6)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', margin: 0 }}>
              My Secure Wallet
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginTop: '0.25rem' }}>
              Manage your project escrow payments, deposits, and earnings.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <button
              onClick={() => setShowDepositModal(true)}
              style={{
                display: 'flex', alignItems: 'center', gap: '0.5rem',
                padding: '0.6rem 1.2rem', borderRadius: '10px', border: 'none',
                background: 'linear-gradient(135deg, #06B6D4, #0891B2)', color: 'white',
                fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer',
                boxShadow: '0 4px 15px rgba(6,182,212,0.2)'
              }}
            >
              <ArrowDownLeft size={16} /> Add Funds
            </button>
            <button
              onClick={() => setShowWithdrawModal(true)}
              style={{
                display: 'flex', alignItems: 'center', gap: '0.5rem',
                padding: '0.6rem 1.2rem', borderRadius: '10px', border: '1px solid rgba(139,92,246,0.3)',
                background: 'rgba(139,92,246,0.08)', color: '#C084FC',
                fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer',
              }}
            >
              <ArrowUpRight size={16} /> Withdraw
            </button>
          </div>
        </div>

        {/* Balance Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem', marginBottom: '2.5rem' }}>
          {/* Available balance card */}
          <div style={{
            background: 'rgba(255,255,255,0.02)', backdropFilter: 'blur(20px)',
            border: '1px solid rgba(255,255,255,0.08)', borderRadius: '20px',
            padding: '1.75rem', display: 'flex', gap: '1.25rem', alignItems: 'center'
          }}>
            <div style={{ width: 50, height: 50, borderRadius: '14px', background: 'rgba(52,211,153,0.1)', border: '1px solid rgba(52,211,153,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#34D399' }}>
              <WalletIcon size={24} />
            </div>
            <div>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 500 }}>Available Balance</span>
              <h2 style={{ fontSize: '2rem', fontWeight: 800, color: 'white', margin: '0.2rem 0 0 0' }}>
                ₹{wallet?.balance.toLocaleString()}
              </h2>
            </div>
          </div>

          {/* Escrow balance card */}
          <div style={{
            background: 'rgba(255,255,255,0.02)', backdropFilter: 'blur(20px)',
            border: '1px solid rgba(255,255,255,0.08)', borderRadius: '20px',
            padding: '1.75rem', display: 'flex', gap: '1.25rem', alignItems: 'center'
          }}>
            <div style={{ width: 50, height: 50, borderRadius: '14px', background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#F59E0B' }}>
              <Lock size={24} />
            </div>
            <div>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 500 }}>Pending Escrow</span>
              <h2 style={{ fontSize: '2rem', fontWeight: 800, color: 'white', margin: '0.2rem 0 0 0' }}>
                ₹{wallet?.pendingBalance.toLocaleString()}
              </h2>
            </div>
          </div>
        </div>

        {/* Transaction History Section */}
        <div style={{
          background: 'rgba(255,255,255,0.01)', border: '1px solid rgba(255,255,255,0.06)',
          borderRadius: '20px', padding: '1.5rem 2rem'
        }}>
          <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'white', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Clock size={18} style={{ color: '#8B5CF6' }} /> Transaction History
          </h2>

          {transactions.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '4rem 2rem', color: 'var(--text-muted)' }}>
              <CreditCard size={36} style={{ marginBottom: '1rem', opacity: 0.3 }} />
              <div style={{ fontSize: '0.9rem' }}>No transaction history found on this wallet yet.</div>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.06)', color: 'var(--text-muted)', textAlign: 'left' }}>
                    <th style={{ padding: '10px 12px' }}>Transaction ID</th>
                    <th style={{ padding: '10px 12px' }}>Type</th>
                    <th style={{ padding: '10px 12px' }}>Status</th>
                    <th style={{ padding: '10px 12px' }}>Gateway</th>
                    <th style={{ padding: '10px 12px' }}>Date</th>
                    <th style={{ padding: '10px 12px', textAlign: 'right' }}>Amount</th>
                    <th style={{ padding: '10px 12px', textAlign: 'center' }}>Invoice</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map(tx => {
                    const isSender = tx.senderId?._id === wallet?.userId;
                    const isReceiver = tx.receiverId?._id === wallet?.userId;

                    let typeLabel = '';
                    let typeColor = '#fff';
                    let amountPrefix = '';

                    if (tx.type === 'deposit') {
                      typeLabel = 'Funds Deposit';
                      typeColor = '#34D399';
                      amountPrefix = '+';
                    } else if (tx.type === 'withdrawal') {
                      typeLabel = 'Payout Withdrawal';
                      typeColor = '#F87171';
                      amountPrefix = '-';
                    } else if (tx.type === 'milestone_fund') {
                      typeLabel = isSender ? 'Milestone Escrow Funded' : 'Milestone Escrow Funded';
                      typeColor = isSender ? '#F87171' : '#34D399';
                      amountPrefix = isSender ? '-' : '+';
                    } else if (tx.type === 'milestone_release') {
                      typeLabel = isSender ? 'Escrow Released' : 'Escrow Released';
                      typeColor = isSender ? '#F87171' : '#34D399';
                      amountPrefix = isSender ? '-' : '+';
                    }

                    return (
                      <tr key={tx._id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)', color: 'var(--text-secondary)' }}>
                        <td style={{ padding: '14px 12px', fontFamily: 'monospace', color: 'rgba(255,255,255,0.5)' }}>
                          {tx.invoiceNumber}
                        </td>
                        <td style={{ padding: '14px 12px', fontWeight: 600, color: 'white' }}>
                          {typeLabel}
                          {tx.gigId?.title && (
                            <span style={{ display: 'block', fontSize: '0.75rem', fontWeight: 400, color: 'var(--text-muted)', marginTop: '2px', maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {tx.gigId.title}
                            </span>
                          )}
                        </td>
                        <td style={{ padding: '14px 12px' }}>
                          <span style={{
                            padding: '0.15rem 0.5rem', borderRadius: '4px', fontSize: '0.72rem', fontWeight: 700,
                            background: tx.status === 'success' ? 'rgba(52,211,153,0.1)' : 'rgba(239,68,68,0.1)',
                            color: tx.status === 'success' ? '#34D399' : '#F87171'
                          }}>
                            {tx.status.toUpperCase()}
                          </span>
                        </td>
                        <td style={{ padding: '14px 12px', textTransform: 'capitalize' }}>{tx.paymentGateway}</td>
                        <td style={{ padding: '14px 12px', color: 'var(--text-muted)' }}>
                          {new Date(tx.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                        </td>
                        <td style={{ padding: '14px 12px', textAlign: 'right', fontWeight: 700, color: typeColor, fontSize: '0.95rem' }}>
                          {amountPrefix}₹{tx.amount.toLocaleString()}
                        </td>
                        <td style={{ padding: '14px 12px', textAlign: 'center' }}>
                          <button
                            onClick={() => setSelectedTx(tx)}
                            style={{
                              background: 'none', border: 'none', color: '#06B6D4', cursor: 'pointer',
                              padding: 6, display: 'inline-flex', alignItems: 'center', transition: 'color 0.2s'
                            }}
                            onMouseEnter={e => e.currentTarget.style.color = '#22D3EE'}
                            onMouseLeave={e => e.currentTarget.style.color = '#06B6D4'}
                            title="View invoice receipt"
                          >
                            <Download size={15} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* ── Add Funds Modal ─────────────────────────────────────── */}
      <AnimatePresence>
        {showDepositModal && (
          <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              style={{ background: '#0e0e18', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '24px', padding: '2rem', width: '100%', maxWidth: 440, boxSizing: 'border-box', position: 'relative' }}
            >
              <button onClick={() => setShowDepositModal(false)} style={{ position: 'absolute', top: '1.25rem', right: '1.25rem', background: 'none', border: 'none', color: 'rgba(255,255,255,0.4)', cursor: 'pointer' }}>
                <X size={20} />
              </button>

              <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'white', margin: '0 0 1.5rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <CreditCard size={20} style={{ color: '#06B6D4' }} /> Add Funds to Wallet
              </h2>

              <form onSubmit={handleDeposit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <div>
                  <label style={{ display: 'block', color: 'rgba(255,255,255,0.5)', fontSize: '0.75rem', fontWeight: 600, marginBottom: '0.5rem', textTransform: 'uppercase' }}>Deposit Amount (₹)</label>
                  <input
                    type="number"
                    placeholder="Enter amount (min ₹100)"
                    value={depositAmount}
                    onChange={e => setDepositAmount(e.target.value)}
                    required
                    min={100}
                    style={{ width: '100%', padding: '0.75rem 0.9rem', borderRadius: '10px', border: '1.5px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.05)', color: 'white', outline: 'none', boxSizing: 'border-box' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', color: 'rgba(255,255,255,0.5)', fontSize: '0.75rem', fontWeight: 600, marginBottom: '0.5rem', textTransform: 'uppercase' }}>Select Gateway</label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                    <button
                      type="button"
                      onClick={() => setPaymentGateway('stripe')}
                      style={{
                        padding: '0.6rem', borderRadius: '10px', border: '1.5px solid',
                        borderColor: paymentGateway === 'stripe' ? '#8B5CF6' : 'rgba(255,255,255,0.1)',
                        background: paymentGateway === 'stripe' ? 'rgba(139,92,246,0.12)' : 'transparent',
                        color: 'white', fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s'
                      }}
                    >
                      Stripe
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentGateway('razorpay')}
                      style={{
                        padding: '0.6rem', borderRadius: '10px', border: '1.5px solid',
                        borderColor: paymentGateway === 'razorpay' ? '#06B6D4' : 'rgba(255,255,255,0.1)',
                        background: paymentGateway === 'razorpay' ? 'rgba(6,182,212,0.12)' : 'transparent',
                        color: 'white', fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s'
                      }}
                    >
                      Razorpay
                    </button>
                  </div>
                </div>

                {/* Credit Card Inputs */}
                <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '16px', padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'rgba(255,255,255,0.6)', textTransform: 'uppercase' }}>Secure Card Payment</span>
                    <span style={{ display: 'flex', gap: '4px', fontSize: '1rem' }}>💳 Visa/MC</span>
                  </div>
                  
                  <div>
                    <input
                      type="text"
                      placeholder="Card Number (16 digits)"
                      value={cardNumber}
                      onChange={e => setCardNumber(e.target.value.replace(/\D/g, '').slice(0, 16))}
                      required
                      style={{ width: '100%', padding: '0.65rem 0.8rem', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.03)', color: 'white', outline: 'none', boxSizing: 'border-box', fontFamily: 'monospace' }}
                    />
                  </div>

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

                <button
                  type="submit"
                  disabled={actionLoading}
                  style={{
                    padding: '0.85rem', borderRadius: '12px', border: 'none',
                    background: actionLoading ? 'rgba(6,182,212,0.4)' : 'linear-gradient(135deg, #06B6D4, #0891B2)',
                    color: 'white', fontWeight: 700, fontSize: '0.95rem', cursor: actionLoading ? 'not-allowed' : 'pointer',
                    boxShadow: '0 4px 15px rgba(6,182,212,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', marginTop: '0.5rem'
                  }}
                >
                  <Lock size={15} /> {actionLoading ? 'Processing...' : `Fund ₹${Number(depositAmount || 0).toLocaleString()} Securely`}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ── Withdraw Funds Modal ────────────────────────────────── */}
      <AnimatePresence>
        {showWithdrawModal && (
          <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              style={{ background: '#0e0e18', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '24px', padding: '2rem', width: '100%', maxWidth: 440, boxSizing: 'border-box', position: 'relative' }}
            >
              <button onClick={() => setShowWithdrawModal(false)} style={{ position: 'absolute', top: '1.25rem', right: '1.25rem', background: 'none', border: 'none', color: 'rgba(255,255,255,0.4)', cursor: 'pointer' }}>
                <X size={20} />
              </button>

              <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'white', margin: '0 0 1.5rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Landmark size={20} style={{ color: '#8B5CF6' }} /> Withdraw to Bank Account
              </h2>

              <form onSubmit={handleWithdraw} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <div>
                  <label style={{ display: 'block', color: 'rgba(255,255,255,0.5)', fontSize: '0.75rem', fontWeight: 600, marginBottom: '0.5rem', textTransform: 'uppercase' }}>Withdrawal Amount (₹)</label>
                  <input
                    type="number"
                    placeholder="Enter amount (min ₹100)"
                    value={withdrawAmount}
                    onChange={e => setWithdrawAmount(e.target.value)}
                    required
                    min={100}
                    max={wallet?.balance || 0}
                    style={{ width: '100%', padding: '0.75rem 0.9rem', borderRadius: '10px', border: '1.5px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.05)', color: 'white', outline: 'none', boxSizing: 'border-box' }}
                  />
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'block', marginTop: '0.35rem' }}>
                    Available withdrawable: <strong>₹{wallet?.balance.toLocaleString()}</strong>
                  </span>
                </div>

                <div>
                  <label style={{ display: 'block', color: 'rgba(255,255,255,0.5)', fontSize: '0.75rem', fontWeight: 600, marginBottom: '0.5rem', textTransform: 'uppercase' }}>Bank Name</label>
                  <input
                    type="text"
                    placeholder="e.g. State Bank of India"
                    value={bankName}
                    onChange={e => setBankName(e.target.value)}
                    required
                    style={{ width: '100%', padding: '0.75rem 0.9rem', borderRadius: '10px', border: '1.5px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.05)', color: 'white', outline: 'none', boxSizing: 'border-box' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', color: 'rgba(255,255,255,0.5)', fontSize: '0.75rem', fontWeight: 600, marginBottom: '0.5rem', textTransform: 'uppercase' }}>Account Number</label>
                  <input
                    type="text"
                    placeholder="Enter 11-16 digit account number"
                    value={accountNumber}
                    onChange={e => setAccountNumber(e.target.value.replace(/\D/g, ''))}
                    required
                    style={{ width: '100%', padding: '0.75rem 0.9rem', borderRadius: '10px', border: '1.5px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.05)', color: 'white', outline: 'none', boxSizing: 'border-box' }}
                  />
                </div>

                <button
                  type="submit"
                  disabled={actionLoading || Number(withdrawAmount) > (wallet?.balance || 0)}
                  style={{
                    padding: '0.85rem', borderRadius: '12px', border: 'none',
                    background: actionLoading || Number(withdrawAmount) > (wallet?.balance || 0) ? 'rgba(139,92,246,0.4)' : 'linear-gradient(135deg, #8B5CF6, #7C3AED)',
                    color: 'white', fontWeight: 700, fontSize: '0.95rem', cursor: actionLoading || Number(withdrawAmount) > (wallet?.balance || 0) ? 'not-allowed' : 'pointer',
                    boxShadow: '0 4px 15px rgba(139,92,246,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', marginTop: '0.5rem'
                  }}
                >
                  {actionLoading ? 'Processing...' : `Withdraw ₹${Number(withdrawAmount || 0).toLocaleString()}`}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ── Invoice Details Dialog ──────────────────────────────── */}
      <AnimatePresence>
        {selectedTx && (
          <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              style={{ background: '#0e0e18', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '24px', padding: '2rem', width: '100%', maxWidth: 500, boxSizing: 'border-box', position: 'relative' }}
            >
              <button onClick={() => setSelectedTx(null)} style={{ position: 'absolute', top: '1.25rem', right: '1.25rem', background: 'none', border: 'none', color: 'rgba(255,255,255,0.4)', cursor: 'pointer' }}>
                <X size={20} />
              </button>

              <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'white', margin: '0 0 1.25rem 0', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '0.75rem' }}>
                Receipt Details
              </h2>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Invoice Number:</span>
                  <strong style={{ color: 'white', fontFamily: 'monospace' }}>{selectedTx.invoiceNumber}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Transaction ID:</span>
                  <span style={{ fontFamily: 'monospace' }}>{selectedTx._id}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Type:</span>
                  <span style={{ textTransform: 'capitalize', fontWeight: 600, color: 'white' }}>{selectedTx.type.replace('_', ' ')}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Gateway:</span>
                  <span style={{ textTransform: 'capitalize' }}>{selectedTx.paymentGateway}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Date:</span>
                  <span>{new Date(selectedTx.createdAt).toLocaleString('en-IN')}</span>
                </div>

                <div style={{ height: 1, background: 'rgba(255,255,255,0.06)', margin: '0.5rem 0' }} />

                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.95rem' }}>
                  <span>Amount:</span>
                  <strong style={{ color: 'white' }}>₹{selectedTx.amount.toLocaleString()}</strong>
                </div>

                {selectedTx.commissionAmount > 0 && (
                  <>
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#F87171' }}>
                      <span>Platform Fee ({process.env.PLATFORM_COMMISSION_PERCENT || 10}%):</span>
                      <span>-₹{selectedTx.commissionAmount.toLocaleString()}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.05rem', color: '#34D399', fontWeight: 700 }}>
                      <span>Net Received:</span>
                      <span>₹{(selectedTx.amount - selectedTx.commissionAmount).toLocaleString()}</span>
                    </div>
                  </>
                )}
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.75rem' }}>
                <button
                  onClick={printInvoice}
                  style={{
                    flex: 1, padding: '0.75rem', borderRadius: '10px', border: 'none',
                    background: 'linear-gradient(135deg, #7C3AED, #6D28D9)', color: 'white',
                    fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem'
                  }}
                >
                  <Download size={14} /> Print / Save PDF
                </button>
                <button
                  onClick={() => setSelectedTx(null)}
                  style={{
                    flex: 1, padding: '0.75rem', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.1)',
                    background: 'transparent', color: 'var(--text-secondary)',
                    fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer'
                  }}
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
