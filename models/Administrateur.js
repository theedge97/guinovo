// models/Admin.js
const sql = require('../config/database');
const bcrypt = require('bcryptjs');

const Admin = function(admin) {
    this.prenom = admin.prenom;
    this.nom = admin.nom;
    this.email = admin.email;
    this.password = admin.password;
    this.role = admin.role || 'admin';
    this.actif = admin.actif !== undefined ? admin.actif : true;
};


Admin.count = async (options = {}) => {
    let connection;
    try {
        connection = await sql.getConnection();
        
        let query = 'SELECT COUNT(*) as total FROM administrateurs';
        const params = [];
        const conditions = [];

        if (options.actif !== undefined) {
            conditions.push('actif = ?');
            params.push(options.actif ? 1 : 0);
        }

        if (conditions.length > 0) {
            query += ' WHERE ' + conditions.join(' AND ');
        }

        const [rows] = await connection.query(query, params);
        return rows[0].total;
    } catch (error) {
        console.error('Administrateur.count error:', error);
        throw error;
    } finally {
        if (connection) connection.release();
    }
};

Admin.creer = async (newAdmin) => {
    try {
        const [existing] = await sql.query('SELECT id FROM administrateurs WHERE email = ?', [newAdmin.email]);
        if (existing.length > 0) {
            throw new Error('Cet email est déjà utilisé');
        }
        const hash = await bcrypt.hash(newAdmin.password, 10);
        const [result] = await sql.query(
            'INSERT INTO administrateurs (prenom, nom, email, password, role, actif) VALUES (?, ?, ?, ?, ?, ?)',
            [newAdmin.prenom, newAdmin.nom, newAdmin.email, hash, newAdmin.role, newAdmin.actif]
        );
        return result.insertId;
    } catch (error) {
        throw error;
    }
};

Admin.trouverParEmail = async (email) => {
    try {
        const [rows] = await sql.query('SELECT * FROM administrateurs WHERE email = ? AND actif = "actif"', [email]);
        return rows[0] || null;
    } catch (error) {
        throw error;
    }
};


// NOUVELLE MÉTHODE : Trouver par ID
Admin.trouverParId = async (id) => {
    let connection;
    try {
        connection = await sql.getConnection();
        const [rows] = await connection.query(
            'SELECT id, prenom, nom, email, telephone, photo_profil, role, actif, derniere_connexion FROM administrateurs WHERE id = ?',
            [id]
        );
        return rows[0] || null;
    } catch (error) {
        console.error('Admin.trouverParId error:', error);
        throw error;
    } finally {
        if (connection) connection.release();
    }
};

// Mettre à jour profil (sans mot de passe)
Admin.mettreAJourProfil = async (id, updates) => {
    let connection;
    try {
        connection = await sql.getConnection();
        const fields = [];
        const values = [];

        const allowed = ['prenom', 'nom', 'email', 'telephone', 'photo_profil'];
        Object.keys(updates).forEach(key => {
            if (allowed.includes(key) && updates[key] !== undefined) {
                fields.push(`${key} = ?`);
                values.push(updates[key]);
            }
        });

        if (fields.length === 0) return;

        fields.push('date_modification = NOW()');
        values.push(id);

        const query = `UPDATE administrateurs SET ${fields.join(', ')} WHERE id = ?`;
        await connection.query(query, values);
    } catch (error) {
        console.error('Admin.mettreAJourProfil error:', error);
        throw error;
    } finally {
        if (connection) connection.release();
    }
};

// Changer mot de passe
Admin.changerMotDePasse = async (id, nouveauPassword) => {
    try {
        const hash = await bcrypt.hash(nouveauPassword, 10);
        await sql.query(
            'UPDATE administrateurs SET password = ?, date_modification = NOW() WHERE id = ?',
            [hash, id]
        );
    } catch (error) {
        throw error;
    }
};

module.exports = Admin;