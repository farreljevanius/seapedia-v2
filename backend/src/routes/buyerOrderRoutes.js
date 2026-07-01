const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const { authenticate } = require('../middleware/auth');
const { requireRole } = require('../middleware/role');

router.use(authenticate, requireRole('BUYER'));

router.post('/checkout', orderController.checkout);
router.get('/orders', orderController.getBuyerOrders);
router.get('/orders/:id', orderController.getBuyerOrderById);
router.get('/report', orderController.getBuyerReport);

module.exports = router;
