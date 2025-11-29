// routes/AuthRoutes.js
const express = require('express');
const router = express.Router();
const authController = require('../controllers/AuthController');

// Inscription
router.get('/register', authController.afficherInscription);
router.post('/register', authController.inscrire);

// Connexion
router.get('/login', authController.afficherConnexion);
router.post('/login', authController.connecter);

// Déconnexion
router.get('/logout', authController.deconnecter);

module.exports = router;