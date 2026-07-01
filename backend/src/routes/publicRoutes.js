const express = require('express');
const router = express.Router();
const publicController = require('../controllers/publicController');
const { optionalAuth } = require('../middleware/auth');

// Guests may browse products, product details, stores, and reviews freely
router.get('/products', publicController.getProducts);
router.get('/products/:id', publicController.getProductById);
router.get('/stores', publicController.getStores);
router.get('/stores/:id', publicController.getStoreById);
router.get('/reviews', publicController.getReviews);

// Guests OR logged-in users may submit an application review without checkout
router.post('/reviews', optionalAuth, publicController.createReview);

module.exports = router;
