const jwt = require('jsonwebtoken');
const User = require('../models/User');
const dbConfig = require('../config/db');

const protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      // Get token from header
      token = req.headers.authorization.split(' ')[1];

      // Verify token
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'supersecretliquidmorphismkey1234567890');

      if (dbConfig.isMock()) {
        const mockDB = dbConfig.getMockDB();
        const user = mockDB.users.find(u => u._id === decoded.id);
        if (!user) {
          return res.status(401).json({ message: 'Not authorized, user not found in mock store' });
        }
        // Exclude password from request user
        const { password, ...userWithoutPassword } = user;
        req.user = userWithoutPassword;
        req.user._id = user._id; // ensure ID is accessible standardly
      } else {
        // Get user from the token
        req.user = await User.findById(decoded.id).select('-password');
        if (!req.user) {
          return res.status(401).json({ message: 'Not authorized, user not found' });
        }
      }

      return next();
    } catch (error) {
      console.error('[Auth Middleware Error]:', error);
      return res.status(401).json({ message: 'Not authorized, token failed' });
    }
  }

  if (!token) {
    return res.status(401).json({ message: 'Not authorized, no token provided' });
  }
};

const isAdmin = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    res.status(403).json({ message: 'Access denied: Admin authorization required' });
  }
};

module.exports = { protect, isAdmin };
