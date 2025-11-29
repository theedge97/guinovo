const { body, param, validationResult } = require('express-validator');
const bcrypt = require('bcryptjs');
const { isEmpty } = require('lodash');

const MessageContact = require('../models/MessageContact.js');
const DemandeDevis = require('../models/DemandeDevis.js');
const DemandePartenariat = require('../models/DemandePartenariat.js');
const Actualite = require('../models/Actualite.js');
const Projet = require('../models/Projet.js');

const Solution = require('../models/Solution');
const sql = require('../config/database.js');
  
exports.Acceuil = async (req, res) => {
  console.log('Accessing TableauDeBord, checking cookies...');
 
    try {
      // Récupérer les actualités récentes pour l'accueil
      const actualites = await Actualite.find().sort({date: -1}).limit(3);
      // Récupérer les projets mis en avant
      const projetsEnVedette = await Projet.find({enVedette: true}).limit(4);
    
      res.render('index', { actualites, projetsEnVedette });
    } catch (e) {
      console.error('TableauDeBord error:', e.message);
      res.status(500).render('index', { moncompte: null, usernom: null, error: 'Erreur lors du chargement du tableau de bord: ' + e.message });
    }
};

//Page Actualite
// Dans PublicController.js, fonction Actualite
//Page Actualite
exports.Actualite = async (req, res) => {
  console.log('Accessing Actualite...');
 
  try {
    // Récupérer toutes les actualités publiées, triées par date
    const actualites = await Actualite.toutesLesActualites();
    
    // Enrichissement des données pour l'affichage
    const actualitesEnrichies = actualites.map(act => {
      // Traitement des informations d'auteur
      if (act.admin_nom && act.admin_prenom) {
        act.auteur = `${act.admin_prenom} ${act.admin_nom}`;
      }
      
      // Calcul du temps de lecture approximatif
      if (act.contenu) {
        const wordCount = act.contenu.split(/\s+/).length;
        act.tempsDeLecture = Math.max(1, Math.ceil(wordCount / 200));
      }
      
      return act;
    });
    
    res.render('actualite', { 
      actualites: actualitesEnrichies,
      totalActualites: actualitesEnrichies.length
    });
  } catch (e) {
    console.error('Actualite error:', e.message);
    res.status(500).render('actualite', { 
      error: 'Erreur lors du chargement des actualités: ' + e.message,
      actualites: []
    });
  }
};

//Page A propos
exports.Apropos = async (req, res) => {
  console.log('Accessing Apropos, checking cookies...');
 
    try {
      // Récupérer les témoignages pour la page à propos
      const temoignages = await Temoignage.find({actif: true}).limit(5);
    
      res.render('apropos', { temoignages });
    } catch (e) {
      console.error('Apropos error:', e.message);
      res.status(500).render('apropos', { moncompte: null, usernom: null, error: 'Erreur lors du chargement de la page à propos: ' + e.message });
    }
};

//Page Contact
exports.Contact = async (req, res) => {
  console.log('Accessing Contact, checking cookies...');
 
    try {
      res.render('contact', {  });
    } catch (e) {
      console.error('Contact error:', e.message);
      res.status(500).render('contact', { moncompte: null, usernom: null, error: 'Erreur lors du chargement de Contact: ' + e.message });
    }
};

//Page Projet 
exports.Projet = async (req, res) => {
  console.log('Accessing Projet, checking cookies...');
 
    try {
      // Récupérer tous les projets, triés par date
      const projets = await Projet.tousLesProjets();
    
      res.render('projets', { projets });
    } catch (e) {
      console.error('Projet error:', e.message);
      res.status(500).render('projets', { moncompte: null, usernom: null, error: 'Erreur lors du chargement des projets: ' + e.message });
    }
};

//Page solutions
exports.Solution = async (req, res) => {
  console.log('Accessing Solution, checking cookies...');
 
    try {
      // Récupérer les services pour la page solutions
     const solutions = await Solution.solutionsPubliques();
    
      res.render('solution', { solutions });
    } catch (e) {
      console.error('Solution error:', e.message);
      res.status(500).render('solution', { moncompte: null, usernom: null, error: 'Erreur lors du chargement des solutions: ' + e.message });
    }
};

