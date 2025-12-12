const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Middleware pour protéger les routes (utilisateur connecté)
exports.protect = async (req, res, next) => {
  try {
    let token;
    
    // Vérifier si le token existe dans le header Authorization
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      // Extraire le token : "Bearer TOKEN" -> "TOKEN"
      token = req.headers.authorization.split(' ')[1];
    }

    // Si pas de token, refuser l'accès
    if (!token) {
      return res.status(401).json({ 
        success: false,
        message: 'Non autorisé. Veuillez vous connecter.' 
      });
    }

    // Vérifier et décoder le token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Récupérer l'utilisateur depuis la base de données
    req.user = await User.findById(decoded.id).select('-password');
    
    // Si l'utilisateur n'existe plus
    if (!req.user) {
      return res.status(401).json({ 
        success: false,
        message: 'Utilisateur non trouvé.' 
      });
    }

    // Passer au middleware/controller suivant
    next();
  } catch (error) {
    console.error('Erreur d\'authentification:', error.message);
    return res.status(401).json({ 
      success: false,
      message: 'Token invalide ou expiré.' 
    });
  }
};