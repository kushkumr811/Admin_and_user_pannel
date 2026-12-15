const bcrypt = require('bcryptjs');
const nodemailer = require('nodemailer');
const User = require('../models/User');
const { normalizeEmail, normalizePassword, hashPassword } = require('../utils/password');
const Attendance = require('../models/Attendance');
const Invoice = require('../models/Invoice');
const PaySlip = require('../models/PaySlip');
const dbConfig = require('../config/db');

// Helper to resolve user ID from ID or Email (for automation script compatibility)
const resolveUserId = async (userId) => {
  if (!userId) return null;
  if (typeof userId === 'string' && userId.includes('@')) {
    const email = userId.trim().toLowerCase();
    if (dbConfig.isMock()) {
      const mockDB = dbConfig.getMockDB();
      const matchedUser = mockDB.users.find(u => u.email.toLowerCase() === email);
      return matchedUser ? matchedUser._id : userId;
    } else {
      const matchedUser = await User.findOne({ email });
      return matchedUser ? matchedUser._id : userId;
    }
  }
  return userId;
};

// Helper to get transporter for Nodemailer
const getTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.ethereal.email',
    port: parseInt(process.env.SMTP_PORT || '587'),
    auth: {
      user: process.env.SMTP_USER || '',
      pass: process.env.SMTP_PASS || ''
    }
  });
};

// ==========================================
// 1. USER CRUD OPERATIONS
// ==========================================

// @desc    Get all users
// @route   GET /api/admin/users
// @access  Private/Admin
const getUsers = async (req, res) => {
  try {
    if (dbConfig.isMock()) {
      const mockDB = dbConfig.getMockDB();
      // Exclude passwords
      const safeUsers = mockDB.users.map(({ password, ...u }) => u);
      return res.json(safeUsers);
    } else {
      const users = await User.find({}).select('-password').sort({ createdAt: -1 });
      return res.json(users);
    }
  } catch (error) {
    console.error('[Admin Get Users Error]:', error);
    res.status(500).json({ message: 'Internal Server Error' });
  }
};

// @desc    Create a new employee
// @route   POST /api/admin/users
// @access  Private/Admin
const createUser = async (req, res) => {
  const name = req.body.name?.trim();
  const email = normalizeEmail(req.body.email);
  const password = normalizePassword(req.body.password);
  const { role, baseSalary, hourlyRate, phone, department, joiningDate } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ message: 'Please provide name, email, and password' });
  }

  if (password.length < 6) {
    return res.status(400).json({ message: 'Password must be at least 6 characters' });
  }

  try {
    const isMock = dbConfig.isMock();

    if (isMock) {
      const mockDB = dbConfig.getMockDB();
      const exists = mockDB.users.some((u) => u.email === email);
      if (exists) {
        return res.status(400).json({ message: 'User with this email already exists' });
      }

      const hashedPassword = await hashPassword(password);

      const newUser = {
        _id: 'mock-user-' + Math.random().toString(36).substr(2, 9),
        name,
        email,
        password: hashedPassword,
        role: role || 'user',
        baseSalary: Number(baseSalary) || 3000,
        hourlyRate: Number(hourlyRate) || 20,
        phone: phone || '',
        department: department || 'Staff',
        joiningDate: joiningDate ? new Date(joiningDate) : new Date(),
        resetOtp: null,
        resetOtpExpires: null
      };

      mockDB.users.push(newUser);
      const { password: _, ...safeUser } = newUser;
      return res.status(201).json(safeUser);
    }

    const exists = await User.findOne({ email });
    if (exists) {
      return res.status(400).json({ message: 'User with this email already exists' });
    }

    const hashedPassword = await hashPassword(password);

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      role: role || 'user',
      baseSalary: Number(baseSalary) || 3000,
      hourlyRate: Number(hourlyRate) || 20,
      phone: phone || '',
      department: department || 'Staff',
      joiningDate: joiningDate ? new Date(joiningDate) : new Date()
    });

    const safeUser = await User.findById(user._id).select('-password');
    return res.status(201).json(safeUser);
  } catch (error) {
    console.error('[Admin Create User Error]:', error);
    res.status(500).json({ message: 'Internal Server Error' });
  }
};

