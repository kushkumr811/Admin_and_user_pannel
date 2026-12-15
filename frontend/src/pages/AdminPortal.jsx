import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import GlassCard from '../components/GlassCard';
import { 
  Users, Calendar, Calculator, FileSpreadsheet, Plus, Edit, Trash2, 
  Mail, Send, Award, Phone, ShieldCheck, Clock, UserPlus, DollarSign,
  AlertTriangle, FileText, Check, History
} from 'lucide-react';

const AdminPortal = () => {
  const { token, showToast } = useAuth();
  const [activeTab, setActiveTab] = useState('users'); // 'users' | 'attendance' | 'payroll' | 'invoices'

  // Global Data lists
  const [users, setUsers] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState(null); // null => no search, show all
  const [payslips, setPayslips] = useState([]);

  // ==========================================
  // MODALS & FORMS STATES
  // ==========================================
  
  // User CRUD States
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null); // null means create mode
  const [userName, setUserName] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [userPassword, setUserPassword] = useState('');
  const [userRole, setUserRole] = useState('user');
  const [userBaseSalary, setUserBaseSalary] = useState(3000);
  const [userHourlyRate, setUserHourlyRate] = useState(20);
  const [userPhone, setUserPhone] = useState('');
  const [userDepartment, setUserDepartment] = useState('Engineering');

  // Attendance Posting States
  const [attDate, setAttDate] = useState(new Date().toISOString().split('T')[0]);
  const [attStatuses, setAttStatuses] = useState({}); // userId -> {status, hours}

  // Invoice CRUD States
  const [invoiceModalOpen, setInvoiceModalOpen] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState(null); // null means create mode
  const [invUserId, setInvUserId] = useState('');
  const [invAmount, setInvAmount] = useState('');
  const [invDescription, setInvDescription] = useState('');
  const [invDueDate, setInvDueDate] = useState('');
  const [invStatus, setInvStatus] = useState('Unpaid');

  // Salary payroll States
  const [selectedPayUser, setSelectedPayUser] = useState('');
  const [selectedPayMonth, setSelectedPayMonth] = useState('2026-05');
  const [calculatedBreakdown, setCalculatedBreakdown] = useState(null);
  const [customAllowance, setCustomAllowance] = useState(0);
  const [customDeduction, setCustomDeduction] = useState(0);
  const [payrollLoading, setPayrollLoading] = useState(false);
  const [sendingEmailState, setSendingEmailState] = useState(false);

  // ==========================================
  // DATA ACTIONS
  // ==========================================

  const fetchAllData = async () => {
    try {
      const headers = { 'Authorization': `Bearer ${token}` };
      
      const [userRes, invRes, attRes, slipRes] = await Promise.all([
        fetch('/api/admin/users', { headers }),
        fetch('/api/admin/invoices', { headers }),
        fetch('/api/admin/attendance', { headers }),
        fetch('/api/admin/payslips', { headers })
      ]);

      if (userRes.ok) {
        const usersList = await userRes.json();
        setUsers(usersList);
        if (usersList.length > 0) {
          setInvUserId(usersList[0]._id);
          setSelectedPayUser(usersList[0]._id);
          
          // Seed attendance mapping on load
          const freshAttStatuses = {};
          usersList.forEach(u => {
            freshAttStatuses[u._id] = { status: 'Present', hours: 8 };
          });
          setAttStatuses(freshAttStatuses);
        }
      }
      if (invRes.ok) setInvoices(await invRes.json());
      if (attRes.ok) setAttendanceRecords(await attRes.json());
      if (slipRes.ok) setPayslips(await slipRes.json());
    } catch (err) {
      console.error('[Admin Dashboard Fetch Fail]:', err);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, [token]);

  // Handle User CRUD Submission
  const handleUserSubmit = async (e) => {
    e.preventDefault();
    if (!userName || !userEmail || (!editingUser && !userPassword)) {
      showToast('Name, email, and password are required coordinates.', 'error');
      return;
    }

    const payload = {
      name: userName.trim(),
      email: userEmail.trim().toLowerCase(),
      role: userRole,
      baseSalary: userBaseSalary,
      hourlyRate: userHourlyRate,
      phone: userPhone.trim(),
      department: userDepartment
    };
    if (userPassword) payload.password = userPassword.trim();

    try {
      const method = editingUser ? 'PUT' : 'POST';
      const endpoint = editingUser ? `/api/admin/users/${editingUser._id}` : '/api/admin/users';
      
      const response = await fetch(endpoint, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      const data = await response.json();

      if (response.ok) {
        showToast(editingUser ? 'Profile updated!' : 'Employee registered!', 'success');
        setUserModalOpen(false);
        fetchAllData();
      } else {
        throw new Error(data.message || 'Operation failed');
      }
    } catch (error) {
      showToast(error.message, 'error');
    }
  };

  const openUserCreate = () => {
    setEditingUser(null);
    setUserName('');
    setUserEmail('');
    setUserPassword('');
    setUserRole('user');
    setUserBaseSalary(3000);
    setUserHourlyRate(20);
    setUserPhone('');
    setUserDepartment('Engineering');
    setUserModalOpen(true);
  };

  const openUserEdit = (user) => {
    setEditingUser(user);
    setUserName(user.name);
    setUserEmail(user.email);
    setUserPassword('');
    setUserRole(user.role);
    setUserBaseSalary(user.baseSalary);
    setUserHourlyRate(user.hourlyRate);
    setUserPhone(user.phone || '');
    setUserDepartment(user.department || 'Engineering');
    setUserModalOpen(true);
  };

  const handleDeleteUser = async (userId) => {
    if (!window.confirm('WARNING: Proceeding will purge this profile along with their full attendance registry, bills, and payroll payslips. Execute delete?')) {
      return;
    }

    try {
      const response = await fetch(`/api/admin/users/${userId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        showToast('Profile permanently purged.', 'success');
        fetchAllData();
      } else {
        const data = await response.json();
        throw new Error(data.message || 'Deletion failed');
      }
    } catch (error) {
      showToast(error.message, 'error');
    }
  };

  // Handle Attendance Posting
  const handlePostAttendance = async () => {
    try {
      const promises = Object.keys(attStatuses).map(async (userId) => {
        const { status, hours } = attStatuses[userId];
        return fetch('/api/admin/attendance', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            user: userId,
            date: attDate,
            status,
            hoursWorked: hours
          })
        });
      });

      await Promise.all(promises);
      showToast(`Attendance registry for ${attDate} successfully synchronized!`, 'success');
      fetchAllData();
    } catch (error) {
      showToast('Synchronization error occurred.', 'error');
    }
  };

  // Handle Invoice CRUD
  const handleInvoiceSubmit = async (e) => {
    e.preventDefault();
    if (!invUserId || !invAmount || !invDescription || !invDueDate) {
      showToast('Please specify all invoice values.', 'error');
      return;
    }

    const payload = {
      user: invUserId,
      amount: invAmount,
      description: invDescription,
      dueDate: invDueDate,
      status: invStatus
    };

    try {
      const method = editingInvoice ? 'PUT' : 'POST';
      const endpoint = editingInvoice ? `/api/admin/invoices/${editingInvoice._id}` : '/api/admin/invoices';

      const response = await fetch(endpoint, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      const data = await response.json();

      if (response.ok) {
        showToast(editingInvoice ? 'Invoice card updated!' : 'Invoice created successfully!', 'success');
        setInvoiceModalOpen(false);
        fetchAllData();
      } else {
        throw new Error(data.message || 'Operation failed');
      }
    } catch (error) {
      showToast(error.message, 'error');
    }
  };

  const openInvoiceCreate = () => {
    setEditingInvoice(null);
    setInvAmount('');
    setInvDescription('');
    setInvDueDate('');
    setInvStatus('Unpaid');
    if (users.length > 0) setInvUserId(users[0]._id);
    setInvoiceModalOpen(true);
  };

  const openInvoiceEdit = (invoice) => {
    setEditingInvoice(invoice);
    setInvUserId(invoice.user?._id || invoice.user);
    setInvAmount(invoice.amount);
    setInvDescription(invoice.description);
    setInvDueDate(new Date(invoice.dueDate).toISOString().split('T')[0]);
    setInvStatus(invoice.status);
    setInvoiceModalOpen(true);
  };

  const handleDeleteInvoice = async (invoiceId) => {
    if (!window.confirm('Delete this invoice card permanently?')) return;

    try {
      const response = await fetch(`/api/admin/invoices/${invoiceId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        showToast('Invoice removed.', 'success');
        fetchAllData();
      } else {
        const data = await response.json();
        throw new Error(data.message || 'Deletion failed');
      }
    } catch (error) {
      showToast(error.message, 'error');
    }
  };

  // Salary Breakdown Payroll Logic
  const handleCalculateSalary = async () => {
    if (!selectedPayUser || !selectedPayMonth) {
      showToast('Select employee', 'error');
      return;
    }

    setPayrollLoading(true);
    setCalculatedBreakdown(null);

    try {
      const response = await fetch('/api/admin/salary/calculate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ user: selectedPayUser, month: selectedPayMonth })
      });

      const data = await response.json();

      if (response.ok) {
        setCalculatedBreakdown(data);
        showToast('Salary calculations resolved!', 'success');
      } else {
        throw new Error(data.message || 'Payroll calculations failed');
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setPayrollLoading(false);
    }
  };

  // Issue e-Slip email directly
  const handleIssuePaySlip = async () => {
    if (!calculatedBreakdown) return;

    setSendingEmailState(true);

    // Calculate net salary: Salary for payable days + Overtime + Custom Allowance - Custom Deduction
    const netSalary = Math.round((
      calculatedBreakdown.calculation.salaryForPayableDays + 
      calculatedBreakdown.calculation.overtimePay + 
      Number(customAllowance) - 
      Number(customDeduction)
    ) * 100) / 100;

    const totalDeductions = Number(customDeduction);

    const payload = {
      user: calculatedBreakdown.user._id,
      month: calculatedBreakdown.monthString,
      baseSalary: calculatedBreakdown.calculation.salaryForPayableDays,
      allowances: calculatedBreakdown.calculation.overtimePay + Number(customAllowance),
      deductions: totalDeductions,
      netSalary,
      totalPresentDays: calculatedBreakdown.calculation.presentDays
    };

    try {
      const response = await fetch('/api/admin/payslip/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      const data = await response.json();

      if (response.ok) {
        showToast('e-Slip sealed and sent successfully!', 'success');
        setCalculatedBreakdown(null);
        setCustomAllowance(0);
        setCustomDeduction(0);
        fetchAllData();
      } else {
        throw new Error(data.message || 'e-Slip processing error');
      }
    } catch (error) {
      showToast(error.message, 'error');
    } finally {
      setSendingEmailState(false);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return 'Pending Date';
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return 'Pending Date';
    return date.toLocaleDateString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric'
    });
  };

  const getUserForRecord = (record) => {
    if (!record.user) return { name: 'Unknown', email: '' };
    if (typeof record.user === 'object') {
      return record.user;
    }
    const found = users.find(u => u._id === record.user);
    return found || { name: `Employee (${record.user})`, email: '' };
  };

  const handleDownloadPdf = (slip) => {
    const emp = (slip.user && typeof slip.user === 'object') ? slip.user : (users.find(u => u._id === slip.user) || { name: 'Unknown Employee', email: '' });
    const empName = emp?.name || 'Employee';
    const empEmail = emp?.email || 'N/A';
    const empDept = emp?.department || 'Operations';
    
    const printWindow = window.open('', '_blank', 'width=800,height=900');
    
    const dateFormatted = new Date(slip.generatedDate || Date.now()).toLocaleDateString('en-US', {
      year: 'numeric', month: 'long', day: 'numeric'
    });

    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>e-Slip-${slip.month}-${empName.replace(/ /g, '_')}</title>
        <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;600;800&family=Inter:wght@300;400;600;700&display=swap" rel="stylesheet">
        <style>
          @page {
            size: A4;
            margin: 20mm;
          }
          body {
            font-family: 'Inter', sans-serif;
            color: #0f172a;
            background-color: #ffffff;
            margin: 0;
            padding: 0;
            line-height: 1.5;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          .container {
            width: 100%;
            max-width: 800px;
            margin: 0 auto;
          }
          .header {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            border-bottom: 2px solid #f1f5f9;
            padding-bottom: 25px;
            margin-bottom: 30px;
          }
          .logo-area {
            display: flex;
            flex-direction: column;
          }
          .org-name {
            font-family: 'Outfit', sans-serif;
            font-size: 24px;
            font-weight: 800;
            letter-spacing: -0.02em;
            color: #7c3aed;
          }
          .org-sub {
            font-size: 10px;
            text-transform: uppercase;
            letter-spacing: 0.15em;
            color: #64748b;
            margin-top: 4px;
            font-weight: 600;
          }
          .doc-title {
            text-align: right;
          }
          .doc-title h1 {
            font-family: 'Outfit', sans-serif;
            font-size: 26px;
            font-weight: 800;
            margin: 0;
            color: #1e1b4b;
            letter-spacing: -0.02em;
          }
          .doc-title p {
            font-size: 12px;
            color: #64748b;
            margin: 6px 0 0 0;
            font-weight: 500;
          }
          .details-section {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 40px;
            margin-bottom: 40px;
          }
          .meta-box h3 {
            font-family: 'Outfit', sans-serif;
            font-size: 12px;
            text-transform: uppercase;
            letter-spacing: 0.05em;
            color: #475569;
            border-bottom: 1px solid #e2e8f0;
            padding-bottom: 6px;
            margin-top: 0;
            margin-bottom: 12px;
          }
          .meta-item {
            display: flex;
            justify-content: space-between;
            font-size: 13px;
            margin-bottom: 8px;
          }
          .meta-label {
            color: #64748b;
            font-weight: 500;
          }
          .meta-value {
            color: #0f172a;
            font-weight: 600;
          }
          .particulars-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 40px;
          }
          .particulars-table th {
            font-family: 'Outfit', sans-serif;
            background-color: #f8fafc;
            color: #475569;
            text-align: left;
            padding: 12px 16px;
            font-size: 11px;
            text-transform: uppercase;
            letter-spacing: 0.05em;
            border-bottom: 2px solid #e2e8f0;
          }
          .particulars-table td {
            padding: 14px 16px;
            border-bottom: 1px solid #f1f5f9;
            font-size: 13px;
          }
          .addition {
            color: #10b981;
            font-weight: 600;
          }
          .deduction {
            color: #ef4444;
            font-weight: 600;
          }
          .totals-container {
            display: flex;
            justify-content: flex-end;
            margin-bottom: 50px;
          }
          .totals-box {
            width: 100%;
            max-width: 320px;
            background-color: #f8fafc;
            border-radius: 12px;
            padding: 20px;
            border: 1px solid #e2e8f0;
          }
          .total-row {
            display: flex;
            justify-content: space-between;
            font-size: 13px;
            margin-bottom: 10px;
          }
          .total-row.grand-total {
            border-top: 2px dashed #cbd5e1;
            padding-top: 12px;
            margin-top: 12px;
            margin-bottom: 0;
          }
          .total-row.grand-total .total-label {
            font-family: 'Outfit', sans-serif;
            font-size: 16px;
            font-weight: 800;
            color: #1e1b4b;
          }
          .total-row.grand-total .total-value {
            font-family: 'Outfit', sans-serif;
            font-size: 18px;
            font-weight: 800;
            color: #7c3aed;
          }
          .footer-section {
            border-top: 2px solid #f1f5f9;
            padding-top: 30px;
            display: flex;
            justify-content: space-between;
            align-items: center;
          }
          .signature-box {
            text-align: center;
            width: 150px;
          }
          .signature-line {
            border-bottom: 1px solid #cbd5e1;
            margin-bottom: 6px;
            height: 35px;
          }
          .signature-label {
            font-size: 11px;
            color: #64748b;
            font-weight: 500;
          }
          .stamp-box {
            display: flex;
            flex-direction: column;
            font-size: 10px;
            color: #94a3b8;
            max-width: 350px;
          }
          .stamp-badge {
            display: inline-block;
            background-color: rgba(124, 58, 237, 0.05);
            color: #7c3aed;
            font-weight: 600;
            border: 1px solid rgba(124, 58, 237, 0.15);
            border-radius: 8px;
            padding: 8px 12px;
            margin-bottom: 8px;
            font-size: 9px;
            letter-spacing: 0.05em;
            text-transform: uppercase;
            text-align: center;
          }
        </style>
      </head>
      <body>
        <div class="container">
          
          <div class="header">
            <div class="logo-area">
              <span class="org-name">LIQUIDMORPHISM PORTAL</span>
              <span class="org-sub">Corporate Payroll Ledger Service</span>
            </div>
            <div class="doc-title">
              <h1>ELECTRONIC PAYSLIP</h1>
              <p>Accounting Period: <strong>${slip.month}</strong></p>
            </div>
          </div>

          <div class="details-section">
            <div class="meta-box">
              <h3>Employee Particulars</h3>
              <div class="meta-item">
                <span class="meta-label">Full Legal Name:</span>
                <span class="meta-value">${empName}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">Email Address:</span>
                <span class="meta-value">${empEmail}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">Department / Unit:</span>
                <span class="meta-value">${empDept}</span>
              </div>
            </div>

            <div class="meta-box">
              <h3>Slip Authority & Dates</h3>
              <div class="meta-item">
                <span class="meta-label">Release Ledger Date:</span>
                <span class="meta-value">${dateFormatted}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">Authorizing Admin:</span>
                <span class="meta-value">Kush Kumar Patel</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">e-Slip Token ID:</span>
                <span class="meta-value" style="font-family: monospace; font-size: 11px;">${slip._id}</span>
              </div>
            </div>
          </div>

          <table class="particulars-table">
            <thead>
              <tr>
                <th style="width: 70%">Payroll Item Description</th>
                <th style="text-align: right; width: 30%">Amount</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Base Standard Salary (Monthly Contract Contract Basis)</td>
                <td style="text-align: right;" class="addition">NRP ${slip.baseSalary.toFixed(2)}</td>
              </tr>
              <tr>
                <td>System Allowances & Bonuses (OT Hours included)</td>
                <td style="text-align: right;" class="addition">+NRP ${slip.allowances.toFixed(2)}</td>
              </tr>
              <tr>
                <td>Standard Deductions (Absence Penalties & Salary Taxes)</td>
                <td style="text-align: right;" class="deduction">-NRP ${slip.deductions.toFixed(2)}</td>
              </tr>
            </tbody>
          </table>

          <div class="totals-container">
            <div class="totals-box">
              <div class="total-row">
                <span class="total-label" style="color: #64748b;">Subtotal Earnings:</span>
                <span class="total-value" style="font-weight: 600;">NRP ${(slip.baseSalary + slip.allowances).toFixed(2)}</span>
              </div>
              <div class="total-row">
                <span class="total-label" style="color: #64748b;">Standard Deductions:</span>
                <span class="total-value" style="font-weight: 600; color: #ef4444;">-NRP ${slip.deductions.toFixed(2)}</span>
              </div>
              <div class="total-row grand-total">
                <span class="total-label">Net Credited:</span>
                <span class="total-value">NRP ${slip.netSalary.toFixed(2)}</span>
              </div>
            </div>
          </div>

          <div class="footer-section">
            <div class="stamp-box">
              <div class="stamp-badge">🔒 SECURED BY LIQUIDMORPHISM CRYPTO-LEDGER</div>
              <div>This e-slip is computationally sealed and authenticated. Any modification voided the payroll ledger key signature automatically.</div>
              <div style="margin-top: 6px;">Total active days registered for this period: <strong>${slip.totalPresentDays} days</strong>.</div>
            </div>
            
            <div class="signature-box">
              <div class="signature-line" style="font-family: 'Outfit', sans-serif; font-size: 11px; padding-top: 20px; font-weight: 600; color: #7c3aed;">
                Kush Kumar Patel
              </div>
              <div class="signature-label">Authorized Signature</div>
            </div>
          </div>

        </div>

        <script>
          window.onload = function() {
            setTimeout(function() {
              window.print();
            }, 300);
          }
        </script>
      </body>
      </html>
    `;

    printWindow.document.open();
    printWindow.document.write(htmlContent);
    printWindow.document.close();
  };

  // Search handler for attendance history
  const handleSearch = () => {
    const q = (searchQuery || '').trim().toLowerCase();
    if (!q) {
      setSearchResults(null);
      return;
    }
    const matched = attendanceRecords.filter(att => {
      const u = getUserForRecord(att);
      const name = (u.name || '').toLowerCase();
      const email = (u.email || '').toLowerCase();
      return name.includes(q) || email.includes(q) || (att.user && String(att.user).toLowerCase().includes(q));
    });
    setSearchResults(matched);
  };

  const downloadAttendanceCsv = (records) => {
    if (!records || records.length === 0) {
      alert('No attendance records to download.');
      return;
    }
    const rows = [['Employee Name','Email','Date','Status','Hours']];
    records.forEach(att => {
      const u = getUserForRecord(att);
      rows.push([u.name || '', u.email || '', att.date || '', att.status || '', att.hoursWorked || 0]);
    });
    const csv = rows.map(r => r.map(c => '"' + String(c).replace(/"/g,'""') + '"').join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `attendance_records_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const downloadAttendancePdf = (records) => {
    if (!records || records.length === 0) {
      alert('No attendance records to download.');
      return;
    }
    const printWindow = window.open('', '_blank', 'width=800,height=900');
    const rowsHtml = records.map(att => {
      const u = getUserForRecord(att);
      return `<tr><td style="padding:8px;border-bottom:1px solid #eee">${u.name}</td><td style="padding:8px;border-bottom:1px solid #eee">${u.email||'N/A'}</td><td style="padding:8px;border-bottom:1px solid #eee">${formatDate(att.date)}</td><td style="padding:8px;border-bottom:1px solid #eee">${att.status}</td><td style="padding:8px;border-bottom:1px solid #eee">${att.hoursWorked} hrs</td></tr>`;
    }).join('');

    const html = `
      <!doctype html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Attendance Records</title>
        <style>
          body{font-family:Inter,Arial,Helvetica,sans-serif;color:#0f172a;padding:20px}
          table{width:100%;border-collapse:collapse}
          th{background:#f8fafc;padding:10px;text-align:left;border-bottom:2px solid #e2e8f0}
        </style>
      </head>
      <body>
        <h2>Attendance Records</h2>
        <table>
          <thead><tr><th>Employee</th><th>Email</th><th>Date</th><th>Status</th><th>Hours</th></tr></thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>
        <script>window.onload=function(){setTimeout(()=>window.print(),200);}</script>
      </body>
      </html>
    `;
    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();
  };

  return (
    <div className="portal-grid">
      {/* Side Navigation panel */}
      <div className="dashboard-nav">
        <GlassCard style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '15px' }}>
          <div style={{ textAlign: 'center', padding: '15px 0' }}>
            <div style={{
              width: '80px',
              height: '80px',
              background: 'var(--primary-glow)',
              borderRadius: '40% 60% 70% 30% / 40% 50% 60% 50%',
              margin: '0 auto 15px auto',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '36px',
              boxShadow: '0 8px 24px rgba(255, 0, 127, 0.3)'
            }}>
              ⚙️
            </div>
            <h3 style={{ fontSize: '18px', fontWeight: '800' }}>Admin Dashboard</h3>
            <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Kush Kumar Patel</span>
          </div>

          <button 
            onClick={() => setActiveTab('users')} 
            className={`dash-tab-btn ${activeTab === 'users' ? 'active' : ''}`}
          >
            <Users size={16} />
            <span>Employee Directory</span>
          </button>
          
          <button 
            onClick={() => setActiveTab('attendance')} 
            className={`dash-tab-btn ${activeTab === 'attendance' ? 'active' : ''}`}
          >
            <Calendar size={16} />
            <span>Attendance Registry</span>
          </button>

          <button 
            onClick={() => setActiveTab('attendance-history')} 
            className={`dash-tab-btn ${activeTab === 'attendance-history' ? 'active' : ''}`}
          >
            <History size={16} />
            <span>Attendance History</span>
          </button>

          <button 
            onClick={() => setActiveTab('payroll')} 
            className={`dash-tab-btn ${activeTab === 'payroll' ? 'active' : ''}`}
          >
            <Calculator size={16} />
            <span>Payroll Calculator</span>
          </button>

          <button 
            onClick={() => setActiveTab('payroll-ledger')} 
            className={`dash-tab-btn ${activeTab === 'payroll-ledger' ? 'active' : ''}`}
          >
            <FileText size={16} />
            <span>Payroll Ledger</span>
          </button>

          <button 
            onClick={() => setActiveTab('invoices')} 
            className={`dash-tab-btn ${activeTab === 'invoices' ? 'active' : ''}`}
          >
            <FileSpreadsheet size={16} />
            <span>Billing Invoices</span>
          </button>
        </GlassCard>
      </div>

      {/* Main Dash Cockpit Content */}
      <div className="dashboard-content">
        
        {/* TAB 1: EMPLOYEE DIRECTORY CRUD */}
        {activeTab === 'users' && (
          <GlassCard>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '15px' }}>
              <h2 style={{ fontSize: '22px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Users size={20} style={{ color: 'var(--neon-cyan)' }} />
                <span>Employee List</span>
              </h2>
              <button 
                onClick={openUserCreate}
                className="liquid-button"
                style={{ padding: '10px 20px', fontSize: '12px' }}
              >
                <Plus size={16} />
                <span>Register Employee</span>
              </button>
            </div>

            <div className="liquid-table-container" style={{ maxHeight: '350px', overflow: 'auto' }}>
              <table className="liquid-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Coordinates</th>
                    <th>Department</th>
                    <th>Base Salary</th>
                    <th>Role Mode</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map(u => (
                    <tr key={u._id}>
                      <td style={{ fontWeight: 600 }}>{u.name}</td>
                      <td style={{ fontSize: '13px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><Mail size={12} className="text-muted" />{u.email}</div>
                        {u.phone && <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--text-secondary)' }}><Phone size={12} className="text-muted" />{u.phone}</div>}
                      </td>
                      <td style={{ fontWeight: 500 }}>{u.department}</td>
                      <td>
                        <div style={{ fontWeight: 600 }}>NRP {u.baseSalary}/mo</div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>NRP {u.hourlyRate}/hr OT</div>
                      </td>
                      <td>
                        <span style={{
                          fontSize: '9px',
                          textTransform: 'uppercase',
                          fontWeight: 800,
                          padding: '2px 8px',
                          borderRadius: '12px',
                          background: u.role === 'admin' ? 'rgba(0, 240, 255, 0.1)' : 'rgba(255, 0, 127, 0.1)',
                          border: `1px solid ${u.role === 'admin' ? 'rgba(0, 240, 255, 0.2)' : 'rgba(255, 0, 127, 0.2)'}`,
                          color: u.role === 'admin' ? 'var(--neon-cyan)' : 'var(--neon-magenta)'
                        }}>
                          {u.role}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '10px' }}>
                          <button 
                            onClick={() => openUserEdit(u)}
                            className="liquid-button liquid-button-secondary"
                            style={{ padding: '6px 10px', fontSize: '10px', borderRadius: '8px' }}
                          >
                            <Edit size={12} />
                          </button>
                          <button 
                            onClick={() => handleDeleteUser(u._id)}
                            className="liquid-button liquid-button-danger"
                            style={{ padding: '6px 10px', fontSize: '10px', borderRadius: '8px' }}
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </GlassCard>
        )}

        {/* TAB 2: ATTENDANCE BOARD */}
        {activeTab === 'attendance' && (
          <GlassCard>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '15px' }}>
              <h2 style={{ fontSize: '22px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Calendar size={20} style={{ color: 'var(--neon-magenta)' }} />
                <span>Post Attendance</span>
              </h2>

              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Target Registry Date:</span>
                <input 
                  type="date" 
                  className="liquid-input" 
                  style={{ width: '160px', padding: '8px 12px', marginBottom: 0 }}
                  value={attDate}
                  onChange={(e) => setAttDate(e.target.value)}
                />
              </div>
            </div>

            {users.length === 0 ? (
              <p style={{ color: 'var(--text-secondary)', textAlign: 'center' }}>Register employees inside directory first.</p>
            ) : (
              <div>
                <div className="liquid-table-container"style={{ maxHeight: '305px', overflow: 'auto' }}>
                  <table className="liquid-table">
                    <thead>
                      <tr>
                        <th>Employee</th>
                        <th>Email Coordinate</th>
                        <th>Registered Status</th>
                        <th>Hours Worked Input</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map(u => {
                        const statusObj = attStatuses[u._id] || { status: 'Present', hours: 8 };
                        return (
                          <tr key={u._id}>
                            <td style={{ fontWeight: 600 }}>{u.name}</td>
                            <td style={{ color: 'var(--text-secondary)' }}>{u.email}</td>
                            <td>
                              <select 
                                className="liquid-select"
                                style={{ padding: '8px 12px', maxWidth: '140px', fontSize: '13px' }}
                                value={statusObj.status}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  const defaultHours = val === 'Present' ? 8 : 0;
                                  setAttStatuses(prev => ({
                                    ...prev,
                                    [u._id]: { status: val, hours: defaultHours }
                                  }));
                                }}
                              >
                                <option value="Present">Present</option>
                                <option value="Absent">Absent</option>
                                <option value="Leave">Leave</option>
                              </select>
                            </td>
                            <td>
                              <input 
                                type="number" 
                                className="liquid-input"
                                style={{ width: '80px', padding: '8px', marginBottom: 0, textAlign: 'center' }}
                                min={0} max={24}
                                value={statusObj.hours}
                                onChange={(e) => {
                                  const hoursVal = parseInt(e.target.value) || 0;
                                  setAttStatuses(prev => ({
                                    ...prev,
                                    [u._id]: { ...prev[u._id], hours: hoursVal }
                                  }));
                                }}
                                disabled={statusObj.status !== 'Present'}
                              />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button 
                    onClick={handlePostAttendance}
                    className="liquid-button"
                    style={{ padding: '12px 30px' }}
                  >
                    <Check size={16} />
                    <span>Synchronize Attendance Ledger</span>
                  </button>
                </div>
              </div>
            )}
          </GlassCard>
        )}

        {/* TAB 5: ATTENDANCE HISTORY BOARD */}
        {activeTab === 'attendance-history' && (
          <GlassCard>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '15px' }}>
              <h2 style={{ fontSize: '22px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                <History size={20} style={{ color: 'var(--neon-magenta)' }} />
                <span>Attendance History Ledger</span>
              </h2>
            </div>

            <div style={{ display: 'flex', gap: '10px', marginBottom: '12px', alignItems: 'center' }}>
              <input
                type="search"
                placeholder="Search by employee name or email"
                className="liquid-input"
                style={{ width: '320px', padding: '8px 12px' }}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') handleSearch(); }}
              />
              <button
                onClick={() => handleSearch()}
                className="liquid-button"
                style={{ padding: '8px 14px', fontSize: '13px' }}
              >
                Search
              </button>
              <button
                onClick={() => { setSearchQuery(''); setSearchResults(null); }}
                className="liquid-button liquid-button-secondary"
                style={{ padding: '8px 14px', fontSize: '13px' }}
              >
                Clear
              </button>

              <div style={{ marginLeft: 'auto', display: 'flex', gap: '8px' }}>
                <button
                  onClick={() => downloadAttendanceCsv(searchResults || attendanceRecords)}
                  className="liquid-button liquid-button-secondary"
                  style={{ padding: '8px 12px', fontSize: '13px' }}
                >
                  Download Excel
                </button>
                <button
                  onClick={() => downloadAttendancePdf(searchResults || attendanceRecords)}
                  className="liquid-button liquid-button-secondary"
                  style={{ padding: '8px 12px', fontSize: '13px' }}
                >
                  Download PDF
                </button>
              </div>
            </div>

            { (searchResults || attendanceRecords).length === 0 ? (
              <p style={{ color: 'var(--text-secondary)', textAlign: 'center' }}>No attendance records found in ledger.</p>
            ) : (
              <div className="liquid-table-container" style={{ maxHeight: '550px', overflow: 'auto' }}>
                <table className="liquid-table">
                  <thead>
                    <tr>
                      <th>Employee Name</th>
                      <th>Email Coordinate</th>
                      <th>Working Date</th>
                      <th>Status Flag</th>
                      <th>Work Hours</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(searchResults || attendanceRecords).map((att) => {
                      const emp = getUserForRecord(att);
                      return (
                        <tr key={att._id}>
                          <td style={{ fontWeight: 600 }}>{emp.name}</td>
                          <td style={{ color: 'var(--text-secondary)' }}>{emp.email || 'N/A'}</td>
                          <td style={{ fontWeight: 600 }}>{formatDate(att.date)}</td>
                          <td>
                            <span className={`badge badge-${att.status.toLowerCase()}`}>
                              {att.status}
                            </span>
                          </td>
                          <td style={{ fontFamily: 'monospace', fontWeight: 'bold' }}>{att.hoursWorked} hrs</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </GlassCard>
        )}

        {/* TAB 6: PAYROLL LEDGER BOARD */}
        {activeTab === 'payroll-ledger' && (
          <GlassCard>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '15px' }}>
              <h2 style={{ fontSize: '22px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                <FileText size={20} style={{ color: 'var(--neon-cyan)' }} />
                <span>E-Slips Payroll Ledger</span>
              </h2>
            </div>

            {payslips.length === 0 ? (
              <p style={{ color: 'var(--text-secondary)', textAlign: 'center' }}>No electronic payslips generated yet. Use the payroll calculator to issue slips.</p>
            ) : (
              <div className="liquid-table-container" style={{ maxHeight: '550px', overflow: 'auto' }}>
                <table className="liquid-table">
                  <thead>
                    <tr>
                      <th>Employee Name</th>
                      <th>Email Coordinate</th>
                      <th>Pay Month</th>
                      <th>Base Contract Salary</th>
                      <th>Allowances</th>
                      <th>Deductions</th>
                      <th>Net Credited Salary</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payslips.map((slip) => {
                      const emp = (slip.user && typeof slip.user === 'object') ? slip.user : (users.find(u => u._id === slip.user) || { name: 'Unknown', email: '', department: '' });
                      const empName = emp?.name || 'Unknown';
                      const empEmail = emp?.email || 'N/A';
                      return (
                        <tr key={slip._id}>
                          <td style={{ fontWeight: 600 }}>{empName}</td>
                          <td style={{ color: 'var(--text-secondary)' }}>{empEmail}</td>
                          <td style={{ fontWeight: 600, color: 'var(--neon-cyan)' }}>{slip.month}</td>
                          <td>NRP {slip.baseSalary.toFixed(2)}</td>
                          <td style={{ color: 'var(--neon-green)' }}>+NRP {slip.allowances.toFixed(2)}</td>
                          <td style={{ color: 'var(--neon-magenta)' }}>-NRP {slip.deductions.toFixed(2)}</td>
                          <td style={{ fontWeight: 700, color: 'var(--neon-cyan)' }}>NRP {slip.netSalary.toFixed(2)}</td>
                          <td>
                            <button 
                              onClick={() => handleDownloadPdf(slip)}
                              className="liquid-button liquid-button-secondary"
                              style={{ padding: '6px 14px', fontSize: '11px', borderRadius: '15px' }}
                            >
                              Download PDF
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </GlassCard>
        )}

        {/* TAB 3: PAYROLL & SALARY COCKPIT */}
        {activeTab === 'payroll' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
            <GlassCard>
              <h2 style={{ fontSize: '22px', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Calculator size={20} style={{ color: 'var(--neon-cyan)' }} />
                <span>Salary calculator</span>
              </h2>

              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: '20px',
                marginBottom: '20px',
                alignItems: 'flex-end'
              }}>
                <div>
                  <span className="liquid-input-label">Select Employee</span>
                  <select 
                    className="liquid-select"
                    value={selectedPayUser}
                    onChange={(e) => setSelectedPayUser(e.target.value)}
                  >
                    {users.map(u => (
                      <option key={u._id} value={u._id}>{u.name} ({u.department})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <span className="liquid-input-label">Accounting Month Period</span>
                  <input 
                    type="month" 
                    className="liquid-input" 
                    style={{ marginBottom: 0 }}
                    value={selectedPayMonth}
                    onChange={(e) => setSelectedPayMonth(e.target.value)}
                  />
                </div>

                <button 
                  onClick={handleCalculateSalary}
                  disabled={payrollLoading || users.length === 0}
                  className="liquid-button"
                  style={{ width: '100%', padding: '14px' }}
                >
                  <span>{payrollLoading ? 'Resolving ledger...' : 'Calculate Salary Breakdown'}</span>
                </button>
              </div>
            </GlassCard>

            {/* Calculations breakdown and mail dispatcher */}
            {calculatedBreakdown && (
              <GlassCard style={{
                background: 'linear-gradient(135deg, rgba(20, 24, 48, 0.6) 0%, rgba(13, 10, 28, 0.75) 100%)',
                border: '1.5px dashed rgba(255, 0, 127, 0.25)',
                borderRadius: '24px',
                padding: '30px'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '15px', marginBottom: '20px', flexWrap: 'wrap', gap: '10px' }}>
                  <div>
                    <h3 style={{ fontSize: '18px', fontWeight: 800 }}>Breakdown Preview: {calculatedBreakdown.monthString}</h3>
                    <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Target user: <strong>{calculatedBreakdown.user.name}</strong> ({calculatedBreakdown.user.email})</span>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Seal generated:</span>
                    <div style={{ fontSize: '11px', color: 'var(--neon-green)', fontWeight: 600 }}>Admin@kushkumarpatel</div>
                  </div>
                </div>

                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                  gap: '20px',
                  marginBottom: '30px'
                }}>
                  <div style={{ background: 'rgba(255,255,255,0.02)', padding: '15px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.04)' }}>
                    <span style={{ color: 'var(--text-secondary)', fontSize: '11px', display: 'block' }}>Bi-weekly Base (15 days)</span>
                    <strong style={{ fontSize: '18px' }}>NRP {calculatedBreakdown.calculation.baseSalary.toFixed(2)}</strong>
                  </div>

                  <div style={{ background: 'rgba(255,255,255,0.02)', padding: '15px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.04)' }}>
                    <span style={{ color: 'var(--text-secondary)', fontSize: '11px', display: 'block' }}>Attendance ({calculatedBreakdown.calculation.totalDaysTracked} days posted)</span>
                    <strong style={{ fontSize: '12px' }}>
                      {calculatedBreakdown.calculation.presentDays}P | {calculatedBreakdown.calculation.absentDays}A | {calculatedBreakdown.calculation.leaveDays}L
                    </strong>
                  </div>

                  <div style={{ background: 'rgba(255,255,255,0.02)', padding: '15px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.04)' }}>
                    <span style={{ color: 'var(--text-secondary)', fontSize: '11px', display: 'block' }}>Payable Days (Leave = 0.5)</span>
                    <strong style={{ fontSize: '16px', color: 'var(--neon-cyan)' }}>
                      {calculatedBreakdown.calculation.payableDays} days
                    </strong>
                  </div>

                  <div style={{ background: 'rgba(255,255,255,0.02)', padding: '15px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.04)' }}>
                    <span style={{ color: 'var(--text-secondary)', fontSize: '11px', display: 'block' }}>Overtime Bonus</span>
                    <strong style={{ fontSize: '16px', color: 'var(--neon-cyan)' }}>
                      +{calculatedBreakdown.calculation.overtimeHours} hrs @ 50/hr = +NRP {calculatedBreakdown.calculation.overtimePay.toFixed(2)}
                    </strong>
                  </div>
                </div>

                {/* Adjustments inputs */}
                <h4 style={{ fontSize: '14px', marginBottom: '15px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Manual Adjustment Controls</h4>
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '20px',
                  marginBottom: '30px'
                }}>
                  <div className="liquid-input-wrapper">
                    <span className="liquid-input-label">Custom Allowances (Bonuses, Reimbursements)</span>
                    <input 
                      type="number" 
                      className="liquid-input" 
                      style={{ paddingLeft: '14px' }}
                      value={customAllowance}
                      onChange={(e) => setCustomAllowance(Number(e.target.value) || 0)}
                    />
                  </div>

                  <div className="liquid-input-wrapper">
                    <span className="liquid-input-label">Custom Deductions (Taxes, Standard fees)</span>
                    <input 
                      type="number" 
                      className="liquid-input" 
                      style={{ paddingLeft: '14px' }}
                      value={customDeduction}
                      onChange={(e) => setCustomDeduction(Number(e.target.value) || 0)}
                    />
                  </div>
                </div>

                {/* Totals panel */}
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  background: 'linear-gradient(90deg, rgba(255, 0, 127, 0.15), rgba(127, 0, 255, 0.15))',
                  padding: '20px',
                  borderRadius: '16px',
                  border: '1.5px solid rgba(255, 255, 255, 0.08)',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '15px',
                  marginBottom: '20px'
                }}>
                  <div>
                    <span style={{ fontSize: '12px', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Total Credited Net Salary</span>
                    <div style={{ fontSize: '28px', fontWeight: 900, color: 'var(--neon-cyan)', fontFamily: 'Outfit' }}>
                      NRP {Math.max(0, Math.round((
                        calculatedBreakdown.calculation.salaryForPayableDays + 
                        calculatedBreakdown.calculation.overtimePay + 
                        Number(customAllowance) - 
                        Number(customDeduction)
                      ) * 100) / 100).toFixed(2)}
                    </div>
                  </div>

                  <button 
                    onClick={handleIssuePaySlip}
                    disabled={sendingEmailState}
                    className="liquid-button liquid-button-secondary"
                    style={{ padding: '14px 30px' }}
                  >
                    <Send size={16} />
                    <span>{sendingEmailState ? 'Dispatching e-Slip...' : 'Issue & Dispatch e-Slip to Email'}</span>
                  </button>
                </div>
              </GlassCard>
            )}
          </div>
        )}

        {/* TAB 4: BILLING INVOICES CRUD */}
        {activeTab === 'invoices' && (
          <GlassCard>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '15px' }}>
              <h2 style={{ fontSize: '22px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                <FileSpreadsheet size={20} style={{ color: 'var(--neon-cyan)' }} />
                <span>Billed Invoices</span>
              </h2>
              <button 
                onClick={openInvoiceCreate}
                className="liquid-button"
                style={{ padding: '10px 20px', fontSize: '12px' }}
              >
                <Plus size={16} />
                <span>Create Invoice Card</span>
              </button>
            </div>

            {invoices.length === 0 ? (
              <p style={{ color: 'var(--text-secondary)', textAlign: 'center' }}>No invoices created inside standard ledger.</p>
            ) : (
              <div className="liquid-table-container"style={{ maxHeight: '350px', overflow: 'auto' }}>
                <table className="liquid-table">
                  <thead>
                    <tr>
                      <th>Invoice ID</th>
                      <th>Billed To</th>
                      <th>Detail Description</th>
                      <th>Due Date</th>
                      <th>Billed Cost</th>
                      <th>Ledger Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoices.map(inv => (
                      <tr key={inv._id}>
                        <td style={{ fontWeight: 600, color: 'var(--neon-cyan)' }}>{inv.invoiceNumber}</td>
                        <td style={{ fontWeight: 500 }}>{inv.user?.name || 'Seeded Profile'}</td>
                        <td style={{ fontSize: '13px', color: 'var(--text-secondary)', maxWidth: '200px' }}>{inv.description}</td>
                        <td>{formatDate(inv.dueDate)}</td>
                        <td style={{ fontWeight: 700 }}>NRP {inv.amount.toFixed(2)}</td>
                        <td>
                          <span className={`badge badge-${inv.status.toLowerCase()}`}>
                            {inv.status}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '8px' }}>
                            <button 
                              onClick={() => openInvoiceEdit(inv)}
                              className="liquid-button liquid-button-secondary"
                              style={{ padding: '5px 8px', fontSize: '9px', borderRadius: '6px' }}
                            >
                              <Edit size={10} />
                            </button>
                            <button 
                              onClick={() => handleDeleteInvoice(inv._id)}
                              className="liquid-button liquid-button-danger"
                              style={{ padding: '5px 8px', fontSize: '9px', borderRadius: '6px' }}
                            >
                              <Trash2 size={10} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </GlassCard>
        )}

      </div>

      {/* 
         USER MODAL (REGISTER & UPDATE EMPLOYEE)
        */}
      {userModalOpen && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, width: '100%', height: '100%',
          background: 'rgba(5, 7, 22, 0.85)',
          backdropFilter: 'blur(15px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 999, padding: '20px'
        }}>
          <GlassCard className="liquid-card" style={{
            width: '100%', maxWidth: '520px',
            animation: 'none', borderRadius: '24px', padding: '30px'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px', alignItems: 'center' }}>
              <h3 style={{ fontSize: '20px', fontFamily: 'Outfit' }}>
                {editingUser ? 'Update Employee Record' : 'Register New Employee profile'}
              </h3>
              <button 
                onClick={() => setUserModalOpen(false)}
                style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '16px' }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleUserSubmit} style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '15px'
            }}>
              <div className="liquid-input-wrapper" style={{ gridColumn: 'span 2', marginBottom: '10px' }}>
                <span className="liquid-input-label">Legal Name</span>
                <input 
                  type="text" 
                  className="liquid-input" 
                  placeholder="Sarah Connor"
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  style={{ paddingLeft: '14px' }}
                  required
                />
              </div>

              <div className="liquid-input-wrapper" style={{ marginBottom: '10px' }}>
                <span className="liquid-input-label">Email Connection</span>
                <input 
                  type="email" 
                  className="liquid-input" 
                  placeholder="name@company.com"
                  value={userEmail}
                  onChange={(e) => setUserEmail(e.target.value)}
                  style={{ paddingLeft: '14px' }}
                  required
                />
              </div>

              <div className="liquid-input-wrapper" style={{ marginBottom: '10px' }}>
                <span className="liquid-input-label">Security Password</span>
                <input 
                  type="password" 
                  className="liquid-input" 
                  placeholder={editingUser ? 'Leave blank to retain password' : '••••••••'}
                  value={userPassword}
                  onChange={(e) => setUserPassword(e.target.value)}
                  style={{ paddingLeft: '14px' }}
                  required={!editingUser}
                />
              </div>

              <div className="liquid-input-wrapper" style={{ marginBottom: '10px' }}>
                <span className="liquid-input-label">Base salary (NRP / month)</span>
                <input 
                  type="number" 
                  className="liquid-input" 
                  value={userBaseSalary}
                  onChange={(e) => setUserBaseSalary(Number(e.target.value))}
                  style={{ paddingLeft: '14px' }}
                  required
                />
              </div>

              <div className="liquid-input-wrapper" style={{ marginBottom: '10px' }}>
                <span className="liquid-input-label">Hourly Overtime Rate (NRP)</span>
                <input 
                  type="number" 
                  className="liquid-input" 
                  value={userHourlyRate}
                  onChange={(e) => setUserHourlyRate(Number(e.target.value))}
                  style={{ paddingLeft: '14px' }}
                  required
                />
              </div>

              <div className="liquid-input-wrapper" style={{ marginBottom: '10px' }}>
                <span className="liquid-input-label">Phone Number</span>
                <input 
                  type="text" 
                  className="liquid-input" 
                  placeholder="+1 (555) 0122"
                  value={userPhone}
                  onChange={(e) => setUserPhone(e.target.value)}
                  style={{ paddingLeft: '14px' }}
                />
              </div>

              <div className="liquid-input-wrapper" style={{ marginBottom: '10px' }}>
                <span className="liquid-input-label">Department</span>
                <select 
                  className="liquid-select"
                  value={userDepartment}
                  onChange={(e) => setUserDepartment(e.target.value)}
                >
                  <option value="Engineering">Engineering</option>
                  <option value="Operations">Operations</option>
                  <option value="Marketing">Marketing</option>
                  <option value="Human Resources">Human Resources</option>
                </select>
              </div>

              <div className="liquid-input-wrapper" style={{ gridColumn: 'span 2', marginBottom: '20px' }}>
                <span className="liquid-input-label">System Access Privileges</span>
                <select 
                  className="liquid-select"
                  value={userRole}
                  onChange={(e) => setUserRole(e.target.value)}
                >
                  <option value="user">Standard User Access</option>
                  <option value="admin">Admin Root access</option>
                </select>
              </div>

              <button
                type="submit"
                className="liquid-button liquid-button-secondary"
                style={{ gridColumn: 'span 2', padding: '14px' }}
              >
                <span>{editingUser ? 'Synchronize profile record' : 'Register Employee Profile'}</span>
              </button>
            </form>
          </GlassCard>
        </div>
      )}

      {/* 
         INVOICE MODAL (CREATE & UPDATE INVOICE)
        */}
      {invoiceModalOpen && (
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
              <h3 style={{ fontSize: '20px', fontFamily: 'Outfit' }}>
                {editingInvoice ? 'Modify Billed invoice' : 'Issue Billed Invoice card'}
              </h3>
              <button 
                onClick={() => setInvoiceModalOpen(false)}
                style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '16px' }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleInvoiceSubmit}>
              
              <div className="liquid-input-wrapper">
                <span className="liquid-input-label">Billed To Employee</span>
                <select 
                  className="liquid-select"
                  value={invUserId}
                  onChange={(e) => setInvUserId(e.target.value)}
                  disabled={editingInvoice}
                >
                  {users.map(u => (
                    <option key={u._id} value={u._id}>{u.name} ({u.email})</option>
                  ))}
                </select>
              </div>

              <div className="liquid-input-wrapper">
                <span className="liquid-input-label">Invoice billing amount ($)</span>
                <input 
                  type="number" 
                  className="liquid-input" 
                  placeholder="350"
                  value={invAmount}
                  onChange={(e) => setInvAmount(e.target.value)}
                  style={{ paddingLeft: '14px' }}
                  required
                />
              </div>

              <div className="liquid-input-wrapper">
                <span className="liquid-input-label">Billing Detail Description</span>
                <input 
                  type="text" 
                  className="liquid-input" 
                  placeholder="Home Office Ergo Stipend / Licensing cost"
                  value={invDescription}
                  onChange={(e) => setInvDescription(e.target.value)}
                  style={{ paddingLeft: '14px' }}
                  required
                />
              </div>

              <div className="liquid-input-wrapper">
                <span className="liquid-input-label">Settlement Due Date</span>
                <input 
                  type="date" 
                  className="liquid-input" 
                  value={invDueDate}
                  onChange={(e) => setInvDueDate(e.target.value)}
                  style={{ paddingLeft: '14px' }}
                  required
                />
              </div>

              {editingInvoice && (
                <div className="liquid-input-wrapper">
                  <span className="liquid-input-label">Ledger status flag</span>
                  <select 
                    className="liquid-select"
                    value={invStatus}
                    onChange={(e) => setInvStatus(e.target.value)}
                  >
                    <option value="Unpaid">Unpaid Outstanding Balance</option>
                    <option value="Paid">Paid Fully Settled</option>
                  </select>
                </div>
              )}

              <button
                type="submit"
                className="liquid-button liquid-button-secondary"
                style={{ width: '100%', padding: '14px' }}
              >
                <span>{editingInvoice ? 'Update billing card' : 'Issue Ledger Invoice'}</span>
              </button>

            </form>
          </GlassCard>
        </div>
      )}

    </div>
  );
};

export default AdminPortal;
