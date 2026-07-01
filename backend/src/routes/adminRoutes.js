const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const discountController = require('../controllers/discountController');
const { authenticate } = require('../middleware/auth');
const { requireRole } = require('../middleware/role');

router.use(authenticate, requireRole('ADMIN'));

// Monitoring
router.get('/dashboard', adminController.getDashboard);
router.get('/system-time', adminController.getSystemTimeInfo);

// Time simulation + overdue handling
router.post('/simulate-next-day', adminController.simulateNextDay);
router.post('/check-overdue', adminController.checkOverdueNow);

// Voucher / Promo generation (Admin-only write access)
router.post('/vouchers', discountController.createVoucher);
router.post('/promos', discountController.createPromo);

module.exports = router;
