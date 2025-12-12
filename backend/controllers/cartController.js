const Cart = require('../models/Cart');
const Product = require('../models/Product');

// @desc    Obtenir le panier de l'utilisateur
// @route   GET /api/cart
// @access  Private
exports.getCart = async (req, res) => {
  try {
    let cart = await Cart.findOne({ user: req.user.id })
      .populate({
        path: 'items.product',
        select: 'name price images stock promotion isDeleted'
      });

    // Si le panier n'existe pas, le créer
    if (!cart) {
      cart = await Cart.create({ user: req.user.id, items: [] });
    }

    // Filtrer les produits supprimés
    cart.items = cart.items.filter(item => item.product && !item.product.isDeleted);
    await cart.save();

    res.status(200).json({
      success: true,
      data: cart
    });
  } catch (error) {
    console.error('Erreur récupération panier:', error);
    res.status(500).json({ 
      success: false,
      message: 'Erreur lors de la récupération du panier.',
      error: error.message 
    });
  }
};

// @desc    Ajouter un produit au panier
// @route   POST /api/cart/add
// @access  Private
exports.addToCart = async (req, res) => {
  try {
    const { productId, quantity } = req.body;

    // Vérifier que le produit existe et n'est pas supprimé
    const product = await Product.findOne({ 
      _id: productId,
      isDeleted: false 
    });

    if (!product) {
      return res.status(404).json({ 
        success: false,
        message: 'Produit non trouvé ou supprimé.' 
      });
    }

    // Vérifier le stock
    if (product.stock < quantity) {
      return res.status(400).json({ 
        success: false,
        message: 'Stock insuffisant.' 
      });
    }

    // Récupérer ou créer le panier
    let cart = await Cart.findOne({ user: req.user.id });

    if (!cart) {
      cart = await Cart.create({ 
        user: req.user.id, 
        items: [] 
      });
    }

    // Vérifier si le produit est déjà dans le panier
    const existingItem = cart.items.find(
      item => item.product.toString() === productId
    );

    if (existingItem) {
      // Mettre à jour la quantité
      existingItem.quantity += quantity;
    } else {
      // Ajouter le nouveau produit
      cart.items.push({ product: productId, quantity });
    }

    await cart.save();

    // Populer les données du produit
    await cart.populate({
      path: 'items.product',
      select: 'name price images stock promotion isDeleted'
    });

    res.status(200).json({
      success: true,
      message: 'Produit ajouté au panier.',
      data: cart
    });
  } catch (error) {
    console.error('Erreur ajout au panier:', error);
    res.status(500).json({ 
      success: false,
      message: 'Erreur lors de l\'ajout au panier.',
      error: error.message 
    });
  }
};

// @desc    Mettre à jour la quantité d'un produit dans le panier
// @route   PUT /api/cart/update
// @access  Private
exports.updateCartItem = async (req, res) => {
  try {
    const { productId, quantity } = req.body;

    if (quantity < 1) {
      return res.status(400).json({ 
        success: false,
        message: 'La quantité doit être au moins 1.' 
      });
    }

    const cart = await Cart.findOne({ user: req.user.id });

    if (!cart) {
      return res.status(404).json({ 
        success: false,
        message: 'Panier non trouvé.' 
      });
    }

    // Trouver le produit dans le panier
    const item = cart.items.find(
      item => item.product.toString() === productId
    );

    if (!item) {
      return res.status(404).json({ 
        success: false,
        message: 'Produit non trouvé dans le panier.' 
      });
    }

    // Vérifier le stock
    const product = await Product.findById(productId);
    if (product.stock < quantity) {
      return res.status(400).json({ 
        success: false,
        message: 'Stock insuffisant.' 
      });
    }

    // Mettre à jour la quantité
    item.quantity = quantity;
    await cart.save();

    await cart.populate({
      path: 'items.product',
      select: 'name price images stock promotion isDeleted'
    });

    res.status(200).json({
      success: true,
      message: 'Quantité mise à jour.',
      data: cart
    });
  } catch (error) {
    console.error('Erreur mise à jour panier:', error);
    res.status(500).json({ 
      success: false,
      message: 'Erreur lors de la mise à jour.',
      error: error.message 
    });
  }
};

// @desc    Retirer un produit du panier
// @route   DELETE /api/cart/remove/:productId
// @access  Private
exports.removeFromCart = async (req, res) => {
  try {
    const cart = await Cart.findOne({ user: req.user.id });

    if (!cart) {
      return res.status(404).json({ 
        success: false,
        message: 'Panier non trouvé.' 
      });
    }

    // Retirer le produit
    cart.items = cart.items.filter(
      item => item.product.toString() !== req.params.productId
    );

    await cart.save();

    await cart.populate({
      path: 'items.product',
      select: 'name price images stock promotion isDeleted'
    });

    res.status(200).json({
      success: true,
      message: 'Produit retiré du panier.',
      data: cart
    });
  } catch (error) {
    console.error('Erreur retrait du panier:', error);
    res.status(500).json({ 
      success: false,
      message: 'Erreur lors du retrait.',
      error: error.message 
    });
  }
};

// @desc    Vider le panier
// @route   DELETE /api/cart/clear
// @access  Private
exports.clearCart = async (req, res) => {
  try {
    const cart = await Cart.findOne({ user: req.user.id });

    if (!cart) {
      return res.status(404).json({ 
        success: false,
        message: 'Panier non trouvé.' 
      });
    }

    cart.items = [];
    await cart.save();

    res.status(200).json({
      success: true,
      message: 'Panier vidé.',
      data: cart
    });
  } catch (error) {
    console.error('Erreur vidage panier:', error);
    res.status(500).json({ 
      success: false,
      message: 'Erreur lors du vidage.',
      error: error.message 
    });
  }
};