const User = require('../models/User');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { sendVerificationEmail, sendPasswordResetEmail } = require('../utils/emailService');

// Fonction pour générer un token JWT
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: '30d' // Le token expire dans 30 jours
  });
};

// @desc    Inscription d'un nouvel utilisateur
// @route   POST /api/auth/register
// @access  Public
exports.register = async (req, res) => {
  try {
    const { username, email, password } = req.body;

    // Vérifier si l'utilisateur existe déjà
    const userExists = await User.findOne({ 
      $or: [{ email }, { username }] 
    });

    if (userExists) {
      return res.status(400).json({ 
        success: false,
        message: 'Cet email ou nom d\'utilisateur existe déjà.' 
      });
    }

    // Générer un token de vérification
    const verificationToken = crypto.randomBytes(32).toString('hex');

    // Créer l'utilisateur
    const user = await User.create({
      username,
      email,
      password, // Le mot de passe sera hashé automatiquement (voir modèle User)
      verificationToken
    });

    // Envoyer l'email de vérification
    try {
      await sendVerificationEmail(user.email, user.username, verificationToken);
    } catch (emailError) {
      console.error('Erreur envoi email:', emailError);
      // On continue même si l'email échoue
    }
    
    // Générer le token JWT
    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      message: 'Inscription réussie ! Veuillez vérifier votre email.',
      data: {
        token,
        user: {
          id: user._id,
          username: user.username,
          email: user.email,
          role: user.role,
          profilePhoto: user.profilePhoto,
          isVerified: user.isVerified
        }
      }
    });
  } catch (error) {
    console.error('Erreur inscription:', error);
    res.status(500).json({ 
      success: false,
      message: 'Erreur lors de l\'inscription.',
      error: error.message 
    });
  }
};

// @desc    Connexion d'un utilisateur
// @route   POST /api/auth/login
// @access  Public
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Vérifier que l'email et le mot de passe sont fournis
    if (!email || !password) {
      return res.status(400).json({ 
        success: false,
        message: 'Veuillez fournir un email et un mot de passe.' 
      });
    }

    // Trouver l'utilisateur avec le mot de passe
    const user = await User.findOne({ email }).select('+password');

    if (!user) {
      return res.status(401).json({ 
        success: false,
        message: 'Email ou mot de passe incorrect.' 
      });
    }

    // Vérifier le mot de passe
    const isPasswordCorrect = await user.comparePassword(password);

    if (!isPasswordCorrect) {
      return res.status(401).json({ 
        success: false,
        message: 'Email ou mot de passe incorrect.' 
      });
    }

    // Générer le token JWT
    const token = generateToken(user._id);

    res.status(200).json({
      success: true,
      message: 'Connexion réussie !',
      data: {
        token,
        user: {
          id: user._id,
          username: user.username,
          email: user.email,
          role: user.role,
          profilePhoto: user.profilePhoto,
          isVerified: user.isVerified
        }
      }
    });
  } catch (error) {
    console.error('Erreur connexion:', error);
    res.status(500).json({ 
      success: false,
      message: 'Erreur lors de la connexion.',
      error: error.message 
    });
  }
};

// @desc    Vérification de l'email
// @route   GET /api/auth/verify/:token
// @access  Public
exports.verifyEmail = async (req, res) => {
  try {
    const { token } = req.params;

    // Trouver l'utilisateur avec ce token
    const user = await User.findOne({ verificationToken: token });

    if (!user) {
      return res.status(400).json({ 
        success: false,
        message: 'Token de vérification invalide.' 
      });
    }

    // Marquer l'utilisateur comme vérifié
    user.isVerified = true;
    user.verificationToken = undefined;
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Email vérifié avec succès !'
    });
  } catch (error) {
    console.error('Erreur vérification email:', error);
    res.status(500).json({ 
      success: false,
      message: 'Erreur lors de la vérification.',
      error: error.message 
    });
  }
};

// @desc    Demande de réinitialisation du mot de passe
// @route   POST /api/auth/forgot-password
// @access  Public
exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({ 
        success: false,
        message: 'Aucun utilisateur avec cet email.' 
      });
    }

    // Générer un token de réinitialisation
    const resetToken = crypto.randomBytes(32).toString('hex');
    user.resetPasswordToken = resetToken;
    user.resetPasswordExpires = Date.now() + 3600000; // 1 heure
    await user.save();

    // Envoyer l'email de réinitialisation
    try {
      await sendPasswordResetEmail(user.email, user.username, resetToken);
    } catch (emailError) {
      console.error('Erreur envoi email:', emailError);
      return res.status(500).json({ 
        success: false,
        message: 'Erreur lors de l\'envoi de l\'email.' 
      });
    }

    res.status(200).json({
      success: true,
      message: 'Un email de réinitialisation a été envoyé.'
    });
  } catch (error) {
    console.error('Erreur mot de passe oublié:', error);
    res.status(500).json({ 
      success: false,
      message: 'Erreur lors de la demande.',
      error: error.message 
    });
  }
};

// @desc    Réinitialisation du mot de passe
// @route   POST /api/auth/reset-password/:token
// @access  Public
exports.resetPassword = async (req, res) => {
  try {
    const { token } = req.params;
    const { password } = req.body;

    // Trouver l'utilisateur avec ce token et vérifier qu'il n'a pas expiré
    const user = await User.findOne({
      resetPasswordToken: token,
      resetPasswordExpires: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({ 
        success: false,
        message: 'Token invalide ou expiré.' 
      });
    }

    // Mettre à jour le mot de passe
    user.password = password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Mot de passe réinitialisé avec succès !'
    });
  } catch (error) {
    console.error('Erreur réinitialisation:', error);
    res.status(500).json({ 
      success: false,
      message: 'Erreur lors de la réinitialisation.',
      error: error.message 
    });
  }
};

// @desc    Obtenir l'utilisateur connecté
// @route   GET /api/auth/me
// @access  Private
exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    
    res.status(200).json({
      success: true,
      data: user
    });
  } catch (error) {
    console.error('Erreur get me:', error);
    res.status(500).json({ 
      success: false,
      message: 'Erreur lors de la récupération du profil.',
      error: error.message 
    });
  }
};