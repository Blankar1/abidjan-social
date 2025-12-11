const express = require('express');
const authController = require('../controllers/authController');

const router = express.Router();

// Routes d'authentification
router.post('/signup', authController.signup);
router.post('/login', authController.login);
router.get('/logout', authController.logout);

// Mot de passe oublié et réinitialisation
router.post('/forgotPassword', authController.forgotPassword);
router.patch('/resetPassword/:token', authController.resetPassword);

// Protection des routes suivantes
router.use(authController.protect);

// Mise à jour du mot de passe pour l'utilisateur connecté
router.patch('/updateMyPassword', authController.updatePassword);

// Vérification de l'email
router.get('/verify-email/:token', authController.verifyEmail);
router.post('/resend-verification-email', authController.resendVerificationEmail);

module.exports = router;
