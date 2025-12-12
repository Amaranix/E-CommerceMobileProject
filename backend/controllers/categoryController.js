const Category = require('../models/Category');
const Product = require('../models/Product');

// @desc    Créer une catégorie (Admin)
// @route   POST /api/categories
// @access  Private/Admin
exports.createCategory = async (req, res) => {
  try {
    const { name } = req.body;

    // Vérifier si la catégorie existe déjà
    const categoryExists = await Category.findOne({ name });

    if (categoryExists) {
      return res.status(400).json({ 
        success: false,
        message: 'Cette catégorie existe déjà.' 
      });
    }

    const category = await Category.create({ name, subcategories: [] });

    res.status(201).json({
      success: true,
      message: 'Catégorie créée avec succès.',
      data: category
    });
  } catch (error) {
    console.error('Erreur création catégorie:', error);
    res.status(500).json({ 
      success: false,
      message: 'Erreur lors de la création.',
      error: error.message 
    });
  }
};

// @desc    Obtenir toutes les catégories
// @route   GET /api/categories
// @access  Public
exports.getAllCategories = async (req, res) => {
  try {
    const categories = await Category.find();

    res.status(200).json({
      success: true,
      count: categories.length,
      data: categories
    });
  } catch (error) {
    console.error('Erreur récupération catégories:', error);
    res.status(500).json({ 
      success: false,
      message: 'Erreur lors de la récupération.',
      error: error.message 
    });
  }
};

// @desc    Supprimer une catégorie (Admin)
// @route   DELETE /api/categories/:id
// @access  Private/Admin
exports.deleteCategory = async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);

    if (!category) {
      return res.status(404).json({ 
        success: false,
        message: 'Catégorie non trouvée.' 
      });
    }

    // Supprimer tous les produits de cette catégorie
    await Product.deleteMany({ category: category._id });

    // Supprimer la catégorie
    await Category.findByIdAndDelete(category._id);

    res.status(200).json({
      success: true,
      message: 'Catégorie et produits associés supprimés avec succès.'
    });
  } catch (error) {
    console.error('Erreur suppression catégorie:', error);
    res.status(500).json({ 
      success: false,
      message: 'Erreur lors de la suppression.',
      error: error.message 
    });
  }
};

// @desc    Ajouter une sous-catégorie (Admin)
// @route   POST /api/categories/:id/subcategories
// @access  Private/Admin
exports.addSubcategory = async (req, res) => {
  try {
    const { name } = req.body;
    const category = await Category.findById(req.params.id);

    if (!category) {
      return res.status(404).json({ 
        success: false,
        message: 'Catégorie non trouvée.' 
      });
    }

    // Vérifier si la sous-catégorie existe déjà
    const subcategoryExists = category.subcategories.some(
      sub => sub.name.toLowerCase() === name.toLowerCase()
    );

    if (subcategoryExists) {
      return res.status(400).json({ 
        success: false,
        message: 'Cette sous-catégorie existe déjà.' 
      });
    }

    category.subcategories.push({ name });
    await category.save();

    res.status(201).json({
      success: true,
      message: 'Sous-catégorie ajoutée avec succès.',
      data: category
    });
  } catch (error) {
    console.error('Erreur ajout sous-catégorie:', error);
    res.status(500).json({ 
      success: false,
      message: 'Erreur lors de l\'ajout.',
      error: error.message 
    });
  }
};

// @desc    Supprimer une sous-catégorie (Admin)
// @route   DELETE /api/categories/:id/subcategories/:subId
// @access  Private/Admin
exports.deleteSubcategory = async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);

    if (!category) {
      return res.status(404).json({ 
        success: false,
        message: 'Catégorie non trouvée.' 
      });
    }

    // Trouver la sous-catégorie
    const subcategory = category.subcategories.id(req.params.subId);

    if (!subcategory) {
      return res.status(404).json({ 
        success: false,
        message: 'Sous-catégorie non trouvée.' 
      });
    }

    // Supprimer tous les produits de cette sous-catégorie
    await Product.deleteMany({ 
      category: category._id,
      subcategory: subcategory.name 
    });

    // Supprimer la sous-catégorie
    subcategory.deleteOne();
    await category.save();

    res.status(200).json({
      success: true,
      message: 'Sous-catégorie et produits associés supprimés avec succès.'
    });
  } catch (error) {
    console.error('Erreur suppression sous-catégorie:', error);
    res.status(500).json({ 
      success: false,
      message: 'Erreur lors de la suppression.',
      error: error.message 
    });
  }
};