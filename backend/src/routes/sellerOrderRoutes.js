const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const { authenticate } = require('../middleware/auth');
const { requireRole } = require('../middleware/role');

router.use(authenticate, requireRole('SELLER'));

router.get('/orders', orderController.getSellerOrders);
router.get('/orders/:id', orderController.getSellerOrderById);
router.post('/orders/:id/process', orderController.processOrder);
router.get('/report', orderController.getSellerReport);

module.exports = router;