// controllers/PublicController.js (extrait)
exports.CreerDemandeDevis = async (req, res) => {
  console.log('POST /api/demande-devis → req.body :', req.body);

  try {
    const {
      nom_complet, email, telephone, entreprise, poste,
      type_solution, description_projet, budget_range,
      delai_souhaite, localisation
    } = req.body;

    if (!nom_complet || !email || !type_solution || !description_projet) {
      return res.status(400).json({
        success: false,
        message: 'Champs obligatoires manquants.'
      });
    }

    const newDemande = {
      nom_complet, email, telephone, entreprise, poste,
      type_solution, description_projet, budget_range,
      delai_souhaite, localisation,
      ip_address: req.ip,
      user_agent: req.get('User-Agent') || 'unknown',
      source: 'site_web'
    };

    const { id, reference } = await DemandeDevis.creerDemande(newDemande);

    res.status(201).json({
      success: true,
      message: `Demande enregistrée – Référence : ${reference}`
    });

  } catch (e) {
    console.error('CreerDemandeDevis error:', e);
    res.status(500).json({ success: false, message: e.message });
  }
};


exports.CreerDemandePartenariat = async (req, res) => {
  console.log('POST /api/demande-partenariat → req.body :', req.body);

  try {
    const {
      nom_contact,
      poste,
      email,
      telephone,
      nom_entreprise,
      domaine_activite,
      type_partenariat,
      description_proposition
    } = req.body;

    if (!nom_contact || !poste || !email || !telephone || !nom_entreprise || !domaine_activite || !type_partenariat || !description_proposition) {
      return res.status(400).json({
        success: false,
        message: 'Tous les champs marqués * sont obligatoires.'
      });
    }

    const nouvelleDemande = {
      nom_contact,
     
      email,
      telephone,
      nom_entreprise,
      domaine_activite,
      type_partenariat,
      description_proposition,
      ip_address: req.ip
    };

    const { id, reference } = await DemandePartenariat.creerDemande(nouvelleDemande);

    console.log(`Partenariat créé → ID:${id}  Réf:${reference}`);

    res.status(201).json({
      success: true,
      message: `Proposition reçue – Référence : ${reference}`
    });

  } catch (e) {
    console.error('CreerDemandePartenariat error:', e);
    res.status(500).json({ success: false, message: e.message });
  }
};

// controllers/PublicController.js
exports.CreerMessageContact = async (req, res) => {
  console.log('POST /api/message-contact → req.body :', req.body);

  try {
    const { nom, email, telephone, sujet, message } = req.body;

    if (!nom || !email || !sujet || !message) {
      return res.status(400).json({
        success: false,
        message: 'Nom, email, sujet et message sont obligatoires.'
      });
    }

    const nouveauMessage = {
      nom,
      email,
      telephone: telephone || null,
      sujet,
      message,
      ip_address: req.ip,
      user_agent: req.get('User-Agent') || 'unknown'
    };

    const { id } = await MessageContact.creerMessage(nouveauMessage);

    console.log(`Message contact créé → ID:${id}`);

    res.status(201).json({
      success: true,
      message: 'Votre message a été envoyé avec succès. Nous vous répondrons sous 48h.'
    });

  } catch (e) {
    console.error('CreerMessageContact error:', e);
    res.status(500).json({ success: false, message: e.message });
  }
};

exports.DetailActualite = async (req, res) => {
  console.log('Accessing DetailActualite, checking cookies...');
  
  try {
    const id = req.params.id;
    
    if (!id) {
      return res.status(404).render('actualite', { error: 'Actualité non trouvée' });
    }
    
    // Récupérer l'actualité par son ID
    const actualite = await Actualite.findById(id);
    
    if (!actualite) {
      return res.status(404).render('actualite', { error: 'Actualité non trouvée' });
    }
    
    // Récupérer d'autres actualités similaires
    const actualitesSimilaires = await Actualite.find({ 
      _id: { $ne: id },
      categorie: actualite.categorie
    }).limit(3);
    
    res.render('detail_actualite', { actualite, actualitesSimilaires });
  } catch (e) {
    console.error('DetailActualite error:', e.message);
    res.status(500).render('actualite', { moncompte: null, usernom: null, error: 'Erreur lors du chargement de l\'actualité: ' + e.message });
  }
};

//Détail d'un projet
exports.DetailProjet = async (req, res) => {
  console.log('Accessing DetailProjet, checking cookies...');
  
  try {
    const id = req.params.id;
    
    if (!id) {
      return res.status(404).render('projets', { error: 'Projet non trouvé' });
    }
    
    // Récupérer le projet par son ID
    const projet = await Projet.findById(id);
    
    if (!projet) {
      return res.status(404).render('projets', { error: 'Projet non trouvé' });
    }
    
    // Récupérer les images de la galerie du projet
    const galerieProjet = await GalerieProjet.find({ projetId: id });
    
    // Récupérer d'autres projets similaires
    const projetsSimilaires = await Projet.find({ 
      _id: { $ne: id },
      categorie: projet.categorie
    }).limit(3);
    
    res.render('detail_projet', { projet, galerieProjet, projetsSimilaires });
  } catch (e) {
    console.error('DetailProjet error:', e.message);
    res.status(500).render('projets', { moncompte: null, usernom: null, error: 'Erreur lors du chargement du projet: ' + e.message });
  }
};

