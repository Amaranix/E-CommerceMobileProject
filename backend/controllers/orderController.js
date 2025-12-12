const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Product = require('../models/Product');

// @desc    Créer une commande (passer commande)
// @route   POST /api/orders
// @access  Private
exports.createOrder = async (req, res) => {
  try {
    // Récupérer le panier de l'utilisateur
    const cart = await Cart.findOne({ user: req.user.id })
      .populate('items.product');

    if (!cart || cart.items.length === 0) {
      return res.status(400).json({ 
        success: false,
        message: 'Votre panier est vide.' 
      });
    }

    // Vérifier le stock et calculer le total
    let totalAmount = 0;
    const orderItems = [];

    for (let item of cart.items) {
      const product = item.product;

      // Vérifier que le produit existe et n'est pas supprimé
      if (!product || product.isDeleted) {
        return res.status(400).json({ 
          success: false,
          message: `Le produit ${product ? product.name : 'inconnu'} n'est plus disponible.` 
        });
      }

      // Vérifier le stock
      if (product.stock < item.quantity) {
        return res.status(400).json({ 
          success: false,
          message: `Stock insuffisant pour ${product.name}.` 
        });
      }

      // Calculer le prix (avec promotion si applicable)
      let price = product.price;
      if (product.promotion.isActive) {
        price = product.price * (1 - product.promotion.percentage / 100);
      }

      totalAmount += price * item.quantity;

      // Créer le snapshot du produit
      orderItems.push({
        product: product._id,
        productSnapshot: {
          name: product.name,
          price: price,
          image: product.images[0] || ''
        },
        quantity: item.quantity,
        price: price
      });

      // Déduire du stock
      product.stock -= item.quantity;
      await product.save();
    }

    // Générer un numéro de commande unique
    const orderNumber = await Order.generateOrderNumber();

    // Créer la commande
    const order = await Order.create({
      orderNumber,
      user: req.user.id,
      items: orderItems,
      totalAmount,
      status: 'en attente'
    });

    // Vider le panier
    cart.items = [];
    await cart.save();

    // Populer les données
    await order.populate('items.product', 'name images');

    res.status(201).json({
      success: true,
      message: 'Commande créée avec succès.',
      data: order
    });
  } catch (error) {
    console.error('Erreur création commande:', error);
    res.status(500).json({ 
      success: false,
      message: 'Erreur lors de la création de la commande.',
      error: error.message 
    });
  }
};

// @desc    Obtenir les commandes de l'utilisateur
// @route   GET /api/orders/my-orders
// @access  Private
exports.getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user.id })
      .populate('items.product', 'name images')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: orders.length,
      data: orders
    });
  } catch (error) {
    console.error('Erreur récupération commandes:', error);
    res.status(500).json({ 
      success: false,
      message: 'Erreur lors de la récupération.',
      error: error.message 
    });
  }
};

// @desc    Obtenir une commande par ID
// @route   GET /api/orders/:id
// @access  Private
exports.getOrderById = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('items.product', 'name images')
      .populate('user', 'username email');

    if (!order) {
      return res.status(404).json({ 
        success: false,
        message: 'Commande non trouvée.' 
      });
    }

    // Vérifier que l'utilisateur peut voir cette commande
    if (order.user._id.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ 
        success: false,
        message: 'Non autorisé à voir cette commande.' 
      });
    }

    res.status(200).json({
      success: true,
      data: order
    });
  } catch (error) {
    console.error('Erreur récupération commande:', error);
    res.status(500).json({ 
      success: false,
      message: 'Erreur lors de la récupération.',
      error: error.message 
    });
  }
};

// @desc    Annuler une commande (utilisateur)
// @route   DELETE /api/orders/:id
// @access  Private
exports.cancelOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ 
        success: false,
        message: 'Commande non trouvée.' 
      });
    }

    // Vérifier que c'est bien la commande de l'utilisateur
    if (order.user.toString() !== req.user.id) {
      return res.status(403).json({ 
        success: false,
        message: 'Non autorisé à annuler cette commande.' 
      });
    }

    // Vérifier que la commande est en attente
    if (order.status !== 'en attente') {
      return res.status(400).json({ 
        success: false,
        message: 'Vous ne pouvez annuler que les commandes en attente.' 
      });
    }

    // Remettre le stock
    for (let item of order.items) {
      const product = await Product.findById(item.product);
      if (product && !product.isDeleted) {
        product.stock += item.quantity;
        await product.save();
      }
    }

    // Supprimer la commande
    await Order.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: 'Commande annulée avec succès.'
    });
  } catch (error) {
    console.error('Erreur annulation commande:', error);
    res.status(500).json({ 
      success: false,
      message: 'Erreur lors de l\'annulation.',
      error: error.message 
    });
  }
};

// @desc    Obtenir toutes les commandes (Admin)
// @route   GET /api/orders
// @access  Private/Admin
exports.getAllOrders = async (req, res) => {
  try {
    const { status, sortBy } = req.query;

    // Construire le filtre
    let filter = {};
    if (status) filter.status = status;

    // Construire le tri
    let sortOption = {};
    if (sortBy === 'newest') {
      sortOption = { createdAt: -1 };
    } else if (sortBy === 'oldest') {
      sortOption = { createdAt: 1 };
    } else {
      sortOption = { createdAt: -1 };
    }

    const orders = await Order.find(filter)
      .populate('user', 'username email')
      .populate('items.product', 'name images')
      .sort(sortOption);

    res.status(200).json({
      success: true,
      count: orders.length,
      data: orders
    });
  } catch (error) {
    console.error('Erreur récupération toutes commandes:', error);
    res.status(500).json({ 
      success: false,
      message: 'Erreur lors de la récupération.',
      error: error.message 
    });
  }
};

// @desc    Mettre à jour le statut d'une commande (Admin)
// @route   PUT /api/orders/:id/status
// @access  Private/Admin
exports.updateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;

    if (!['en attente', 'confirmé', 'livré'].includes(status)) {
      return res.status(400).json({ 
        success: false,
        message: 'Statut invalide.' 
      });
    }

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ 
        success: false,
        message: 'Commande non trouvée.' 
      });
    }

    order.status = status;
    await order.save();

    res.status(200).json({
      success: true,
      message: 'Statut mis à jour avec succès.',
      data: order
    });
  } catch (error) {
    console.error('Erreur mise à jour statut:', error);
    res.status(500).json({ 
      success: false,
      message: 'Erreur lors de la mise à jour.',
      error: error.message 
    });
  }
};

// @desc    Supprimer une commande (Admin)
// @route   DELETE /api/orders/:id/admin
// @access  Private/Admin
exports.deleteOrderAdmin = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ 
        success: false,
        message: 'Commande non trouvée.' 
      });
    }

    await Order.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: 'Commande supprimée avec succès.'
    });
  } catch (error) {
    console.error('Erreur suppression commande:', error);
    res.status(500).json({ 
      success: false,
      message: 'Erreur lors de la suppression.',
      error: error.message 
    });
  }
};