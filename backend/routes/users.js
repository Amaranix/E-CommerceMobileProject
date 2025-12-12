const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { adminOnly } = require('../middleware/admin');
const {
  updateProfile,
  deleteUser,
  searchUsers,
  getAllUsers
} = require('../controllers/userController');

// Routes protégées (utilisateur connecté)
router.put('/profile', protect, updateProfile);

// Routes admin
router.get('/', protect, adminOnly, getAllUsers);
router.get('/search', protect, adminOnly, searchUsers);
router.delete('/:id', protect, adminOnly, deleteUser);

module.exports = router;