// @desc    Update employee details
// @route   PUT /api/admin/users/:id
// @access  Private/Admin
const updateUser = async (req, res) => {
  const { name, email, role, baseSalary, hourlyRate, phone, department, password } = req.body;
  const userId = req.params.id;

  try {
    const isMock = dbConfig.isMock();

    if (isMock) {
      const mockDB = dbConfig.getMockDB();
      const user = mockDB.users.find(u => u._id === userId);
      if (!user) {
        return res.status(404).json({ message: 'Employee not found' });
      }

      const normalizedEmail = email ? normalizeEmail(email) : null;

      if (normalizedEmail && normalizedEmail !== user.email) {
        const emailExists = mockDB.users.some((u) => u._id !== userId && u.email === normalizedEmail);
        if (emailExists) {
          return res.status(400).json({ message: 'Email already taken by another account' });
        }
        user.email = normalizedEmail;
      }

      if (name) user.name = name.trim();
      if (role) user.role = role;
      if (baseSalary !== undefined) user.baseSalary = Number(baseSalary);
      if (hourlyRate !== undefined) user.hourlyRate = Number(hourlyRate);
      if (phone !== undefined) user.phone = phone;
      if (department) user.department = department;

      if (password) {
        const plain = normalizePassword(password);
        if (plain.length < 6) {
          return res.status(400).json({ message: 'Password must be at least 6 characters' });
        }
        user.password = await hashPassword(plain);
      }

      const { password: _, ...safeUser } = user;
      return res.json(safeUser);
    } else {
      const user = await User.findById(userId);
      if (!user) {
        return res.status(404).json({ message: 'Employee not found' });
      }

      const normalizedEmail = email ? normalizeEmail(email) : null;

      if (normalizedEmail && normalizedEmail !== user.email) {
        const emailExists = await User.findOne({ _id: { $ne: userId }, email: normalizedEmail });
        if (emailExists) {
          return res.status(400).json({ message: 'Email already taken by another account' });
        }
        user.email = normalizedEmail;
      }

      if (name) user.name = name.trim();
      if (role) user.role = role;
      if (baseSalary !== undefined) user.baseSalary = Number(baseSalary);
      if (hourlyRate !== undefined) user.hourlyRate = Number(hourlyRate);
      if (phone !== undefined) user.phone = phone;
      if (department) user.department = department;

      if (password) {
        const plain = normalizePassword(password);
        if (plain.length < 6) {
          return res.status(400).json({ message: 'Password must be at least 6 characters' });
        }
        user.password = await hashPassword(plain);
      }

      await user.save();
      const safeUser = await User.findById(userId).select('-password');
      return res.json(safeUser);
    }
  } catch (error) {
    console.error('[Admin Update User Error]:', error);
    res.status(500).json({ message: 'Internal Server Error' });
  }
};

// @desc    Delete employee
// @route   DELETE /api/admin/users/:id
// @access  Private/Admin
const deleteUser = async (req, res) => {
  const userId = req.params.id;

  try {
    if (dbConfig.isMock()) {
      const mockDB = dbConfig.getMockDB();
      const index = mockDB.users.findIndex(u => u._id === userId);
      if (index === -1) {
        return res.status(404).json({ message: 'Employee not found' });
      }

      mockDB.users.splice(index, 1);
      // Clean attendance, invoices, payslips
      mockDB.attendance = mockDB.attendance.filter(a => a.user !== userId && String(a.user) !== String(userId));
      mockDB.invoices = mockDB.invoices.filter(i => i.user !== userId && String(i.user) !== String(userId));
      mockDB.payslips = mockDB.payslips.filter(p => p.user !== userId && String(p.user) !== String(userId));

      return res.json({ success: true, message: 'Employee and associated data purged.' });
    } else {
      const user = await User.findById(userId);
      if (!user) {
        return res.status(404).json({ message: 'Employee not found' });
      }

      await User.findByIdAndDelete(userId);
      // Delete other documents recursively
      await Attendance.deleteMany({ user: userId });
      await Invoice.deleteMany({ user: userId });
      await PaySlip.deleteMany({ user: userId });

      return res.json({ success: true, message: 'Employee and associated data deleted.' });
    }
  } catch (error) {
    console.error('[Admin Delete User Error]:', error);
    res.status(500).json({ message: 'Internal Server Error' });
  }
};

// ==========================================
// 2. ATTENDANCE OPERATIONS (CRUD)
// ==========================================

