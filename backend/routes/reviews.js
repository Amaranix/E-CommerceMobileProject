const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { adminOnly } = require('../middleware/admin');
const {
  addReview,
  getProductReviews,
  updateReview,
  deleteReview
} = require('../controllers/reviewController');

// Routes publiques
router.get('/product/:productId', getProductReviews);

// Routes protégées (utilisateur connecté)
router.post('/', protect, addReview);
router.put('/:id', protect, updateReview);
router.delete('/:id', protect, deleteReview);

module.exports = router;