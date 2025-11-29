const express = require('express');
const bodyParser = require('body-parser');
const session = require('express-session');
const cookieParser = require('cookie-parser');
const compression = require('compression');
const app = express();
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;

const Actualite = require('../models/Actualite');
const Administrateur = require('../models/Administrateur');
const DemandeDevis = require('../models/DemandeDevis'); 
const DemandePartenariat = require('../models/DemandePartenariat');
const MessageContact = require('../models/MessageContact');
const Solution = require('../models/Solution');
const Projet = require('../models/Projet');
const moment = require('moment');



exports.afficherDashboard = async (req, res) => {
    console.log('Affichage dashboard started');
    
    try {
        const articlesPublies = await Actualite.count({ statut: 'publie' });
        const vuesTotales = await Actualite.sum('nb_vues');
        const demandesPendantes = await DemandeDevis.count({ statut: 'nouveau' });
        const utilisateursActifs = await Administrateur.count({ actif: 1 }); // À implémenter

        const activitesRecentes = await Actualite.actualitesRecentes(5); // À implémenter dans Actualite.js

        const stats = {
            articlesPublies,
            vuesTotales,
            demandesPendantes,
            utilisateursActifs
        };


        res.render('admin/dashbord', {
            usernom: req.cookies.usernom || 'Admin',
            stats,
            activitesRecentes
        });
    } catch (e) {
        console.error('Erreur dashboard:', e.message);
        res.status(500).render('admin/dashbord', { error: 'Erreur lors du chargement' });
    }
};

// === CONFIG MULTER ===
const storage = multer.diskStorage({
    destination: async (req, file, cb) => {
        const uploadDir = 'public/image/articles';
        try {
            await fs.mkdir(uploadDir, { recursive: true });
            cb(null, uploadDir);
        } catch (err) {
            cb(err);
        }
    },
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname);
        const filename = `article-${Date.now()}${ext}`;
        cb(null, filename);
    }
});

const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5 Mo
    fileFilter: (req, file, cb) => {
        const allowed = /jpeg|jpg|png|webp/;
        const extOk = allowed.test(path.extname(file.originalname).toLowerCase());
        const mimeOk = allowed.test(file.mimetype);
        if (extOk && mimeOk) {
            cb(null, true);
        } else {
            cb(new Error('Format d\'image invalide (JPG, PNG, WebP uniquement)'));
        }
    }
}).single('image');
// Liste
exports.liste = async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const recherche = req.query.recherche || '';
    const statut = req.query.statut || '';

    const articles = await Actualite.liste({ page, recherche, statut });
    const total = await Actualite.total({ recherche, statut });
    const pages = Math.ceil(total / 10);

    res.render('admin/actualites', {
        user: req.session.user,
        articles,
        pagination: { page, pages, total },
        filtres: { recherche, statut }
    });
};

// Nouveau
exports.nouveau = (req, res) => {
    res.render('admin/articles/nouveau', { user: req.session.user, error: null });
};

// === CRÉER ===
exports.creer = (req, res) => {
    upload(req, res, async (err) => {
        if (err) {
            return res.status(400).json({ error: err.message });
        }

        const { titre, contenu, statut } = req.body;
        const image = req.file ? req.file.filename : null;

        // Validation
        if (!titre || titre.trim().length < 3) {
            return res.status(400).json({ error: 'Le titre doit contenir au moins 3 caractères' });
        }
        if (!contenu || contenu.trim().length < 10) {
            return res.status(400).json({ error: 'Le contenu doit contenir au moins 10 caractères' });
        }
        if (!['publie', 'brouillon'].includes(statut)) {
            return res.status(400).json({ error: 'Statut invalide' });
        }

        try {
            await Actualite.creerActualite({ titre: titre.trim(), contenu: contenu.trim(), statut,  image_principale : image });
            res.json({ success: true, message: 'Article créé avec succès' });
        } catch (err) {
            console.error('Erreur création article:', err);
            res.status(500).json({ error: 'Erreur lors de la création' });
        }
    });
};

// === MODIFIER ===

// Modifier
exports.modifier = async (req, res) => {
    const article = await Actualite.parId(req.params.id);
    if (!article) return res.redirect('/admin/actualites');

    res.render('admin/articles/modifier', { user: req.session.user, article, error: null });
};

