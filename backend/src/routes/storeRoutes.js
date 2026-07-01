const express = require('express');
const router = express.Router();
const storeController = require('../controllers/storeController');
const { authenticate } = require('../middleware/auth');
const { requireRole } = require('../middleware/role');

router.use(authenticate, requireRole('SELLER'));

router.post('/', storeController.upsertStore);
router.get('/me', storeController.getMyStore);

module.exports = router;
