require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { connectDB } = require('./config/db');

// Initialize server app
const app = express();

// Standard parsers and configurations
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve API roots welcome
app.get('/api', (req, res) => {
  const dbConfig = require('./config/db');
  res.json({
    status: 'Online',
    message: '✨ Welcome to the Liquidmorphism Employee & Billing API Services.',
    database: dbConfig.isMock() ? 'Liquid-Memory Fallback Engine' : 'Production MongoDB Atlas',
    version: '1.0.0'
  });
});

// Import route blueprints
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const adminRoutes = require('./routes/adminRoutes');

// Mount routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/admin', adminRoutes);

// Polished error handler middleware
app.use((err, req, res, next) => {
  console.error('[Global Express Handler]:', err.stack);
  res.status(err.status || 500).json({
    message: err.message || 'Internal Liquid Service Error',
    error: process.env.NODE_ENV === 'development' ? err.stack : {}
  });
});

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  // Establish Database connection first
  await connectDB();

  app.listen(PORT, () => {
    console.log(`\x1b[36m%s\x1b[0m`, `[Server] Active and listening on port ${PORT}`);
  });
};

startServer();
