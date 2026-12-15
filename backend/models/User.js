const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const UserSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  email: {
    type: String,
    required: true,
    unique: true
  },
  password: {
    type: String,
    required: true
  },
  role: {
    type: String,
    enum: ['admin', 'user'],
    default: 'user'
  },
  baseSalary: {
    type: Number,
    default: 3000
  },
  hourlyRate: {
    type: Number,
    default: 20
  },
  phone: {
    type: String,
    default: ''
  },
  department: {
    type: String,
    default: 'Staff'
  },
  joiningDate: {
    type: Date,
    default: Date.now
  },
  resetOtp: {
    type: String,
    default: null
  },
  resetOtpExpires: {
    type: Date,
    default: null
  }
}, {
  timestamps: true
});

UserSchema.pre('save', async function hashPasswordOnSave(next) {
  if (!this.isModified('password')) return next();

  try {
    if (this.password && !String(this.password).startsWith('$2')) {
      const salt = await bcrypt.genSalt(10);
      this.password = await bcrypt.hash(String(this.password).trim(), salt);
    }
    next();
  } catch (err) {
    next(err);
  }
});

module.exports = mongoose.model('User', UserSchema);
