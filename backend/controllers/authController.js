const jwt = require('jsonwebtoken');
const User = require('../models/User');
const dbConfig = require('../config/db');
const { sendOtpEmail } = require('../utils/emailService');
const {
  normalizeEmail,
  normalizePassword,
  hashPassword,
  comparePassword
} = require('../utils/password');

const OTP_EXPIRY_MS = 10 * 60 * 1000;

const generateToken = (id) => {
  return jwt.sign({ id: String(id) }, process.env.JWT_SECRET || 'supersecretliquidmorphismkey1234567890', {
    expiresIn: '30d'
  });
};

const generateOtp = () => String(Math.floor(100000 + Math.random() * 900000));

const findUserByEmail = async (email) => {
  const normalized = normalizeEmail(email);
  if (!normalized) return null;

  if (dbConfig.isMock()) {
    const mockDB = dbConfig.getMockDB();
    return mockDB.users.find((u) => u.email === normalized) || null;
  }

  return User.findOne({ email: normalized });
};

const saveUserOtp = async (user, otp) => {
  const expires = new Date(Date.now() + OTP_EXPIRY_MS);

  if (dbConfig.isMock()) {
    user.resetOtp = otp;
    user.resetOtpExpires = expires;
    return;
  }

  user.resetOtp = otp;
  user.resetOtpExpires = expires;
  await user.save();
};

const clearUserOtp = async (user) => {
  if (dbConfig.isMock()) {
    user.resetOtp = null;
    user.resetOtpExpires = null;
    return;
  }

  user.resetOtp = undefined;
  user.resetOtpExpires = undefined;
  await user.save();
};

const isOtpValid = (user, otp) => {
  if (!user?.resetOtp || !user?.resetOtpExpires) return false;
  if (String(user.resetOtp) !== String(otp).trim()) return false;
  return new Date(user.resetOtpExpires).getTime() > Date.now();
};

// @desc    Register a new user
// @route   POST /api/auth/signup
// @access  Public
const registerUser = async (req, res) => {
  const name = req.body.name?.trim();
  const email = normalizeEmail(req.body.email);
  const password = normalizePassword(req.body.password);
  const { role } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ message: 'Please provide name, email and password' });
  }

  if (password.length < 6) {
    return res.status(400).json({ message: 'Password must be at least 6 characters' });
  }

  try {
    const isMock = dbConfig.isMock();

    if (isMock) {
      const mockDB = dbConfig.getMockDB();
      const userExists = mockDB.users.some((u) => u.email === email);

      if (userExists) {
        return res.status(400).json({ message: 'User already exists' });
      }

      const hashedPassword = await hashPassword(password);

      const newUser = {
        _id: 'mock-user-' + Math.random().toString(36).substr(2, 9),
        name,
        email,
        password: hashedPassword,
        role: role === 'admin' ? 'admin' : 'user',
        baseSalary: 3000,
        hourlyRate: 20,
        phone: '',
        department: 'Staff',
        joiningDate: new Date(),
        resetOtp: null,
        resetOtpExpires: null
      };

      mockDB.users.push(newUser);

      return res.status(201).json({
        _id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
        token: generateToken(newUser._id)
      });
    }

    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const hashedPassword = await hashPassword(password);

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      role: role === 'admin' ? 'admin' : 'user'
    });

    return res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: generateToken(user._id)
    });
  } catch (error) {
    console.error('[Signup Error]:', error);
    res.status(500).json({ message: 'Internal Server Error' });
  }
};

// @desc    Authenticate a user & get token
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res) => {
  const email = normalizeEmail(req.body.email);
  const password = normalizePassword(req.body.password);

  if (!email || !password) {
    return res.status(400).json({ message: 'Please provide email and password' });
  }

  try {
    const user = await findUserByEmail(email);

    if (user && (await comparePassword(password, user.password))) {
      return res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        token: generateToken(user._id)
      });
    }

    return res.status(401).json({ message: 'Invalid email or password' });
  } catch (error) {
    console.error('[Login Error]:', error);
    res.status(500).json({ message: 'Internal Server Error' });
  }
};

// @desc    Send OTP to user email for password reset
// @route   POST /api/auth/forgot-password
// @access  Public
const forgotPassword = async (req, res) => {
  const email = normalizeEmail(req.body.email);

  if (!email) {
    return res.status(400).json({ message: 'Please provide email' });
  }

  try {
    const user = await findUserByEmail(email);

    if (!user) {
      return res.status(404).json({ message: 'No account with this email address exists' });
    }

    const otp = generateOtp();
    await saveUserOtp(user, otp);

    const mailResult = await sendOtpEmail(email, otp, user.name);

    return res.json({
      success: true,
      message: `A 6-digit OTP has been sent to ${email}. Check your inbox (and spam folder).`,
      expiresInMinutes: 10,
      previewUrl: mailResult.previewUrl || undefined,
      usedTestInbox: mailResult.usedEthereal || false
    });
  } catch (error) {
    console.error('[Forgot Password Error]:', error);
    res.status(500).json({ message: 'Failed to send OTP email. Check SMTP settings and try again.' });
  }
};

// @desc    Reset password using OTP
// @route   POST /api/auth/reset-password
// @access  Public
const resetPassword = async (req, res) => {
  const email = normalizeEmail(req.body.email);
  const otp = String(req.body.otp || '').trim();
  const newPassword = normalizePassword(req.body.newPassword);

  if (!email || !otp || !newPassword) {
    return res.status(400).json({ message: 'Please provide email, OTP, and new password' });
  }

  if (newPassword.length < 6) {
    return res.status(400).json({ message: 'New password must be at least 6 characters' });
  }

  try {
    const user = await findUserByEmail(email);

    if (!user) {
      return res.status(404).json({ message: 'No account with this email address exists' });
    }

    if (!isOtpValid(user, otp)) {
      return res.status(400).json({ message: 'Invalid or expired OTP. Request a new code.' });
    }

    if (dbConfig.isMock()) {
      user.password = await hashPassword(newPassword);
      await clearUserOtp(user);
    } else {
      user.password = newPassword;
      user.resetOtp = undefined;
      user.resetOtpExpires = undefined;
      await user.save();
    }

    return res.json({
      success: true,
      message: 'Password updated successfully. You can now sign in with your new password.'
    });
  } catch (error) {
    console.error('[Reset Password Error]:', error);
    res.status(500).json({ message: 'Internal Server Error' });
  }
};

module.exports = { registerUser, loginUser, forgotPassword, resetPassword };
