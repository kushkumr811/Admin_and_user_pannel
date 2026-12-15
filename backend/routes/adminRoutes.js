const express = require('express');
const router = express.Router();
const { protect, isAdmin } = require('../middleware/authMiddleware');
const {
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
} = require('../controllers/adminController');

router.use(protect);
router.use(isAdmin); // Ensure only admins can execute these

// User CRUD
router.route('/users')
  .get(getUsers)
  .post(createUser);

router.route('/users/:id')
  .put(updateUser)
  .delete(deleteUser);

// Attendance CRUD
router.route('/attendance')
  .get(getAttendance)
  .post(postAttendance);

// Invoice CRUD
router.route('/invoices')
  .get(getInvoices)
  .post(createInvoice);

router.route('/invoices/:id')
  .put(updateInvoice)
  .delete(deleteInvoice);

// Salary calculations and payslip issuance
router.post('/salary/calculate', calculateSalary);
router.post('/payslip/generate', generateAndSendPaySlip);
router.get('/payslips', getPaySlips);

module.exports = router;