// ======
exports.mettreAJour = (req, res) => {
    upload(req, res, async (err) => {
        if (err) {
            return res.status(400).json({ error: err.message });
        }

        const id = req.params.id;
        const { titre, contenu, statut } = req.body;
        let image = null;

        try {
            const articleActuel = await Actualite.parId(id);
            if (!articleActuel) {
                return res.status(404).json({ error: 'Article non trouvé' });
            }

            // Validation
            if (!titre || titre.trim().length < 3) {
                return res.status(400).json({ error: 'Le titre doit contenir au moins 3 caractères' });
            }
            if (!contenu || contenu.trim().length < 10) {
                return res.status(400).json({ error: 'Le contenu doit contenir au moins 10 caractères' });
            }
            if (!['publie', 'brouillon'].includes(statut)) {
                return res.status(400).json({ error: 'Statut invalide' });
            }

            // Gestion image
            if (req.file) {
                image = req.file.filename;
                // Supprimer ancienne image
                if (articleActuel.image) {
                    const oldPath = path.join(__dirname, '../public/uploads/articles', articleActuel.image);
                    try {
                        await fs.unlink(oldPath);
                    } catch (e) {
                        console.warn('Impossible de supprimer l\'ancienne image:', oldPath);
                    }
                }
            } else {
                image = articleActuel.image;
            }

            await Actualite.mettreAJour(id, {
                titre: titre.trim(),
                contenu: contenu.trim(),
                statut,
                image
            });

            res.json({ success: true, message: 'Article modifié avec succès' });
        } catch (err) {
            console.error('Erreur modification article:', err);
            res.status(500).json({ error: 'Erreur lors de la modification' });
        }
    });
};



// Supprimer
exports.supprimer = async (req, res) => {
    const id = req.params.id;

    try {
        const article = await Actualite.parId(id);
        if (!article) {
            return res.status(404).json({ error: 'Article non trouvé' });
        }

        // Supprimer image du disque
        if (article.image) {
            const imagePath = path.join(__dirname, '../public/image/articles', article.image);
            try {
                await fs.unlink(imagePath);
            } catch (e) {
                console.warn('Image non trouvée pour suppression:', imagePath);
            }
        }

        await Actualite.supprimerActualite(id);
        res.json({ success: true, message: 'Article supprimé avec succès' });
    } catch (err) {
        console.error('Erreur suppression article:', err);
        res.status(500).json({ error: 'Erreur lors de la suppression' });
    }
};


const storages = multer.diskStorage({
    destination: async (req, file, cb) => {
        const uploadDir = 'public/image/projets';
        try {
            await fs.mkdir(uploadDir, { recursive: true });
            cb(null, uploadDir);
        } catch (err) {
            cb(err);
        }
    },
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname);
        const filename = `article-${Date.now()}${ext}`;
        cb(null, filename);
    }
});

const uploads = multer({
    storages,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        const allowed = /jpeg|jpg|png|webp/;
        if (allowed.test(file.mimetype)) cb(null, true);
        else cb(new Error('Image uniquement'));
    }
}).single('image_principale');

exports.projetliste = async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const recherche = req.query.recherche || '';
    const statut = req.query.statut || '';

    const projets = await Projet.tousLesProjets({ page, recherche, statut_publication: statut });
    const total = await Projet.compterParStatut();
    const pages = Math.ceil(total.total / 10);

    res.render('admin/projet', {
        projets,
        pagination: { page, pages, total: total.total },
        filtres: { recherche, statut }
    });
};

// Créer
exports.projetcreer = (req, res) => {
    uploads(req, res, async (err) => {
        if (err) return res.status(400).json({ error: err.message });

        const data = req.body;
        data.image_principale = req.file ? req.file.filename : null;
        data.afficher_accueil = data.afficher_accueil === 'on';

        try {
            await Projet.creerProjet(data);
            res.json({ success: true, message: 'Projet créé' });
        } catch (e) {
            res.status(500).json({ error: e.message });
        }
    });
};

// Modifier
exports.projetmettreAJour = (req, res) => {
    upload(req, res, async (err) => {
        if (err) return res.status(400).json({ error: err.message });

        const id = req.params.id;
        const data = req.body;
        data.afficher_accueil = data.afficher_accueil === 'on';

        if (req.file) {
            const old = await Projet.parId(id);
            if (old.image_principale) {
                await fs.unlink(path.join('public/image/projets', old.image_principale)).catch(() => {});
            }
            data.image_principale = req.file.filename;
        }

        try {
            await Projet.modifierProjet(id, data);
            res.json({ success: true, message: 'Projet modifié' });
        } catch (e) {
            res.status(500).json({ error: e.message });
        }
    });
};

