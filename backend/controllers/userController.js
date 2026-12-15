const User = require('../models/User');
const Attendance = require('../models/Attendance');
const Invoice = require('../models/Invoice');
const PaySlip = require('../models/PaySlip');
const dbConfig = require('../config/db');

// @desc    Get current user profile
// @route   GET /api/users/profile
// @access  Private
const getProfile = async (req, res) => {
  try {
    if (dbConfig.isMock()) {
      return res.json(req.user);
    } else {
      const user = await User.findById(req.user._id).select('-password');
      return res.json(user);
    }
  } catch (error) {
    console.error('[Get Profile Error]:', error);
    res.status(500).json({ message: 'Internal Server Error' });
  }
};

// @desc    Get user attendance history
// @route   GET /api/users/attendance
// @access  Private
const getAttendance = async (req, res) => {
  try {
    const userId = req.user._id;

    if (dbConfig.isMock()) {
      const mockDB = dbConfig.getMockDB();
      const attendance = mockDB.attendance.filter(a => a.user === userId || String(a.user) === String(userId));
      return res.json(attendance);
    } else {
      const attendance = await Attendance.find({ user: userId }).sort({ date: -1 });
      return res.json(attendance);
    }
  } catch (error) {
    console.error('[Get User Attendance Error]:', error);
    res.status(500).json({ message: 'Internal Server Error' });
  }
};

// @desc    Get user invoices list
// @route   GET /api/users/invoices
// @access  Private
const getInvoices = async (req, res) => {
  try {
    const userId = req.user._id;

    if (dbConfig.isMock()) {
      const mockDB = dbConfig.getMockDB();
      const invoices = mockDB.invoices.filter(i => i.user === userId || String(i.user) === String(userId));
      return res.json(invoices);
    } else {
      const invoices = await Invoice.find({ user: userId }).sort({ createdAt: -1 });
      return res.json(invoices);
    }
  } catch (error) {
    console.error('[Get User Invoices Error]:', error);
    res.status(500).json({ message: 'Internal Server Error' });
  }
};

// @desc    Get user payslips history
// @route   GET /api/users/payslips
// @access  Private
const getPaySlips = async (req, res) => {
  try {
    const userId = req.user._id;

    if (dbConfig.isMock()) {
      const mockDB = dbConfig.getMockDB();
      const payslips = mockDB.payslips.filter(p => p.user === userId || String(p.user) === String(userId));
      return res.json(payslips);
    } else {
      const payslips = await PaySlip.find({ user: userId }).sort({ generatedDate: -1 });
      return res.json(payslips);
    }
  } catch (error) {
    console.error('[Get User PaySlips Error]:', error);
    res.status(500).json({ message: 'Internal Server Error' });
  }
};

// @desc    Simulate and complete invoice payment
// @route   PUT /api/users/pay-invoice/:id
// @access  Private
const payInvoice = async (req, res) => {
  const { paymentMethod } = req.body;
  const invoiceId = req.params.id;

  if (!paymentMethod) {
    return res.status(400).json({ message: 'Please specify payment method' });
  }

  try {
    if (dbConfig.isMock()) {
      const mockDB = dbConfig.getMockDB();
      const invoice = mockDB.invoices.find(i => i._id === invoiceId && (i.user === req.user._id || String(i.user) === String(req.user._id)));

      if (!invoice) {
        return res.status(404).json({ message: 'Invoice not found or unauthorized' });
      }

      if (invoice.status === 'Paid') {
        return res.status(400).json({ message: 'Invoice is already settled' });
      }

      invoice.status = 'Paid';
      invoice.paidAt = new Date();
      invoice.paymentMethod = paymentMethod;

      return res.json({
        success: true,
        message: 'Payment completed successfully. Liquid ledger synchronized.',
        invoice
      });
    } else {
      const invoice = await Invoice.findOne({ _id: invoiceId, user: req.user._id });

      if (!invoice) {
        return res.status(404).json({ message: 'Invoice not found or unauthorized' });
      }

      if (invoice.status === 'Paid') {
        return res.status(400).json({ message: 'Invoice is already settled' });
      }

      invoice.status = 'Paid';
      invoice.paidAt = new Date();
      invoice.paymentMethod = paymentMethod;

      await invoice.save();

      return res.json({
        success: true,
        message: 'Payment completed successfully.',
        invoice
      });
    }
  } catch (error) {
    console.error('[Pay Invoice Error]:', error);
    res.status(500).json({ message: 'Internal Server Error' });
  }
};

module.exports = { getProfile, getAttendance, getInvoices, getPaySlips, payInvoice };