//Recherche sur le site
exports.Recherche = async (req, res) => {
  console.log('Accessing Recherche, processing search query...');
  
  try {
    const { q } = req.query;
    
    if (!q || q.trim() === '') {
      return res.render('recherche', { resultats: [], terme: '' });
    }
    
    const terme = q.trim();
    
    // Rechercher dans les actualités
    const actualites = await Actualite.find({
      $or: [
        { titre: { $regex: terme, $options: 'i' } },
        { contenu: { $regex: terme, $options: 'i' } },
        { description: { $regex: terme, $options: 'i' } }
      ]
    }).limit(5);
    
    // Rechercher dans les projets
    const projets = await Projet.find({
      $or: [
        { titre: { $regex: terme, $options: 'i' } },
        { description: { $regex: terme, $options: 'i' } },
        { contenu: { $regex: terme, $options: 'i' } }
      ]
    }).limit(5);
    
    // Rechercher dans les services
    const services = await Service.find({
      $or: [
        { nom: { $regex: terme, $options: 'i' } },
        { description: { $regex: terme, $options: 'i' } }
      ]
    }).limit(3);
    
    const resultats = {
      actualites,
      projets,
      services,
      total: actualites.length + projets.length + services.length
    };
    
    res.render('recherche', { resultats, terme });
  } catch (e) {
    console.error('Recherche error:', e.message);
    res.status(500).render('recherche', { moncompte: null, usernom: null, error: 'Erreur lors de la recherche: ' + e.message, resultats: [], terme: req.query.q || '' });
  }
};

//Page FAQ
exports.FAQ = async (req, res) => {
  console.log('Accessing FAQ, checking cookies...');
 
  try {
    // Récupérer toutes les questions/réponses de la FAQ
    const faqItems = await FAQ.find({ actif: true }).sort({ ordre: 1 });
    
    res.render('faq', { faqItems });
  } catch (e) {
    console.error('FAQ error:', e.message);
    res.status(500).render('faq', { moncompte: null, usernom: null, error: 'Erreur lors du chargement de la FAQ: ' + e.message });
  }
};

//Page Newsletter inscription
exports.NewsletterInscription = async (req, res) => {
  console.log('Processing newsletter subscription...');
  
  const { email } = req.body;
  
  try {
    // Valider l'email
    if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
      return res.status(400).json({ success: false, message: 'Veuillez fournir une adresse email valide' });
    }
    
    // Vérifier si l'email est déjà inscrit
    const abonneExistant = await Newsletter.findOne({ email });
    
    if (abonneExistant) {
      return res.status(400).json({ success: false, message: 'Cette adresse email est déjà inscrite à notre newsletter' });
    }
    
    // Créer et sauvegarder le nouvel abonné
    const nouvelAbonne = new Newsletter({
      email,
      dateInscription: new Date(),
      actif: true
    });
    
    await nouvelAbonne.save();
    
    res.status(200).json({ success: true, message: 'Vous êtes maintenant inscrit à notre newsletter' });
  } catch (e) {
    console.error('NewsletterInscription error:', e.message);
    res.status(500).json({ success: false, message: 'Erreur lors de l\'inscription à la newsletter: ' + e.message });
  }
};

//Page Newsletter désinscription
exports.NewsletterDesinscription = async (req, res) => {
  console.log('Processing newsletter unsubscription...');
  
  const { email, token } = req.query;
  
  try {
    if (!email || !token) {
      return res.render('newsletter_desinscription', { success: false, message: 'Lien de désinscription invalide' });
    }
    
    // Vérifier si l'email existe et si le token est valide
    const abonne = await Newsletter.findOne({ email });
    
    if (!abonne) {
      return res.render('newsletter_desinscription', { success: false, message: 'Adresse email non trouvée dans notre base de données' });
    }
    
    // Désactiver l'abonnement
    abonne.actif = false;
    abonne.dateDesinscription = new Date();
    await abonne.save();
    
    res.render('newsletter_desinscription', { success: true, message: 'Vous avez été désinscrit de notre newsletter avec succès' });
  } catch (e) {
    console.error('NewsletterDesinscription error:', e.message);
    res.status(500).render('newsletter_desinscription', { success: false, message: 'Erreur lors de la désinscription à la newsletter: ' + e.message });
  }
};