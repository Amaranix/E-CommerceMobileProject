const Product = require('../models/Product');
const Cart = require('../models/Cart');

// @desc    Créer un produit (Admin)
// @route   POST /api/products
// @access  Private/Admin
exports.createProduct = async (req, res) => {
  try {
    const { name, description, price, category, subcategory, stock, images } = req.body;

    const product = await Product.create({
      name,
      description,
      price,
      category,
      subcategory,
      stock,
      images: images || []
    });

    res.status(201).json({
      success: true,
      message: 'Produit créé avec succès.',
      data: product
    });
  } catch (error) {
    console.error('Erreur création produit:', error);
    res.status(500).json({ 
      success: false,
      message: 'Erreur lors de la création.',
      error: error.message 
    });
  }
};

// @desc    Obtenir tous les produits avec filtres
// @route   GET /api/products
// @access  Public
exports.getAllProducts = async (req, res) => {
  try {
    const { 
      category, 
      subcategory, 
      inStock, 
      onPromotion, 
      sortBy,
      search 
    } = req.query;

    // Construire le filtre
    let filter = { isDeleted: false };

    if (category) filter.category = category;
    if (subcategory) filter.subcategory = subcategory;
    if (inStock === 'true') filter.stock = { $gt: 0 };
    if (onPromotion === 'true') filter['promotion.isActive'] = true;
    if (search) {
      filter.name = { $regex: search, $options: 'i' };
    }

    // Construire le tri
    let sortOption = {};
    switch (sortBy) {
      case 'newest':
        sortOption = { createdAt: -1 };
        break;
      case 'oldest':
        sortOption = { createdAt: 1 };
        break;
      case 'topRated':
        sortOption = { averageRating: -1 };
        break;
      case 'mostReviews':
        sortOption = { reviewCount: -1 };
        break;
      default:
        sortOption = { createdAt: -1 };
    }

    const products = await Product.find(filter)
      .populate('category', 'name')
      .sort(sortOption);

    res.status(200).json({
      success: true,
      count: products.length,
      data: products
    });
  } catch (error) {
    console.error('Erreur récupération produits:', error);
    res.status(500).json({ 
      success: false,
      message: 'Erreur lors de la récupération.',
      error: error.message 
    });
  }
};

// @desc    Obtenir un produit par ID
// @route   GET /api/products/:id
// @access  Public
exports.getProductById = async (req, res) => {
  try {
    const product = await Product.findOne({ 
      _id: req.params.id,
      isDeleted: false 
    }).populate('category', 'name');

    if (!product) {
      return res.status(404).json({ 
        success: false,
        message: 'Produit non trouvé.' 
      });
    }

    res.status(200).json({
      success: true,
      data: product
    });
  } catch (error) {
    console.error('Erreur récupération produit:', error);
    res.status(500).json({ 
      success: false,
      message: 'Erreur lors de la récupération.',
      error: error.message 
    });
  }
};

// @desc    Mettre à jour un produit (Admin)
// @route   PUT /api/products/:id
// @access  Private/Admin
exports.updateProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ 
        success: false,
        message: 'Produit non trouvé.' 
      });
    }

    const updatedProduct = await Product.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    res.status(200).json({
      success: true,
      message: 'Produit mis à jour avec succès.',
      data: updatedProduct
    });
  } catch (error) {
    console.error('Erreur mise à jour produit:', error);
    res.status(500).json({ 
      success: false,
      message: 'Erreur lors de la mise à jour.',
      error: error.message 
    });
  }
};

// @desc    Supprimer un produit (Admin)
// @route   DELETE /api/products/:id
// @access  Private/Admin
exports.deleteProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ 
        success: false,
        message: 'Produit non trouvé.' 
      });
    }

    // Soft delete : marquer comme supprimé
    product.isDeleted = true;
    await product.save();

    // Retirer le produit de tous les paniers
    await Cart.updateMany(
      { 'items.product': product._id },
      { $pull: { items: { product: product._id } } }
    );

    res.status(200).json({
      success: true,
      message: 'Produit supprimé avec succès.'
    });
  } catch (error) {
    console.error('Erreur suppression produit:', error);
    res.status(500).json({ 
      success: false,
      message: 'Erreur lors de la suppression.',
      error: error.message 
    });
  }
};

// @desc    Ajouter/Modifier une promotion (Admin)
// @route   PUT /api/products/:id/promotion
// @access  Private/Admin
exports.updatePromotion = async (req, res) => {
  try {
    const { isActive, percentage } = req.body;

    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ 
        success: false,
        message: 'Produit non trouvé.' 
      });
    }

    product.promotion.isActive = isActive;
    product.promotion.percentage = percentage || 0;
    await product.save();

    res.status(200).json({
      success: true,
      message: 'Promotion mise à jour avec succès.',
      data: product
    });
  } catch (error) {
    console.error('Erreur mise à jour promotion:', error);
    res.status(500).json({ 
      success: false,
      message: 'Erreur lors de la mise à jour.',
      error: error.message 
    });
  }
};

// @desc    Rechercher des produits (Admin)
// @route   GET /api/products/search?q=...
// @access  Public
exports.searchProducts = async (req, res) => {
  try {
    const { q } = req.query;

    if (!q) {
      return res.status(400).json({ 
        success: false,
        message: 'Veuillez fournir un terme de recherche.' 
      });
    }

    const products = await Product.find({
      name: { $regex: q, $options: 'i' },
      isDeleted: false
    }).populate('category', 'name');

    res.status(200).json({
      success: true,
      count: products.length,
      data: products
    });
  } catch (error) {
    console.error('Erreur recherche produits:', error);
    res.status(500).json({ 
      success: false,
      message: 'Erreur lors de la recherche.',
      error: error.message 
    });
  }
};