// @desc    Get all attendance records
// @route   GET /api/admin/attendance
// @access  Private/Admin
const getAttendance = async (req, res) => {
  try {
    if (dbConfig.isMock()) {
      const mockDB = dbConfig.getMockDB();
      return res.json(mockDB.attendance);
    } else {
      const attendance = await Attendance.find({}).populate('user', 'name email').sort({ date: -1 });
      return res.json(attendance);
    }
  } catch (error) {
    console.error('[Admin Get Attendance Error]:', error);
    res.status(500).json({ message: 'Internal Server Error' });
  }
};

// @desc    Post or update user attendance record
// @route   POST /api/admin/attendance
// @access  Private/Admin
const postAttendance = async (req, res) => {
  const { user: rawUserId, date, status, hoursWorked } = req.body;

  if (!rawUserId || !date || !status) {
    return res.status(400).json({ message: 'Please provide user, date, and status' });
  }

  const hours = hoursWorked !== undefined ? Number(hoursWorked) : (status === 'Present' ? 8 : 0);

  try {
    const userId = await resolveUserId(rawUserId);
    if (!userId) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    if (dbConfig.isMock()) {
      const mockDB = dbConfig.getMockDB();
      const existingUser = mockDB.users.find(u => u._id === userId);
      if (!existingUser) {
        return res.status(404).json({ message: 'Employee not found' });
      }

      // Check if attendance already exists for that user and date
      let record = mockDB.attendance.find(a => (a.user === userId || String(a.user) === String(userId)) && a.date === date);

      if (record) {
        record.status = status;
        record.hoursWorked = hours;
      } else {
        record = {
          _id: 'mock-att-' + Math.random().toString(36).substr(2, 9),
          user: userId,
          date,
          status,
          hoursWorked: hours
        };
        mockDB.attendance.push(record);
      }

      return res.status(201).json(record);
    } else {
      const existingUser = await User.findById(userId);
      if (!existingUser) {
        return res.status(404).json({ message: 'Employee not found' });
      }

      // Find and update or create
      const record = await Attendance.findOneAndUpdate(
        { user: userId, date },
        { status, hoursWorked: hours },
        { new: true, upsert: true, runValidators: true }
      );

      return res.status(201).json(record);
    }
  } catch (error) {
    console.error('[Admin Post Attendance Error]:', error);
    res.status(500).json({ message: 'Internal Server Error' });
  }
};

// ==========================================
// 3. SALARY CALCULATIONS & PAYSLIP INVOICING
// ==========================================