// Supprimer
exports.projetsupprimer = async (req, res) => {
    const id = req.params.id;
    try {
        const projet = await Projet.parId(id);
        if (projet.image_principale) {
            await fs.unlink(path.join('public/image/projets', projet.image_principale)).catch(() => {});
        }
        await Projet.supprimer(id);
        res.json({ success: true, message: 'Projet supprimé' });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
};


const storagess = multer.diskStorage({
    destination: async (req, file, cb) => {
        const dir = 'public/image/solutions';
        await fs.mkdir(dir, { recursive: true });
        cb(null, dir);
    },
    filename: (req, file, cb) => {
        cb(null, `solution-${Date.now()}${path.extname(file.originalname)}`);
    }
});

const uploadss = multer({
    storagess,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        const allowed = /jpeg|jpg|png|webp/;
        if (allowed.test(file.mimetype)) cb(null, true);
        else cb(new Error('Image uniquement'));
    }
}).fields([
    { name: 'image', maxCount: 1 },
    { name: 'icone', maxCount: 1 }
]);

exports.solutionliste = async (req, res) => {
    const recherche = req.query.recherche || '';
        const categorie = req.query.categorie || '';

        const solutions = await Solution.toutesLesSolutions({ recherche, categorie });

        res.render('admin/solution', {
            solutions,
            filtres: { recherche, categorie }
        });
};

exports.solutioncreer = (req, res) => {
    uploadss(req, res, async (err) => {
        if (err) return res.status(400).json({ error: err.message });

        const data = req.body;
        data.image = req.files?.image?.[0]?.filename || null;
        data.icone = req.files?.icone?.[0]?.filename || null;
        data.actif = data.actif === 'on' ? 1 : 0;
        data.caracteristiques = data.caracteristiques ? JSON.parse(data.caracteristiques) : null;

        try {
            await Solution.creerSolution(data);
            res.json({ success: true, message: 'Solution créée' });
        } catch (e) {
            res.status(500).json({ error: e.message });
        }
    });
};

exports.solutionmettreAJour = (req, res) => {
    uploadss(req, res, async (err) => {
        if (err) return res.status(400).json({ error: err.message });
    
        const id = req.params.id;
        const data = req.body;
        data.actif = data.actif === 'on' ? 1 : 0;
        if (data.caracteristiques) data.caracteristiques = JSON.parse(data.caracteristiques);

        try {
            const old = await Solution.parId(id);
            if (req.files?.image?.[0]) {
                if (old.image) await fs.unlink(path.join('public/uploads/solutions', old.image)).catch(() => {});
                data.image = req.files.image[0].filename;
            }
            if (req.files?.icone?.[0]) {
                if (old.icone) await fs.unlink(path.join('public/uploads/solutions', old.icone)).catch(() => {});
                data.icone = req.files.icone[0].filename;
            }

            await Solution.modifierSolution(id, data);
            res.json({ success: true, message: 'Solution modifiée' });
        } catch (e) {
            res.status(500).json({ error: e.message });
        }
    });
}; 

