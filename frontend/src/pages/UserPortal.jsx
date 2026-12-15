import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import GlassCard from '../components/GlassCard';
import { 
  User, Calendar, CreditCard, History, DollarSign, Phone, Mail, Award, 
  MapPin, ShieldAlert, BadgeCent, FileText, CheckCircle2, AlertCircle, Clock, Sparkles
} from 'lucide-react';

const UserPortal = () => {
  const { user, token, showToast } = useAuth();
  const [activeTab, setActiveTab] = useState('profile'); // 'profile' | 'invoices' | 'payslips'
  
  // Data States
  const [attendance, setAttendance] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [payslips, setPayslips] = useState([]);
  
  // Payment Modal States
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [cardNumber, setCardNumber] = useState('');
  const [cardHolder, setCardHolder] = useState(user?.name || '');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [isFlipped, setIsFlipped] = useState(false);
  const [payingState, setPayingState] = useState(false); // false | 'processing' | 'success'

  // Fetch Dashboard Stats
  const fetchData = async () => {
    try {
      const headers = { 'Authorization': `Bearer ${token}` };

      const [attRes, invRes, slipRes] = await Promise.all([
        fetch('/api/users/attendance', { headers }),
        fetch('/api/users/invoices', { headers }),
        fetch('/api/users/payslips', { headers })
      ]);

      if (attRes.ok) setAttendance(await attRes.json());
      if (invRes.ok) setInvoices(await invRes.json());
      if (slipRes.ok) setPayslips(await slipRes.json());
    } catch (err) {
      console.error('[User Dashboard Fetch Failure]:', err);
    }
  };

  useEffect(() => {
    fetchData();
  }, [token]);

  useEffect(() => {
    if (user?.name) {
      setCardHolder(user.name);
    }
  }, [user]);

  const openPaymentModal = (invoice) => {
    setSelectedInvoice(invoice);
    setCardNumber('');
    setCardHolder(user?.name || '');
    setCardExpiry('');
    setCardCvv('');
    setIsFlipped(false);
    setPayingState(false);
    setPaymentModalOpen(true);
  };

  const handlePaymentSubmit = async (e) => {
    e.preventDefault();
    if (!cardNumber || !cardExpiry || !cardCvv) {
      showToast('Please fill in card details.', 'error');
      return;
    }

    setPayingState('processing');

    // Simulate liquid processing delay
    setTimeout(async () => {
      try {
        const response = await fetch(`/api/users/pay-invoice/${selectedInvoice._id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ paymentMethod: 'Credit Card' })
        });

        const data = await response.json();

        if (response.ok) {
          setPayingState('success');
          showToast('Payment settled!', 'success');
          fetchData(); // refresh lists
          setTimeout(() => {
            setPaymentModalOpen(false);
          }, 1500);
        } else {
          throw new Error(data.message || 'Payment processing failed');
        }
      } catch (error) {
        showToast(error.message, 'error');
        setPayingState(false);
      }
    }, 2000);
  };

  // Helper formatting values
  const formatDate = (dateStr) => {
    if (!dateStr) return 'Pending Date';
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return 'Pending Date';
    return date.toLocaleDateString('en-US', {
      year: 'numeric', month: 'long', day: 'numeric'
    });
  };

  return (
    <div className="portal-grid">
      {/* Side Tabs Cockpit */}
      <div className="dashboard-nav">
        <GlassCard style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '15px'}}>
          <div style={{ textAlign: 'center', padding: '15px 0' }}>
            <div style={{
              width: '90px',
              height: '180px',
              background: 'var(--primary-glow)',
              borderRadius: '40% 60% 70% 30% / 40% 50% 60% 50%',
              margin: '0 auto 15px auto',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '36px',
              boxShadow: '0 8px 24px rgba(255, 0, 127, 0.3)'
            }}>
              💻
            </div>
            <h3 style={{ fontSize: '18px', fontWeight: '800' }}>Employee Panel</h3>
            <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Welcome to your workspace</span>
          </div>

          <button 
            onClick={() => setActiveTab('profile')} 
            className={`dash-tab-btn ${activeTab === 'profile' ? 'active' : ''}`}
          >
            <User size={16} />
            <span>Profile & Attendance</span>
          </button>
          
          <button 
            onClick={() => setActiveTab('invoices')} 
            className={`dash-tab-btn ${activeTab === 'invoices' ? 'active' : ''}`}
          >
            <CreditCard size={16} />
            <span>Invoices & Payments</span>
          </button>

          <button 
            onClick={() => setActiveTab('payslips')} 
            className={`dash-tab-btn ${activeTab === 'payslips' ? 'active' : ''}`}
          >
            <History size={16} />
            <span>e-Slip Salary History</span>
          </button>
        </GlassCard>
      </div>

      {/* Primary Dashboard Cockpit Content */}
      <div className="dashboard-content">
        
        {/* TAB 1: PROFILE & ATTENDANCE */}
        {activeTab === 'profile' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
            <GlassCard style={{maxheight: '90px'}}>
              <h2 style={{ fontSize: '22px', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Sparkles size={20} style={{ color: 'var(--neon-cyan)' }} />
                <span>My Profile</span>
              </h2>

              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                gap: '20px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '12px', padding: '10px', color: 'var(--neon-magenta)' }}><User size={18} /></div>
                  <div>
                    <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Legal Name</span>
                    <div style={{ fontSize: '15px', fontWeight: 600 }}>{user?.name}</div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '12px', padding: '10px', color: 'var(--neon-cyan)' }}><Mail size={18} /></div>
                  <div>
                    <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Work Email</span>
                    <div style={{ fontSize: '15px', fontWeight: 600 }}>{user?.email}</div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '12px', padding: '10px', color: '#ffb700' }}><Phone size={18} /></div>
                  <div>
                    <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Phone Connection</span>
                    <div style={{ fontSize: '15px', fontWeight: 600 }}>{user?.phone || 'Not Configured'}</div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '12px', padding: '10px', color: 'var(--neon-green)' }}><Award size={18} /></div>
                  <div>
                    <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Department & Unit</span>
                    <div style={{ fontSize: '15px', fontWeight: 600 }}>{user?.department || 'Staff'}</div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '12px', padding: '10px', color: '#0072ff' }}><DollarSign size={18} /></div>
                  <div>
                    <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Base salary basis</span>
                    <div style={{ fontSize: '15px', fontWeight: 600 }}>NRP {user?.baseSalary}/mo</div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '12px', padding: '10px', color: 'var(--neon-purple)' }}><Calendar size={18} /></div>
                  <div>
                    <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Registered Joining Date</span>
                    <div style={{ fontSize: '15px', fontWeight: 600 }}>{user?.joiningDate ? formatDate(user.joiningDate) : 'Pending Date'}</div>
                  </div>
                </div>
              </div>
            </GlassCard>

            <GlassCard>
              <h2 style={{ fontSize: '22px', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Calendar size={20} style={{ color: 'var(--neon-magenta)' }} />
                <span>Attendance History</span>
              </h2>

              {attendance.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '30px', color: 'var(--text-secondary)' }}>
                  <ShieldAlert size={40} style={{ color: '#ffb700', marginBottom: '10px' }} />
                  <p>No attendance logs entered for your profile yet.</p>
                </div>
              ) : (
                <div className="liquid-table-container"style={{ maxHeight: '150px', overflow: 'auto' }}>
                  <table className="liquid-table">
                    <thead>
                      <tr>
                        <th>Working Date</th>
                        <th>Status Flag</th>
                        <th>Work Hours</th>
                      </tr>
                    </thead>
                    <tbody>
                      {attendance.map((att) => (
                        <tr key={att._id}>
                          <td style={{ fontWeight: 600 }}>{formatDate(att.date)}</td>
                          <td>
                            <span className={`badge badge-${att.status.toLowerCase()}`}>
                              {att.status}
                            </span>
                          </td>
                          <td style={{ fontFamily: 'monospace', fontWeight: 'bold' }}>{att.hoursWorked} hrs</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </GlassCard>
          </div>
        )}

        {/* TAB 2: INVOICES & PAYMENTS */}
        {activeTab === 'invoices' && (
          <GlassCard>
            <h2 style={{ fontSize: '22px', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <CreditCard size={20} style={{ color: 'var(--neon-cyan)' }} />
              <span>Invoices & Reclaiming Accounts</span>
            </h2>

            {invoices.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '30px', color: 'var(--text-secondary)' }}>
                <CheckCircle2 size={40} style={{ color: 'var(--neon-green)', marginBottom: '10px' }} />
                <p>Excellent! You have no outstanding invoices to settle.</p>
              </div>
            ) : (
              <div className="liquid-table-container" style={{ maxHeight: '550px', overflow: 'auto' }}>
                <table className="liquid-table">
                  <thead>
                    <tr>
                      <th>Invoice ID</th>
                      <th>Detail Description</th>
                      <th>Settlement Due Date</th>
                      <th>Billed Cost</th>
                      <th>Ledger Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoices.map((inv) => (
                      <tr key={inv._id}>
                        <td style={{ fontWeight: 600, color: 'var(--neon-cyan)' }}>{inv.invoiceNumber}</td>
                        <td style={{ maxWidth: '220px', fontSize: '13px', color: 'var(--text-secondary)' }}>{inv.description}</td>
                        <td>{formatDate(inv.dueDate)}</td>
                        <td style={{ fontWeight: 700 }}>NRP {inv.amount.toFixed(2)}</td>
                        <td>
                          <span className={`badge badge-${inv.status.toLowerCase()}`}>
                            {inv.status}
                          </span>
                        </td>
                        <td>
                          {inv.status === 'Unpaid' ? (
                            <button 
                              onClick={() => openPaymentModal(inv)}
                              className="liquid-button liquid-button-secondary"
                              style={{ padding: '6px 14px', fontSize: '11px', borderRadius: '15px' }}
                            >
                              Pay Now
                            </button>
                          ) : (
                            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                              Paid via {inv.paymentMethod || 'Web Ledger'}<br/>
                              {inv.paidAt && new Date(inv.paidAt).toLocaleDateString()}
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </GlassCard>
        )}

        {/* TAB 3: SALARY SLIP HISTORY */}
        {activeTab === 'payslips' && (
          <GlassCard>
            <h2 style={{ fontSize: '22px', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <FileText size={20} style={{ color: 'var(--neon-magenta)' }} />
              <span>E-Slips Payroll Ledger</span>
            </h2>

            {payslips.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '30px', color: 'var(--text-secondary)' }}>
                <Clock size={40} style={{ color: 'var(--neon-cyan)', marginBottom: '10px' }} />
                <p>Your calculated e-slips will populate here upon administrator approval.</p>
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '20px' }}>
                {payslips.map((slip) => (
                  <GlassCard key={slip._id} style={{ 
                    background: 'rgba(255,255,255,0.02)',
                    border: '1px solid rgba(255,255,255,0.06)',
                    borderRadius: '16px',
                    padding: '24px'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '15px', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '12px' }}>
                      <div>
                        <h4 style={{ fontSize: '16px', fontWeight: 800 }}>Pay Period: {slip.month}</h4>
                        <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Released {formatDate(slip.generatedDate)}</span>
                      </div>
                      <div style={{
                        fontSize: '22px',
                        fontWeight: 800,
                        background: 'linear-gradient(90deg, var(--neon-cyan), var(--neon-green))',
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent'
                      }}>
                        NRP {slip.netSalary.toFixed(2)}
                      </div>
                    </div>

                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
                      gap: '15px',
                      fontSize: '13px'
                    }}>
                      <div>
                        <span style={{ color: 'var(--text-secondary)', display: 'block', fontSize: '11px' }}>Base Contract Salary</span>
                        <strong>NRP {slip.baseSalary.toFixed(2)}</strong>
                      </div>
                      <div>
                        <span style={{ color: 'var(--text-secondary)', display: 'block', fontSize: '11px' }}>Additional Allowances</span>
                        <strong style={{ color: 'var(--neon-green)' }}>+NRP {slip.allowances.toFixed(2)}</strong>
                      </div>
                      <div>
                        <span style={{ color: 'var(--text-secondary)', display: 'block', fontSize: '11px' }}>Absence Deductions</span>
                        <strong style={{ color: 'var(--neon-red)' }}>-NRP {slip.deductions.toFixed(2)}</strong>
                      </div>
                      <div>
                        <span style={{ color: 'var(--text-secondary)', display: 'block', fontSize: '11px' }}>Total Present Days</span>
                        <strong>    {slip.totalPresentDays} days</strong>
                      </div>
                    </div>
                  </GlassCard>
                ))}
              </div>
            )}
          </GlassCard>
        )}
      </div>
      {/* 
         VIRTUAL LIQUID CREDIT CARD PAYMENT GATEWAY MODAL
       */}
      {paymentModalOpen && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, width: '100%', height: '100%',
          background: 'rgba(5, 7, 22, 0.85)',
          backdropFilter: 'blur(15px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 999, padding: '20px'
        }}>
          <GlassCard className="liquid-card" style={{
            width: '100%', maxWidth: '480px',
            animation: 'none', borderRadius: '24px', padding: '30px'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px', alignItems: 'center' }}>
              <h3 style={{ fontSize: '20px', fontFamily: 'Outfit' }}>Payment Ledger Portal</h3>
              <button 
                onClick={() => setPaymentModalOpen(false)}
                style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '16px' }}
              >
                ✕
              </button>
            </div>

            {payingState !== 'success' ? (
              <form onSubmit={handlePaymentSubmit}>
                
                {/* Visual Morphing Credit Card Element */}
                <div className="virtual-card-wrapper">
                  <div className={`virtual-card ${isFlipped ? 'flipped' : ''}`}>
                    
                    {/* FRONT OF CREDIT CARD */}
                    <div className="card-face card-front">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <span style={{ fontWeight: 800, fontSize: '14px', letterSpacing: '0.05em' }}>LIQUID LEDGER</span>
                        <span style={{ fontSize: '20px' }}>💧</span>
                      </div>
                      
                      <div style={{ fontSize: '18px', letterSpacing: '0.12em', fontWeight: 600, margin: '20px 0' }}>
                        {cardNumber || '•••• •••• •••• ••••'}
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <div>
                          <span style={{ fontSize: '8px', textTransform: 'uppercase', color: 'rgba(255,255,255,0.6)', display: 'block' }}>Cardholder Name</span>
                          <span style={{ fontSize: '13px', fontWeight: 500 }}>{cardHolder || 'SARAH CONNOR'}</span>
                        </div>
                        <div>
                          <span style={{ fontSize: '8px', textTransform: 'uppercase', color: 'rgba(255,255,255,0.6)', display: 'block' }}>Expiry</span>
                          <span style={{ fontSize: '13px', fontWeight: 500 }}>{cardExpiry || 'MM/YY'}</span>
                        </div>
                      </div>
                    </div>

                    {/* BACK OF CREDIT CARD */}
                    <div className="card-face card-back">
                      <div style={{ width: '100%', height: '35px', background: '#050716', margin: '10px -24px 0 -24px' }}></div>
                      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '30px' }}>
                        <div style={{ background: '#ffffff', color: '#0d0f1e', padding: '6px 12px', borderRadius: '4px', fontFamily: 'monospace', fontWeight: 'bold', fontSize: '14px' }}>
                          {cardCvv || '•••'}
                        </div>
                      </div>
                      <div style={{ fontSize: '8px', color: 'rgba(255,255,255,0.5)', marginTop: '20px', textAlign: 'center' }}>
                        This virtual checkout ledger is protected by 256-bit fluid encryption algorithms.
                      </div>
                    </div>

                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', background: 'rgba(255,255,255,0.03)', padding: '12px 16px', borderRadius: '12px', marginBottom: '20px', border: '1px solid rgba(255,255,255,0.05)' }}>
                  <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Invoice Due:</span>
                  <strong style={{ color: 'var(--neon-cyan)' }}>${selectedInvoice?.amount.toFixed(2)}</strong>
                </div>

                <div className="liquid-input-wrapper">
                  <span className="liquid-input-label">Credit Card Number</span>
                  <input 
                    type="text" 
                    className="liquid-input" 
                    placeholder="4111 2222 3333 4444"
                    maxLength={19}
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    onFocus={() => setIsFlipped(false)}
                    required
                  />
                  <CreditCard className="input-icon" size={16} />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                  <div className="liquid-input-wrapper">
                    <span className="liquid-input-label">Expiry Date</span>
                    <input 
                      type="text" 
                      className="liquid-input" 
                      placeholder="MM/YY"
                      maxLength={5}
                      value={cardExpiry}
                      onChange={(e) => setCardExpiry(e.target.value)}
                      onFocus={() => setIsFlipped(false)}
                      style={{ paddingLeft: '14px' }}
                      required
                    />
                  </div>

                  <div className="liquid-input-wrapper">
                    <span className="liquid-input-label">CVV Key</span>
                    <input 
                      type="password" 
                      className="liquid-input" 
                      placeholder="•••"
                      maxLength={3}
                      value={cardCvv}
                      onChange={(e) => setCardCvv(e.target.value)}
                      onFocus={() => setIsFlipped(true)}
                      onBlur={() => setIsFlipped(false)}
                      style={{ paddingLeft: '14px' }}
                      required
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="liquid-button liquid-button-secondary"
                  disabled={payingState === 'processing'}
                  style={{ width: '100%', padding: '16px' }}
                >
                  <span>
                    {payingState === 'processing' ? 'Encrypting Connection...' : `Settle Ledger Balance ($${selectedInvoice?.amount})`}
                  </span>
                </button>

              </form>
            ) : (
              <div style={{ textAlign: 'center', padding: '40px 10px' }}>
                <div style={{
                  width: '60px', height: '60px',
                  background: 'rgba(0, 255, 170, 0.15)',
                  border: '2.5px solid var(--neon-green)',
                  borderRadius: '50%',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  margin: '0 auto 20px auto',
                  color: 'var(--neon-green)', fontSize: '32px'
                }}>
                  ✓
                </div>
                <h4 style={{ fontSize: '20px', fontWeight: 800, marginBottom: '8px' }}>Payment Dispatched</h4>
                <p style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>
                  The cryptographic ledger settled the balance successfully.
                </p>
              </div>
            )}
          </GlassCard>
        </div>
      )}

    </div>
  );
};

export default UserPortal;
