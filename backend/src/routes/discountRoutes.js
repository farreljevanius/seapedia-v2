const express = require('express');
const router = express.Router();
const discountController = require('../controllers/discountController');
const { authenticate } = require('../middleware/auth');
const { requireRole } = require('../middleware/role');

// Open listing so Buyers can browse active discounts before checkout
router.get('/vouchers', discountController.getVouchers);
router.get('/vouchers/:id', discountController.getVoucherById);
router.get('/promos', discountController.getPromos);
router.get('/promos/:id', discountController.getPromoById);

// Used by the checkout page to preview a discount's effect
router.post('/validate', authenticate, requireRole('BUYER'), discountController.validateDiscount);

module.exports = router;