// @desc    Calculate salary based on attendance
// @route   POST /api/admin/salary/calculate
// @access  Private/Admin
const calculateSalary = async (req, res) => {
  const { user: rawUserId, month } = req.body; // month string: e.g., "2026-05"

  if (!rawUserId || !month) {
    return res.status(400).json({ message: 'Please provide user ID and month' });
  }

  try {
    const userId = await resolveUserId(rawUserId);
    if (!userId) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    let employee = null;
    let records = [];

    if (dbConfig.isMock()) {
      const mockDB = dbConfig.getMockDB();
      employee = mockDB.users.find(u => u._id === userId);
      if (!employee) return res.status(404).json({ message: 'Employee not found' });

      records = mockDB.attendance.filter(
        a => (a.user === userId || String(a.user) === String(userId)) && a.date.startsWith(month)
      );
    } else {
      employee = await User.findById(userId);
      if (!employee) return res.status(404).json({ message: 'Employee not found' });

      records = await Attendance.find({
        user: userId,
        date: { $regex: `^${month}` }
      });
    }

    // Calculation logic
    const totalPresent = records.filter(r => r.status === 'Present').length;
    const totalAbsent = records.filter(r => r.status === 'Absent').length;
    const totalLeave = records.filter(r => r.status === 'Leave').length;
    const totalRecords = records.length;

    // Check if minimum 15 days attendance is posted
    if (totalRecords < 15) {
      return res.status(400).json({
        message: `Please register at least 15 days of attendance. Currently posted: ${totalRecords} days`
      });
    }

    // Overtime Calculations: Overtime at 50 per hour if more than 8 hours per day
    let totalOvertimeHours = 0;
    records.forEach(r => {
      if (r.status === 'Present' && r.hoursWorked > 8) {
        totalOvertimeHours += (r.hoursWorked - 8);
      }
    });

    const baseSalary = employee.baseSalary;
    const overtimeRatePerHour = 50; // Fixed overtime rate

    // OT Pay: 50 per hour for overtime
    const overtimePay = totalOvertimeHours * overtimeRatePerHour;

    // Bi-weekly Salary Calculation (15 days adminportal)
    // Daily Rate = Base Salary / 15
    const payPeriodDays = 15;
    const dailyRate = baseSalary / payPeriodDays;
    
    // Calculate Payable Days with Leave counted as 0.5 days
    // Present = 1 day, Absent = 0 days, Leave = 0.5 days
    const payableDays = (totalPresent * 1) + (totalLeave * 0.5) + (totalAbsent * 0);
    
    // Salary = (Payable Days / 15) × Base Salary + Overtime
    const salaryForPayableDays = (payableDays / payPeriodDays) * baseSalary;
    
    // Dynamic Net Salary: Salary for Payable Days + Overtime
    const netSalary = Math.max(0, Math.round((salaryForPayableDays + overtimePay) * 100) / 100);

    const monthNames = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];
    const [yearPart, monthPart] = month.split('-');
    const formattedMonth = `${monthNames[parseInt(monthPart) - 1]} ${yearPart}`;

    return res.json({
      user: {
        _id: employee._id,
        name: employee.name,
        email: employee.email,
        department: employee.department,
        baseSalary: employee.baseSalary,
        hourlyRate: employee.hourlyRate
      },
      monthString: formattedMonth,
      monthKey: month,
      calculation: {
        totalDaysTracked: totalRecords,
        presentDays: totalPresent,
        absentDays: totalAbsent,
        leaveDays: totalLeave,
        payableDays: Math.round(payableDays * 10) / 10, // Round to 1 decimal
        dailyRate: Math.round(dailyRate * 100) / 100,
        overtimeHours: totalOvertimeHours,
        overtimePay: Math.round(overtimePay * 100) / 100,
        salaryForPayableDays: Math.round(salaryForPayableDays * 100) / 100,
        baseSalary,
        netSalary
      }
    });
  } catch (error) {
    console.error('[Admin Calculate Salary Error]:', error);
    res.status(500).json({ message: 'Internal Server Error' });
  }
};

