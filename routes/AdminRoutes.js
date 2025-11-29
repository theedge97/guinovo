// routes/AuthRoutes.js
const express = require('express');
const router = express.Router();
const adminControlleur = require('../controllers/AdminControlleur');

// Dashboard principal
router.get('/dashboard', adminControlleur.afficherDashboard);
// Articles
router.get('/actualites', adminControlleur.liste);
router.get('/actualites/nouveau', adminControlleur.nouveau);
router.post('/actualites/nouveau', adminControlleur.creer);
router.get('/actualites/:id/modifier', adminControlleur.modifier);
router.post('/actualites/:id/modifier', adminControlleur.mettreAJour);
router.post('/actualites/:id/supprimer', adminControlleur.supprimer);

// Ajoute à AdminRoutes.js
router.get('/projets', adminControlleur.projetliste);
router.post('/projets/nouveau', adminControlleur.projetcreer);
router.put('/projets/:id/modifier', adminControlleur.projetmettreAJour);
router.delete('/projets/:id/supprimer', adminControlleur.projetsupprimer);


router.get('/solutions', adminControlleur.solutionliste);
router.post('/solutions/nouveau', adminControlleur.solutioncreer);
router.post('/solutions/:id/modifier', adminControlleur.solutionmettreAJour);
router.post('/solutions/:id/supprimer', adminControlleur.solutionsupprimer);
router.get('/demandes/devis', adminControlleur.devis);
router.get('/demandes/partenariat', adminControlleur.partenariat);
router.get('/demandes/message', adminControlleur.Message);

router.get('/parametres',  adminControlleur.afficherParametres);

// Mettre à jour profil
router.post('/parametres/profil',   adminControlleur.mettreAJourProfil);

// Changer mot de passe
router.post('/parametres/mot-de-passe',  adminControlleur.changerMotDePasse);

module.exports = router;  