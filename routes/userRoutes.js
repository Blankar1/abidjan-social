const express = require('express');
const userController = require('../controllers/userController');
const authController = require('../controllers/authController');

const router = express.Router();

// Routes publiques
router.post('/signup', authController.signup);
router.post('/login', authController.login);
router.get('/logout', authController.logout);
router.post('/forgotPassword', authController.forgotPassword);
router.patch('/resetPassword/:token', authController.resetPassword);

// Vérification d'email
router.get('/verify-email/:token', authController.verifyEmail);
router.post('/resend-verification-email', authController.resendVerificationEmail);

// Toutes les routes suivantes nécessitent une authentification
router.use(authController.protect);

// Gestion du profil utilisateur connecté
router.get('/me', userController.getMe, userController.getUser);
router.patch('/updateMe', userController.updateMe);
router.delete('/deleteMe', userController.deleteMe);

// Mise à jour du mot de passe pour l'utilisateur connecté
router.patch('/updateMyPassword', authController.updatePassword);

// Routes protégées et restreintes aux administrateurs
router.use(authController.restrictTo('admin'));

// Gestion des utilisateurs (admin uniquement)
router
  .route('/')
  .get(userController.getAllUsers);

router
  .route('/:id')
  .get(userController.getUser)
  .patch(userController.updateUser)
  .delete(userController.deleteUser);

module.exports = router;
