const express = require('express');
const router = express.Router();
const driverController = require('../controllers/driverController');
const { authenticate } = require('../middleware/auth');
const { requireRole } = require('../middleware/role');

router.use(authenticate, requireRole('DRIVER'));

router.get('/jobs', driverController.findJobs);
router.get('/jobs/:id', driverController.getJobDetail);
router.post('/jobs/:id/take', driverController.takeJob);
router.post('/jobs/:id/complete', driverController.completeJob);
router.get('/dashboard', driverController.getDashboard);

module.exports = router;
