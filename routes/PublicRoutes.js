const express = require('express');
const router = express.Router();
const publicController = require('../controllers/PublicController.js');

// Page routes
router.get('/', publicController.Acceuil);
router.get('/actualite', publicController.Actualite);
router.get('/solution', publicController.Solution);
router.get('/projet', publicController.Projet);
router.get('/apropos', publicController.Apropos);
router.get('/projet', publicController.Projet);
router.get('/contact', publicController.Contact);

// Nouvelles routes API pour les formulaires
router.post('/api/demande-devis', publicController.CreerDemandeDevis);
router.post('/api/demande-partenariat', publicController.CreerDemandePartenariat);
router.post('/api/message-contact', publicController.CreerMessageContact);
module.exports = router; 