const mongoose = require('mongoose');

const PaySlipSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  month: {
    type: String, // format: "Month YYYY" e.g., "May 2026"
    required: true
  },
  baseSalary: {
    type: Number,
    required: true
  },
  allowances: {
    type: Number,
    default: 0
  },
  deductions: {
    type: Number,
    default: 0
  },
  netSalary: {
    type: Number,
    required: true
  },
  totalPresentDays: {
    type: Number,
    default: 0
  },
  generatedDate: {
    type: Date,
    default: Date.now
  },
  status: {
    type: String,
    enum: ['Draft', 'Sent'],
    default: 'Draft'
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('PaySlip', PaySlipSchema);