exports.solutionsupprimer = async (req, res) => {
    const id = req.params.id;
    try {
        const s = await Solution.parId(id);
        if (s.image) await fs.unlink(path.join('public/image/solutions', s.image)).catch(() => {});
        if (s.icone) await fs.unlink(path.join('public/image/solutions', s.icone)).catch(() => {});
        await Solution.supprimerSolution(id);
        res.json({ success: true, message: 'Solution supprimée' });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
};

exports.Demande = async (req, res) => {
    console.log('Liste demandes de devis started');
    
    const page = parseInt(req.query.page) || 1;
    const recherche = req.query.recherche || '';
    const statut = req.query.statut || '';
    const priorite = req.query.priorite || '';

    try {
        const options = { page, recherche, statut, priorite };
        const demandes = await DemandeDevis.toutesLesDemandes(options);
        const stats = await DemandeDevis.getStatistiques();
        const pages = Math.ceil(stats.total / 10);

        res.render('admin/demandes/devis', {
            demandes,
            pagination: { page, pages, total: stats.total },
            filtres: { recherche, statut, priorite },
            stats
        });
    } catch (e) {
        console.error('Erreur liste demandes:', e.message);
        res.status(500).render('admin/demandes/devis', { error: 'Erreur lors du chargement' });
    }
};


exports.devis = async (req, res) => {
    console.log('Liste demandes de devis started');
    
    const page = parseInt(req.query.page) || 1;
    const recherche = req.query.recherche || '';
    const statut = req.query.statut || '';
    const priorite = req.query.priorite || '';

    try {
        const options = { page, recherche, statut, priorite };
        const demandes = await DemandeDevis.toutesLesDemandes(options);
        const stats = await DemandeDevis.getStatistiques();
        const pages = Math.ceil(stats.total / 10);

        res.render('admin/devis', {
            demandes,
            pagination: { page, pages, total: stats.total },
            filtres: { recherche, statut, priorite },
            stats
        });
    } catch (e) {
        console.error('Erreur liste demandes:', e.message);
        res.status(500).render('admin/devis', { error: 'Erreur lors du chargement' });
    }
};

exports.partenariat = async (req, res) => {
    console.log('Liste demandes de partenariat started');
    
    const page = parseInt(req.query.page) || 1;
    const recherche = req.query.recherche || '';
    const statut = req.query.statut || '';

    try {
        const options = { page, recherche, statut };
        const demandes = await DemandePartenariat.toutesLesDemandes(options);
        const stats = await DemandePartenariat.getStatistiques();
        const pages = Math.ceil(stats.total / 10);

        res.render('admin/partenariat', {
            demandes,
            pagination: { page, pages, total: stats.total },
            filtres: { recherche, statut },
            stats
        });
    } catch (e) {
        console.error('Erreur liste demandes partenariat:', e.message);
        res.status(500).render('admin/partenariat', { error: 'Erreur lors du chargement' });
    }
};


exports.Message = async (req, res) => {
    console.log('Liste messages de contact started');
    
    const page = parseInt(req.query.page) || 1;
    const recherche = req.query.recherche || '';
    const statut = req.query.statut || '';

    try {
        const options = { page, recherche, statut };
        const messages = await MessageContact.tousLesMessages(options);
        const stats = await MessageContact.getStatistiques();
        const pages = Math.ceil(stats.total / 10);

        res.render('admin/contacte', {
            messages,
            pagination: { page, pages, total: stats.total },
            filtres: { recherche, statut },
            stats
        });
    } catch (e) {
        console.error('Erreur liste messages de contact:', e.message);
        res.status(500).render('admin/demandes/contact', { error: 'Erreur lors du chargement' });
    }
};


exports.afficherParametres = async (req, res) => {
    try {
        console.log(req.session.user)
        const adminId =   req.session.user;
        const id = adminId.id;
        const admin = await Administrateur.trouverParId(id); // Utilise le modèle

        if (!admin) {
           return res.redirect('/admin/dashboard');
        }

        res.render('admin/parametres', {
            admin,
           success: null,
            error: null
        });
    } catch (err) {
        console.error(err);
    }
};


exports.mettreAJourProfil = async (req, res) => {
    const { prenom, nom, email, telephone } = req.body;
    const adminId = req.session.adminId;
    console.log('req.body:', req.body);
    console.log('req.file:', req.file);

    try {
        const emailLibre = await Administrateur.verifierEmailUnique(email, adminId);
        if (!emailLibre) {
            return res.status(400).json({ error: 'Cet email est déjà utilisé' });
        }

        let photo_profil = null;
        if (req.file) {
            photo_profil = req.file.filename;
            await Administrateur.supprimerAnciennePhoto(adminId);
        }

        await Administrateur.mettreAJourProfil(adminId, {
            prenom, nom, email,
            telephone: telephone || null,
            photo_profil
        });

        const updatedAdmin = await Administrateur.trouverParId(adminId);

        res.json({ success: 'Profil mis à jour !', admin: updatedAdmin });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Erreur mise à jour' });
    }
};

exports.changerMotDePasse = async (req, res) => {
    const { current_password, new_password, confirm_password } = req.body;
    const adminId = req.session.adminId;

    if (new_password !== confirm_password) {
        return res.redirect('/admin/parametres?error=Les mots de passe ne correspondent pas');
    }

    if (new_password.length < 6) {
        return res.redirect('/admin/parametres?error=Minimum 6 caractères');
    }

    try {
        const estCorrect = await Administrateur.verifierMotDePasse(adminId, current_password);
        if (!estCorrect) {
            return res.redirect('/admin/parametres?error=Mot de passe actuel incorrect');
        }

        await Administrateur.changerMotDePasse(adminId, new_password);

        res.redirect('/admin/parametres?success=Mot de passe changé avec succès');
    } catch (err) {
        console.error(err);
        res.redirect('/admin/parametres?error=Erreur lors du changement de mot de passe');
    }
};