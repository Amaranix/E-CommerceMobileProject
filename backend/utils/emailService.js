const nodemailer = require('nodemailer');

// Créer le transporteur d'email
const createTransporter = () => {
  // Si tu veux utiliser Gmail (recommandé pour tester)
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    }
  });
};

// Envoyer un email de vérification
exports.sendVerificationEmail = async (email, username, verificationToken) => {
  try {
    const transporter = createTransporter();
    
    const verificationUrl = `http://localhost:5000/api/auth/verify/${verificationToken}`;
    
    const mailOptions = {
      from: `"E-commerce App" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: 'Vérification de votre compte',
      html: `
        <div style="font-family: Arial, sans-serif; padding: 20px; background-color: #f4f4f4;">
          <div style="max-width: 600px; margin: 0 auto; background-color: white; padding: 30px; border-radius: 10px;">
            <h2 style="color: #333;">Bienvenue ${username} !</h2>
            <p style="color: #666; font-size: 16px;">
              Merci de vous être inscrit. Pour activer votre compte, veuillez cliquer sur le bouton ci-dessous :
            </p>
            <a href="${verificationUrl}" 
               style="display: inline-block; padding: 12px 30px; background-color: #4CAF50; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0;">
              Vérifier mon compte
            </a>
            <p style="color: #999; font-size: 14px; margin-top: 20px;">
              Si le bouton ne fonctionne pas, copiez ce lien dans votre navigateur :<br>
              <span style="color: #4CAF50;">${verificationUrl}</span>
            </p>
            <p style="color: #999; font-size: 12px; margin-top: 30px; border-top: 1px solid #eee; padding-top: 20px;">
              Si vous n'avez pas créé ce compte, ignorez cet email.
            </p>
          </div>
        </div>
      `
    };

    await transporter.sendMail(mailOptions);
    console.log('✅ Email de vérification envoyé à:', email);
  } catch (error) {
    console.error('❌ Erreur envoi email:', error.message);
    throw error;
  }
};

// Envoyer un email de réinitialisation de mot de passe
exports.sendPasswordResetEmail = async (email, username, resetToken) => {
  try {
    const transporter = createTransporter();
    
    const resetUrl = `http://localhost:5000/api/auth/reset-password/${resetToken}`;
    
    const mailOptions = {
      from: `"E-commerce App" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: 'Réinitialisation de votre mot de passe',
      html: `
        <div style="font-family: Arial, sans-serif; padding: 20px; background-color: #f4f4f4;">
          <div style="max-width: 600px; margin: 0 auto; background-color: white; padding: 30px; border-radius: 10px;">
            <h2 style="color: #333;">Bonjour ${username},</h2>
            <p style="color: #666; font-size: 16px;">
              Vous avez demandé la réinitialisation de votre mot de passe. Cliquez sur le bouton ci-dessous pour créer un nouveau mot de passe :
            </p>
            <a href="${resetUrl}" 
               style="display: inline-block; padding: 12px 30px; background-color: #FF5722; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0;">
              Réinitialiser mon mot de passe
            </a>
            <p style="color: #999; font-size: 14px; margin-top: 20px;">
              Ce lien expirera dans 1 heure.<br>
              Si le bouton ne fonctionne pas, copiez ce lien :<br>
              <span style="color: #FF5722;">${resetUrl}</span>
            </p>
            <p style="color: #999; font-size: 12px; margin-top: 30px; border-top: 1px solid #eee; padding-top: 20px;">
              Si vous n'avez pas demandé cette réinitialisation, ignorez cet email.
            </p>
          </div>
        </div>
      `
    };

    await transporter.sendMail(mailOptions);
    console.log('✅ Email de réinitialisation envoyé à:', email);
  } catch (error) {
    console.error('❌ Erreur envoi email:', error.message);
    throw error;
  }
};