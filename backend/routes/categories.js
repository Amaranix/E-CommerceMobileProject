const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { adminOnly } = require('../middleware/admin');
const {
  createCategory,
  getAllCategories,
  deleteCategory,
  addSubcategory,
  deleteSubcategory
} = require('../controllers/categoryController');

// Routes publiques
router.get('/', getAllCategories);

// Routes admin
router.post('/', protect, adminOnly, createCategory);
router.delete('/:id', protect, adminOnly, deleteCategory);
router.post('/:id/subcategories', protect, adminOnly, addSubcategory);
router.delete('/:id/subcategories/:subId', protect, adminOnly, deleteSubcategory);

module.exports = router;