const Review = require('../models/Review');
const Product = require('../models/Product');

// Fonction pour recalculer la note moyenne d'un produit
const updateProductRating = async (productId) => {
  const reviews = await Review.find({ product: productId });
  
  if (reviews.length > 0) {
    const totalRating = reviews.reduce((sum, review) => sum + review.rating, 0);
    const averageRating = totalRating / reviews.length;
    
    await Product.findByIdAndUpdate(productId, {
      averageRating: averageRating,
      reviewCount: reviews.length
    });
  } else {
    await Product.findByIdAndUpdate(productId, {
      averageRating: 0,
      reviewCount: 0
    });
  }
};

// @desc    Ajouter un avis
// @route   POST /api/reviews
// @access  Private
exports.addReview = async (req, res) => {
  try {
    const { product, rating, comment } = req.body;

    // Vérifier si le produit existe
    const productExists = await Product.findById(product);
    if (!productExists) {
      return res.status(404).json({ 
        success: false,
        message: 'Produit non trouvé.' 
      });
    }

    // Vérifier si l'utilisateur a déjà laissé un avis
    const existingReview = await Review.findOne({ 
      user: req.user.id, 
      product 
    });

    if (existingReview) {
      return res.status(400).json({ 
        success: false,
        message: 'Vous avez déjà laissé un avis pour ce produit.' 
      });
    }

    // Créer l'avis
    const review = await Review.create({
      user: req.user.id,
      product,
      rating,
      comment
    });

    // Mettre à jour la note du produit
    await updateProductRating(product);

    // Populer les données de l'utilisateur
    await review.populate('user', 'username profilePhoto');

    res.status(201).json({
      success: true,
      message: 'Avis ajouté avec succès.',
      data: review
    });
  } catch (error) {
    console.error('Erreur ajout avis:', error);
    res.status(500).json({ 
      success: false,
      message: 'Erreur lors de l\'ajout.',
      error: error.message 
    });
  }
};

// @desc    Obtenir tous les avis d'un produit
// @route   GET /api/reviews/product/:productId
// @access  Public
exports.getProductReviews = async (req, res) => {
  try {
    const reviews = await Review.find({ product: req.params.productId })
      .populate('user', 'username profilePhoto')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: reviews.length,
      data: reviews
    });
  } catch (error) {
    console.error('Erreur récupération avis:', error);
    res.status(500).json({ 
      success: false,
      message: 'Erreur lors de la récupération.',
      error: error.message 
    });
  }
};

// @desc    Modifier son avis
// @route   PUT /api/reviews/:id
// @access  Private
exports.updateReview = async (req, res) => {
  try {
    const review = await Review.findById(req.params.id);

    if (!review) {
      return res.status(404).json({ 
        success: false,
        message: 'Avis non trouvé.' 
      });
    }

    // Vérifier que c'est bien l'utilisateur qui a créé l'avis
    if (review.user.toString() !== req.user.id) {
      return res.status(403).json({ 
        success: false,
        message: 'Non autorisé à modifier cet avis.' 
      });
    }

    const { rating, comment } = req.body;
    if (rating) review.rating = rating;
    if (comment) review.comment = comment;

    await review.save();

    // Mettre à jour la note du produit
    await updateProductRating(review.product);

    res.status(200).json({
      success: true,
      message: 'Avis modifié avec succès.',
      data: review
    });
  } catch (error) {
    console.error('Erreur modification avis:', error);
    res.status(500).json({ 
      success: false,
      message: 'Erreur lors de la modification.',
      error: error.message 
    });
  }
};

// @desc    Supprimer son avis
// @route   DELETE /api/reviews/:id
// @access  Private
exports.deleteReview = async (req, res) => {
  try {
    const review = await Review.findById(req.params.id);

    if (!review) {
      return res.status(404).json({ 
        success: false,
        message: 'Avis non trouvé.' 
      });
    }

    // Vérifier que c'est bien l'utilisateur qui a créé l'avis OU un admin
    if (review.user.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ 
        success: false,
        message: 'Non autorisé à supprimer cet avis.' 
      });
    }

    const productId = review.product;

    await Review.findByIdAndDelete(req.params.id);

    // Mettre à jour la note du produit
    await updateProductRating(productId);

    res.status(200).json({
      success: true,
      message: 'Avis supprimé avec succès.'
    });
  } catch (error) {
    console.error('Erreur suppression avis:', error);
    res.status(500).json({ 
      success: false,
      message: 'Erreur lors de la suppression.',
      error: error.message 
    });
  }
};