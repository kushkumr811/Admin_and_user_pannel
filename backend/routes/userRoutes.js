const express = require('express');
const router = express.Router();
const { getProfile, getAttendance, getInvoices, getPaySlips, payInvoice } = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect); // protect all endpoints in this router

router.get('/profile', getProfile);
router.get('/attendance', getAttendance);
router.get('/invoices', getInvoices);
router.get('/payslips', getPaySlips);
router.put('/pay-invoice/:id', payInvoice);

module.exports = router;