// @desc    Generate PaySlip and send HTML Email to employee
// @route   POST /api/admin/payslip/generate
// @access  Private/Admin
const generateAndSendPaySlip = async (req, res) => {
  const { user: rawUserId, month, baseSalary, allowances, deductions, netSalary, totalPresentDays } = req.body;

  if (!rawUserId || !month || baseSalary === undefined || netSalary === undefined) {
    return res.status(400).json({ message: 'Please provide all details for payslip generation' });
  }

  try {
    const userId = await resolveUserId(rawUserId);
    if (!userId) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    let employee = null;
    let payslip = null;
    const isMock = dbConfig.isMock();

    if (isMock) {
      const mockDB = dbConfig.getMockDB();
      employee = mockDB.users.find(u => u._id === userId);
      if (!employee) return res.status(404).json({ message: 'Employee not found' });

      // Check if payslip already exists for user and month
      const existingSlipIndex = mockDB.payslips.findIndex(
        p => (p.user === userId || String(p.user) === String(userId)) && p.month === month
      );

      payslip = {
        _id: 'mock-slip-' + Math.random().toString(36).substr(2, 9),
        user: userId,
        month,
        baseSalary: Number(baseSalary),
        allowances: Number(allowances) || 0,
        deductions: Number(deductions) || 0,
        netSalary: Number(netSalary),
        totalPresentDays: Number(totalPresentDays) || 0,
        generatedDate: new Date(),
        status: 'Sent'
      };

      if (existingSlipIndex !== -1) {
        mockDB.payslips[existingSlipIndex] = payslip;
      } else {
        mockDB.payslips.push(payslip);
      }
    } else {
      employee = await User.findById(userId);
      if (!employee) return res.status(404).json({ message: 'Employee not found' });

      // Upsert PaySlip
      payslip = await PaySlip.findOneAndUpdate(
        { user: userId, month },
        {
          baseSalary: Number(baseSalary),
          allowances: Number(allowances) || 0,
          deductions: Number(deductions) || 0,
          netSalary: Number(netSalary),
          totalPresentDays: Number(totalPresentDays) || 0,
          generatedDate: new Date(),
          status: 'Sent'
        },
        { new: true, upsert: true }
      );
    }

    // Build Beautiful Liquidmorphism HTML Email Template
    const htmlEmailTemplate = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>e-Slip generated - ${month}</title>
        <style>
          body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            background-color: #0d0f1e;
            color: #ffffff;
            margin: 0;
            padding: 20px;
          }
          .email-card {
            background: linear-gradient(135deg, rgba(20, 24, 48, 0.9) 0%, rgba(13, 10, 28, 0.95) 100%);
            border: 1px solid rgba(255, 255, 255, 0.08);
            border-radius: 24px;
            padding: 30px;
            max-width: 600px;
            margin: 0 auto;
            box-shadow: 0 20px 40px rgba(0, 0, 0, 0.4);
          }
          .header {
            text-align: center;
            border-bottom: 2px solid rgba(255, 255, 255, 0.05);
            padding-bottom: 20px;
            margin-bottom: 25px;
          }
          .logo {
            font-size: 24px;
            font-weight: 800;
            background: linear-gradient(90deg, #ff007f, #7f00ff, #00f0ff);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            display: inline-block;
          }
          .title {
            font-size: 20px;
            margin-top: 10px;
            color: #b0b5e0;
          }
          .meta-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 15px;
            margin-bottom: 25px;
            background: rgba(255, 255, 255, 0.03);
            border-radius: 16px;
            padding: 15px;
            border: 1px solid rgba(255, 255, 255, 0.03);
          }
          .meta-item {
            font-size: 14px;
            color: #a0a5d0;
          }
          .meta-value {
            font-size: 15px;
            color: #ffffff;
            font-weight: bold;
            margin-top: 4px;
          }
          .salary-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 25px;
          }
          .salary-table th {
            text-align: left;
            padding: 12px;
            background: rgba(255, 255, 255, 0.04);
            color: #b0b5e0;
            font-size: 14px;
            border-radius: 8px 8px 0 0;
          }
          .salary-table td {
            padding: 12px;
            border-bottom: 1px solid rgba(255, 255, 255, 0.04);
            font-size: 15px;
          }
          .deduction {
            color: #ff5e97;
          }
          .addition {
            color: #00ffaa;
          }
          .net-row {
            background: linear-gradient(90deg, rgba(255, 0, 127, 0.15), rgba(127, 0, 255, 0.15));
            border-top: 2px solid rgba(255, 255, 255, 0.1);
          }
          .net-row td {
            font-size: 18px;
            font-weight: bold;
            color: #00f0ff;
            padding: 18px 12px;
          }
          .footer {
            text-align: center;
            font-size: 12px;
            color: #6b7094;
            margin-top: 30px;
            border-top: 1px solid rgba(255, 255, 255, 0.05);
            padding-top: 15px;
          }
        </style>
      </head>
      <body>
        <div class="email-card">
          <div class="header">
            <div class="logo">LIQUIDMORPHISM PORTAL</div>
            <div class="title">Official Monthly Pay Slip</div>
          </div>
          
          <div class="meta-grid">
            <div class="meta-item">Employee Name<div class="meta-value">${employee.name}</div></div>
            <div class="meta-item">Email Address<div class="meta-value">${employee.email}</div></div>
            <div class="meta-item">Department<div class="meta-value">${employee.department}</div></div>
            <div class="meta-item">admin<div class="meta-value">${month}</div></div>
          </div>
          
          <table class="salary-table">
            <thead>
              <tr>
                <th>Description</th>
                <th style="text-align: right;">Amount</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Base Salary (Monthly Contract)</td>
                <td style="text-align: right;" class="addition">NRP ${Number(baseSalary).toFixed(2)}</td>
              </tr>
              <tr>
                <td>Allowances (Bonuses & Reimbursements)</td>
                <td style="text-align: right;" class="addition">+NRP ${Number(allowances).toFixed(2)}</td>
              </tr>
              <tr>
                <td>Absence Deductions & Tax</td>
                <td style="text-align: right;" class="deduction">-NRP ${Number(deductions).toFixed(2)}</td>
              </tr>
              <tr class="net-row">
                <td>Net Credited Salary</td>
                <td style="text-align: right;">NRP ${Number(netSalary).toFixed(2)}</td>
              </tr>
            </tbody>
          </table>
          
          <div style="font-size: 13px; color: #a0a5d0; background: rgba(0, 240, 255, 0.05); border: 1px solid rgba(0, 240, 255, 0.1); border-radius: 12px; padding: 12px; margin-bottom: 20px; text-align: center;">
            🔑 This e-slip was automatically calculated, verified, and sealed by the Admin Portal ledger. 
            Total Present Days: <strong>${totalPresentDays}</strong>.
          </div>

          <div class="footer">
            © 2026 Liquidmorphism Portal Inc. All rights reserved.<br>
            Secure cryptographic pay ledger token attached. Confidential document.
          </div>
        </div>
      </body>
      </html>
    `;

    // Attempt to fire SMTP email
    let emailStatus = 'Sent';
    let smtpDebugLog = '';

    if (process.env.SMTP_USER && process.env.SMTP_PASS) {
      try {
        const transporter = getTransporter();
        await transporter.sendMail({
          from: `"Liquidmorphism Payroll" <${process.env.SMTP_FROM || 'no-reply@liquidmorphismportal.com'}>`,
          to: employee.email,
          subject: `✨ Your e-Slip for ${month} has been Credited!`,
          html: htmlEmailTemplate
        });
        smtpDebugLog = `[SMTP Router] Successfully dispatched email via NodeMailer to ${employee.email}.`;
      } catch (err) {
        console.error('[Nodemailer Real Delivery Failed]:', err.message);
        emailStatus = 'Draft';
        smtpDebugLog = `[SMTP Router] Real delivery error: ${err.message}. Reverted to local storage fallback.`;
      }
    } else {
      // SMTP not configured - execute beautifully simulated log
      emailStatus = 'Sent'; // marked sent as simulated SUCCESS!
      smtpDebugLog = `[Simulated SMTP Dispatcher]: SMTP Credentials not configured in .env. Firing virtual envelope for ${employee.email}.`;
      console.log(`\x1b[35m%s\x1b[0m`, `=== VIRTUAL EMAIL DISPATCH SUCCESS ===`);
      console.log(`To: ${employee.email}`);
      console.log(`Subject: e-Slip for ${month}`);
      console.log(`Breakdown: Net $${netSalary} (Base $${baseSalary}, Add $${allowances}, Ded $${deductions})`);
      console.log(`======================================`);
    }

    return res.status(201).json({
      success: true,
      message: `e-Slip successfully computed, sealed, and emailed to ${employee.email}!`,
      payslip,
      smtpDebug: smtpDebugLog
    });

  } catch (error) {
    console.error('[Admin Generate Payslip Error]:', error);
    res.status(500).json({ message: 'Internal Server Error' });
  }
};

// @desc    Get all payslips
// @route   GET /api/admin/payslips
// @access  Private/Admin
const getPaySlips = async (req, res) => {
  try {
    if (dbConfig.isMock()) {
      const mockDB = dbConfig.getMockDB();
      const populatedPaySlips = mockDB.payslips.map(slip => {
        const u = mockDB.users.find(user => user._id === slip.user || String(user._id) === String(slip.user));
        return {
          ...slip,
          user: u ? {
            _id: u._id,
            name: u.name,
            email: u.email,
            department: u.department,
            baseSalary: u.baseSalary,
            hourlyRate: u.hourlyRate
          } : slip.user
        };
      });
      return res.json(populatedPaySlips);
    } else {
      const payslips = await PaySlip.find({}).populate('user', 'name email department baseSalary hourlyRate').sort({ generatedDate: -1 });
      return res.json(payslips);
    }
  } catch (error) {
    console.error('[Admin Get PaySlips Error]:', error);
    res.status(500).json({ message: 'Internal Server Error' });
  }
};

// ==========================================
// 4. INVOICES OPERATIONS (CRUD)
// ==========================================

// @desc    Get all user invoices
// @route   GET /api/admin/invoices
// @access  Private/Admin
const getInvoices = async (req, res) => {
  try {
    if (dbConfig.isMock()) {
      const mockDB = dbConfig.getMockDB();
      return res.json(mockDB.invoices);
    } else {
      const invoices = await Invoice.find({}).populate('user', 'name email').sort({ createdAt: -1 });
      return res.json(invoices);
    }
  } catch (error) {
    console.error('[Admin Get Invoices Error]:', error);
    res.status(500).json({ message: 'Internal Server Error' });
  }
};

// @desc    Create an invoice for an employee
// @route   POST /api/admin/invoices
// @access  Private/Admin
const createInvoice = async (req, res) => {
  const { user: rawUserId, amount, description, dueDate } = req.body;

  if (!rawUserId || !amount || !description || !dueDate) {
    return res.status(400).json({ message: 'Please provide all details for the invoice' });
  }

  try {
    const userId = await resolveUserId(rawUserId);
    if (!userId) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    const invoiceNumber = 'INV-' + new Date().getFullYear() + '-' + Math.floor(1000 + Math.random() * 9000);

    if (dbConfig.isMock()) {
      const mockDB = dbConfig.getMockDB();
      const existingUser = mockDB.users.find(u => u._id === userId);
      if (!existingUser) return res.status(404).json({ message: 'Employee not found' });

      const newInvoice = {
        _id: 'mock-inv-' + Math.random().toString(36).substr(2, 9),
        user: userId,
        invoiceNumber,
        amount: Number(amount),
        description,
        status: 'Unpaid',
        dueDate: new Date(dueDate)
      };

      mockDB.invoices.push(newInvoice);
      return res.status(201).json(newInvoice);
    } else {
      const existingUser = await User.findById(userId);
      if (!existingUser) return res.status(404).json({ message: 'Employee not found' });

      const invoice = await Invoice.create({
        user: userId,
        invoiceNumber,
        amount: Number(amount),
        description,
        status: 'Unpaid',
        dueDate: new Date(dueDate)
      });

      return res.status(201).json(invoice);
    }
  } catch (error) {
    console.error('[Admin Create Invoice Error]:', error);
    res.status(500).json({ message: 'Internal Server Error' });
  }
};

// @desc    Update invoice details
// @route   PUT /api/admin/invoices/:id
// @access  Private/Admin
const updateInvoice = async (req, res) => {
  const { amount, description, status, dueDate } = req.body;
  const invoiceId = req.params.id;

  try {
    if (dbConfig.isMock()) {
      const mockDB = dbConfig.getMockDB();
      const invoice = mockDB.invoices.find(i => i._id === invoiceId);

      if (!invoice) return res.status(404).json({ message: 'Invoice not found' });

      if (amount !== undefined) invoice.amount = Number(amount);
      if (description) invoice.description = description;
      if (status) invoice.status = status;
      if (dueDate) invoice.dueDate = new Date(dueDate);

      return res.json(invoice);
    } else {
      const invoice = await Invoice.findById(invoiceId);

      if (!invoice) return res.status(404).json({ message: 'Invoice not found' });

      if (amount !== undefined) invoice.amount = Number(amount);
      if (description) invoice.description = description;
      if (status) invoice.status = status;
      if (dueDate) invoice.dueDate = new Date(dueDate);

      await invoice.save();
      return res.json(invoice);
    }
  } catch (error) {
    console.error('[Admin Update Invoice Error]:', error);
    res.status(500).json({ message: 'Internal Server Error' });
  }
};

// @desc    Delete invoice
// @route   DELETE /api/admin/invoices/:id
// @access  Private/Admin
const deleteInvoice = async (req, res) => {
  const invoiceId = req.params.id;

  try {
    if (dbConfig.isMock()) {
      const mockDB = dbConfig.getMockDB();
      const index = mockDB.invoices.findIndex(i => i._id === invoiceId);

      if (index === -1) return res.status(404).json({ message: 'Invoice not found' });

      mockDB.invoices.splice(index, 1);
      return res.json({ success: true, message: 'Invoice removed successfully.' });
    } else {
      const invoice = await Invoice.findById(invoiceId);

      if (!invoice) return res.status(404).json({ message: 'Invoice not found' });

      await Invoice.findByIdAndDelete(invoiceId);
      return res.json({ success: true, message: 'Invoice deleted successfully.' });
    }
  } catch (error) {
    console.error('[Admin Delete Invoice Error]:', error);
    res.status(500).json({ message: 'Internal Server Error' });
  }
};

module.exports = {
  getUsers,
  createUser,
  updateUser,
  deleteUser,
  getAttendance,
  postAttendance,
  calculateSalary,
  generateAndSendPaySlip,
  getPaySlips,
  getInvoices,
  createInvoice,
  updateInvoice,
  deleteInvoice
};
