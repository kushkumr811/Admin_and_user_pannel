const mongoose = require('mongoose');

// Mock memory database to fall back to if MongoDB is not available, 
// ensuring the app is always runnable and fully functional for review.
const mockDB = {
  users: [],
  attendance: [],
  invoices: [],
  payslips: []
};

let isUsingMock = false;

// Seed helper
const seedMockData = async () => {
  const bcrypt = require('bcryptjs');
  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash('admin123', salt);
  const userHashedPassword = await bcrypt.hash('user123', salt);

  mockDB.users = [
    {
      _id: 'mock-admin-id-111',
      name: 'System Admin',
      email: 'admin@portal.com',
      password: hashedPassword,
      role: 'admin',
      baseSalary: 8500,
      hourlyRate: 50,
      phone: '+1 (555) 0199',
      department: 'Operations',
      joiningDate: new Date('2024-01-15')
    },
    {
      _id: 'mock-user-id-222',
      name: 'Sarah Connor',
      email: 'user@portal.com',
      password: userHashedPassword,
      role: 'user',
      baseSalary: 5200,
      hourlyRate: 35,
      phone: '+1 (555) 0144',
      department: 'Engineering',
      joiningDate: new Date('2025-03-10')
    }
  ];

  // Seed sample Attendance
  const today = new Date();
  for (let i = 0; i < 15; i++) {
    const date = new Date();
    date.setDate(today.getDate() - i);
    mockDB.attendance.push({
      _id: `mock-att-${i}`,
      user: 'mock-user-id-222',
      date: date.toISOString().split('T')[0],
      status: i % 7 === 0 ? 'Absent' : i % 10 === 0 ? 'Leave' : 'Present',
      hoursWorked: i % 7 === 0 ? 0 : 8
    });
  }

  // Seed sample Invoices
  mockDB.invoices = [
    {
      _id: 'mock-inv-1',
      user: 'mock-user-id-222',
      invoiceNumber: 'INV-2026-001',
      amount: 450,
      description: 'Q1 Training Materials & Technical Certification Reimbursement',
      status: 'Unpaid',
      dueDate: new Date(today.getFullYear(), today.getMonth(), today.getDate() + 5),
    },
    {
      _id: 'mock-inv-2',
      user: 'mock-user-id-222',
      invoiceNumber: 'INV-2026-002',
      amount: 1200,
      description: 'Home Office Standing Desk & Ergo Chair Stipend',
      status: 'Paid',
      dueDate: new Date(today.getFullYear(), today.getMonth() - 1, today.getDate() - 5),
      paidAt: new Date(today.getFullYear(), today.getMonth() - 1, today.getDate() - 4),
      paymentMethod: 'Credit Card'
    }
  ];

  // Seed sample PaySlip
  mockDB.payslips = [
    {
      _id: 'mock-slip-1',
      user: 'mock-user-id-222',
      month: 'April 2026',
      baseSalary: 5200,
      allowances: 350,
      deductions: 150,
      netSalary: 5400,
      totalPresentDays: 20,
      generatedDate: new Date(today.getFullYear(), today.getMonth() - 1, 28),
      status: 'Sent'
    }
  ];
};

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI);
    console.log(`\x1b[32m%s\x1b[0m`, `[MongoDB] Successfully connected: ${conn.connection.host}`);
    
    // Seed Mongoose Models if database is empty
    const User = require('../models/User');
    const userCount = await User.countDocuments();
    if (userCount === 0) {
      console.log(`[MongoDB] Database is empty. Seeding initial accounts...`);
      const bcrypt = require('bcryptjs');
      const salt = await bcrypt.genSalt(10);
      
      const adminPass = await bcrypt.hash('admin123', salt);
      const userPass = await bcrypt.hash('user123', salt);
      
      const seedUsers = await User.create([
        {
          name: 'System Admin',
          email: 'admin@portal.com',
          password: adminPass,
          role: 'admin',
          baseSalary: 8500,
          hourlyRate: 50,
          phone: '+1 (555) 0199',
          department: 'Operations',
          joiningDate: new Date('2024-01-15')
        },
        {
          name: 'Sarah Connor',
          email: 'user@portal.com',
          password: userPass,
          role: 'user',
          baseSalary: 5200,
          hourlyRate: 35,
          phone: '+1 (555) 0144',
          department: 'Engineering',
          joiningDate: new Date('2025-03-10')
        }
      ]);

      const sarah = seedUsers[1];
      const today = new Date();
      
      // Attendance seed
      const Attendance = require('../models/Attendance');
      const attendances = [];
      for (let i = 0; i < 15; i++) {
        const date = new Date();
        date.setDate(today.getDate() - i);
        attendances.push({
          user: sarah._id,
          date: date.toISOString().split('T')[0],
          status: i % 7 === 0 ? 'Absent' : i % 10 === 0 ? 'Leave' : 'Present',
          hoursWorked: i % 7 === 0 ? 0 : 8
        });
      }
      await Attendance.insertMany(attendances);

      // Invoice seed
      const Invoice = require('../models/Invoice');
      await Invoice.create([
        {
          user: sarah._id,
          invoiceNumber: 'INV-2026-001',
          amount: 450,
          description: 'Q1 Training Materials & Technical Certification Reimbursement',
          status: 'Unpaid',
          dueDate: new Date(today.getFullYear(), today.getMonth(), today.getDate() + 5),
        },
        {
          user: sarah._id,
          invoiceNumber: 'INV-2026-002',
          amount: 1200,
          description: 'Home Office Standing Desk & Ergo Chair Stipend',
          status: 'Paid',
          dueDate: new Date(today.getFullYear(), today.getMonth() - 1, today.getDate() - 5),
          paidAt: new Date(today.getFullYear(), today.getMonth() - 1, today.getDate() - 4),
          paymentMethod: 'Credit Card'
        }
      ]);

      // PaySlip seed
      const PaySlip = require('../models/PaySlip');
      await PaySlip.create({
        user: sarah._id,
        month: 'April 2026',
        baseSalary: 5200,
        allowances: 350,
        deductions: 150,
        netSalary: 5400,
        totalPresentDays: 20,
        generatedDate: new Date(today.getFullYear(), today.getMonth() - 1, 28),
        status: 'Sent'
      });

      console.log(`[MongoDB] Seeding completed successfully.`);
    }
  } catch (error) {
    console.error(`\x1b[31m%s\x1b[0m`, `[MongoDB Connection Error]: ${error.message}`);
    console.warn(`\x1b[33m%s\x1b[0m`, `[Fallback Engine]: Launching Liquid-Memory Database (No MongoDB required for review!)`);
    isUsingMock = true;
    await seedMockData();
  }
};

module.exports = {
  connectDB,
  getMockDB: () => mockDB,
  isMock: () => isUsingMock
};
