// controllers/AuthController.js
const Admin = require('../models/Administrateur');
const bcrypt = require('bcryptjs');

exports.afficherInscription = (req, res) => {
    // Toujours passer success et error, même s'ils sont undefined
    res.render('admin/register', { 
        prenom: '', 
        nom: '', 
        email: '', 
        success: null,   // <-- Ajouté
        error: null      // <-- Ajouté
    });
};

exports.inscrire = async (req, res) => {
    const { prenom, nom, email, password, confirm_password, activation_code } = req.body;
    const ACTIVATION_CODE = '90902025';
    // 1. Vérification du code d'activation
    if (!activation_code || activation_code !== ACTIVATION_CODE) {
        return res.render('admin/register', { 
            error: 'Code d\'activation incorrect.', 
            prenom, nom, email,
            success: null 
        });
    }

    // 2. Vérification mot de passe
    if (password !== confirm_password) {
        return res.render('admin/register', { 
            error: 'Les mots de passe ne correspondent pas.', 
            prenom, nom, email,
            success: null 
        });
    }

    if (password.length < 6) {
        return res.render('admin/register', { 
            error: 'Le mot de passe doit contenir au moins 6 caractères.', 
            prenom, nom, email,
            success: null 
        });
    }

    try {
        const statu = 'actif';
        const nouvelAdmin = new Admin({ prenom, nom, email, password, statu });
        await Admin.creer(nouvelAdmin);

        // Connexion automatique
        req.session.user = { id: 'temp', prenom, nom, email, role: 'admin' };
        req.session.save(() => {
            res.redirect('/admin/dashboard');
        });
    } catch (error) {
        res.render('admin/register', { 
            error: error.message, 
            prenom, nom, email,
            success: null 
        });
    }
};

exports.afficherConnexion = (req, res) => {
    res.render('admin/login', { 
        error: null 
    });
};

exports.connecter = async (req, res) => {
    const { email, password } = req.body;

    try {
        const admin = await Admin.trouverParEmail(email);
        if (!admin) {
            return res.render('admin/login', { error: 'Email ou mot de passe incorrect' });
        }

        const match = await bcrypt.compare(password, admin.password);
        if (!match) {
            return res.render('admin/login', { error: 'Email ou mot de passe incorrect' });
        }

        // CRÉATION DE LA SESSION
        req.session.user = {
            id: admin.id,
            prenom: admin.prenom,
            nom: admin.nom,
            email: admin.email,
            role: admin.role
        };

        // COOKIE (optionnel)
        res.cookie('usernom', `${admin.prenom} ${admin.nom}`, {
            maxAge: 30 * 24 * 60 * 60 * 1000,
            httpOnly: true
        });

        // SAUVEGARDE EXPLICITE
        req.session.save((err) => {
            if (err) {
                console.error('Erreur session:', err);
                return res.render('admin/login', { error: 'Erreur de connexion' });
            }
            res.redirect('/admin/dashboard');
        });

    } catch (error) {
        res.render('admin/login', { error: 'Erreur serveur' });
    }
};
exports.deconnecter = (req, res) => {
    req.session.destroy(() => {
        res.clearCookie('usernom');
        res.redirect('/admin/login');
    });
};