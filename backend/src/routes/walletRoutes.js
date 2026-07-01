const express = require('express');
const router = express.Router();
const walletController = require('../controllers/walletController');
const { authenticate } = require('../middleware/auth');
const { requireRole } = require('../middleware/role');

router.use(authenticate, requireRole('BUYER'));

router.get('/', walletController.getWallet);
router.post('/topup', walletController.topUp);

module.exports = router;
