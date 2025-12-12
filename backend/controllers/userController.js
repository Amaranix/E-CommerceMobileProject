const User = require('../models/User');
const Review = require('../models/Review');
const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Product = require('../models/Product');

// @desc    Mettre à jour le profil (username et photo)
// @route   PUT /api/users/profile
// @access  Private
exports.updateProfile = async (req, res) => {
  try {
    const { username, profilePhoto } = req.body;

    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({ 
        success: false,
        message: 'Utilisateur non trouvé.' 
      });
    }

    // Mettre à jour les champs
    if (username) user.username = username;
    if (profilePhoto) user.profilePhoto = profilePhoto;

    await user.save();

    res.status(200).json({
      success: true,
      message: 'Profil mis à jour avec succès.',
      data: {
        id: user._id,
        username: user.username,
        email: user.email,
        profilePhoto: user.profilePhoto,
        role: user.role
      }
    });
  } catch (error) {
    console.error('Erreur mise à jour profil:', error);
    res.status(500).json({ 
      success: false,
      message: 'Erreur lors de la mise à jour.',
      error: error.message 
    });
  }
};

// @desc    Supprimer un utilisateur (Admin)
// @route   DELETE /api/users/:id
// @access  Private/Admin
exports.deleteUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ 
        success: false,
        message: 'Utilisateur non trouvé.' 
      });
    }

    // Supprimer tous les avis de cet utilisateur
    await Review.deleteMany({ user: user._id });

    // Supprimer le panier
    await Cart.deleteOne({ user: user._id });

    // Supprimer toutes les commandes
    await Order.deleteMany({ user: user._id });

    // Recalculer les notes des produits (car les avis ont été supprimés)
    const products = await Product.find();
    for (let product of products) {
      const reviews = await Review.find({ product: product._id });
      if (reviews.length > 0) {
        const totalRating = reviews.reduce((sum, review) => sum + review.rating, 0);
        product.averageRating = totalRating / reviews.length;
        product.reviewCount = reviews.length;
      } else {
        product.averageRating = 0;
        product.reviewCount = 0;
      }
      await product.save();
    }

    // Supprimer l'utilisateur
    await User.findByIdAndDelete(user._id);

    res.status(200).json({
      success: true,
      message: 'Utilisateur supprimé avec succès.'
    });
  } catch (error) {
    console.error('Erreur suppression utilisateur:', error);
    res.status(500).json({ 
      success: false,
      message: 'Erreur lors de la suppression.',
      error: error.message 
    });
  }
};

// @desc    Rechercher des utilisateurs (Admin)
// @route   GET /api/users/search?q=...
// @access  Private/Admin
exports.searchUsers = async (req, res) => {
  try {
    const { q } = req.query;

    if (!q) {
      return res.status(400).json({ 
        success: false,
        message: 'Veuillez fournir un terme de recherche.' 
      });
    }

    const users = await User.find({
      $or: [
        { username: { $regex: q, $options: 'i' } },
        { email: { $regex: q, $options: 'i' } }
      ]
    }).select('-password');

    res.status(200).json({
      success: true,
      count: users.length,
      data: users
    });
  } catch (error) {
    console.error('Erreur recherche utilisateurs:', error);
    res.status(500).json({ 
      success: false,
      message: 'Erreur lors de la recherche.',
      error: error.message 
    });
  }
};

// @desc    Obtenir tous les utilisateurs (Admin)
// @route   GET /api/users
// @access  Private/Admin
exports.getAllUsers = async (req, res) => {
  try {
    const users = await User.find().select('-password');

    res.status(200).json({
      success: true,
      count: users.length,
      data: users
    });
  } catch (error) {
    console.error('Erreur récupération utilisateurs:', error);
    res.status(500).json({ 
      success: false,
      message: 'Erreur lors de la récupération.',
      error: error.message 
    });
  }
};