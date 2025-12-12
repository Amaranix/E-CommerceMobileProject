// Middleware pour vérifier que l'utilisateur est un admin
exports.adminOnly = (req, res, next) => {
  // req.user est défini par le middleware "protect"
  if (req.user && req.user.role === 'admin') {
    next(); // L'utilisateur est admin, on continue
  } else {
    return res.status(403).json({ 
      success: false,
      message: 'Accès refusé. Réservé aux administrateurs.' 
    });
  }
};