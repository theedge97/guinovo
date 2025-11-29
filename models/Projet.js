const sql = require('../config/database');

const Projet = function(projet) {
    this.id = projet.id;
    this.titre = projet.titre;
    this.slug = projet.slug;
    this.description = projet.description;
    this.description_courte = projet.description_courte || null;
    this.client = projet.client || null;
    this.localisation = projet.localisation || null;
    this.date_debut = projet.date_debut || null;
    this.date_fin = projet.date_fin || null;
    this.budget_range = projet.budget_range || null;
    this.type_projet = projet.type_projet || 'autre';
    this.image_principale = projet.image_principale || null;
    this.statut_projet = projet.statut_projet || 'complete';
    this.statut_publication = projet.statut_publication || 'publie';
    this.afficher_accueil = projet.afficher_accueil || false;
    this.meta_title = projet.meta_title || null;
    this.meta_description = projet.meta_description || null;
    this.admin_id = projet.admin_id || null;
};

Projet.creerProjet = async (newProjet, connection = null) => {
    let localConnection;
    try {
        console.log('CreerProjet started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        // Générer le slug si non fourni
        if (!newProjet.slug && newProjet.titre) {
            newProjet.slug = await Projet.genererSlugUnique(newProjet.titre, null, localConnection);
        }
        
        console.log('Connection acquired, inserting projet:', newProjet);
        const [result] = await localConnection.query("INSERT INTO projets SET ?", newProjet);
        console.log('Projet inserted, ID:', result.insertId);
        return result.insertId;
    } catch (error) {
        console.error('CreerProjet error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

Projet.tousLesProjets = async (options = {}) => {
    let connection;
    try {
        console.log('TousLesProjets started, acquiring connection');
        connection = await sql.getConnection();
        
        let query = `
            SELECT p.*, a.nom as admin_nom, a.prenom as admin_prenom
            FROM projets p
            LEFT JOIN administrateurs a ON p.admin_id = a.id
        `;
        
        const params = [];
        const conditions = [];
        
        // Filtres
        if (options.statut_publication) {
            conditions.push('p.statut_publication = ?');
            params.push(options.statut_publication);
        }
        
        if (options.statut_projet) {
            conditions.push('p.statut_projet = ?');
            params.push(options.statut_projet);
        }
        
        if (options.type_projet) {
            conditions.push('p.type_projet = ?');
            params.push(options.type_projet);
        }
        
        if (options.afficher_accueil !== undefined) {
            conditions.push('p.afficher_accueil = ?');
            params.push(options.afficher_accueil ? 1 : 0);
        }
        
        if (options.admin_id) {
            conditions.push('p.admin_id = ?');
            params.push(options.admin_id);
        }
        
        // Ajouter les conditions WHERE
        if (conditions.length > 0) {
            query += ` WHERE ${conditions.join(' AND ')}`;
        }
        
        // Ordre de tri
        query += ` ORDER BY p.date_creation DESC`;
        
        // Limiter les résultats si demandé
        if (options.limit) {
            query += ` LIMIT ?`;
            params.push(parseInt(options.limit));
            
            if (options.offset) {
                query += ` OFFSET ?`;
                params.push(parseInt(options.offset));
            }
        }
        
        console.log('Connection acquired, listing projets');
        const [rows] = await connection.query(query, params);
        console.log('Projets fetched:', rows.length);
        return rows;
    } catch (error) {
        console.error('TousLesProjets error:', error.message, error.stack);
        throw error;
    } finally {
        if (connection) {
            console.log('Releasing connection');
            connection.release();
        }
    }
};

Projet.parId = async (id, connection = null) => {
    let localConnection;
    try {
        console.log('ParId started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        console.log('Connection acquired, fetching projet with ID:', id);
        const [rows] = await localConnection.query(`
            SELECT p.*, a.nom as admin_nom, a.prenom as admin_prenom
            FROM projets p
            LEFT JOIN administrateurs a ON p.admin_id = a.id
            WHERE p.id = ?
        `, [id]);
        console.log('Projet fetched:', rows.length > 0 ? rows[0] : null);
        return rows[0] || null;
    } catch (error) {
        console.error('ParId error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

Projet.parSlug = async (slug, connection = null) => {
    let localConnection;
    try {
        console.log('ParSlug started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        console.log('Connection acquired, fetching projet with slug:', slug);
        const [rows] = await localConnection.query(`
            SELECT p.*, a.nom as admin_nom, a.prenom as admin_prenom
            FROM projets p
            LEFT JOIN administrateurs a ON p.admin_id = a.id
            WHERE p.slug = ? AND p.statut_publication = 'publie'
        `, [slug]);
        console.log('Projet fetched:', rows.length > 0 ? rows[0] : null);
        return rows[0] || null;
    } catch (error) {
        console.error('ParSlug error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

Projet.modifierProjet = async (id, projet, connection = null) => {
    let localConnection;
    try {
        console.log('ModifierProjet started, acquiring connection');
        console.log('Données reçues:', { id, projet });
        localConnection = connection || await sql.getConnection();
        
        // Construire l'objet de mise à jour
        const updateData = {};
        
        if (projet.titre !== undefined) {
            updateData.titre = projet.titre;
            // Régénérer le slug si le titre change et pas de slug fourni
            if (!projet.slug) {
                updateData.slug = await Projet.genererSlugUnique(projet.titre, id, localConnection);
            }
        }
        if (projet.slug !== undefined) updateData.slug = projet.slug;
        if (projet.description !== undefined) updateData.description = projet.description;
        if (projet.description_courte !== undefined) updateData.description_courte = projet.description_courte;
        if (projet.client !== undefined) updateData.client = projet.client;
        if (projet.localisation !== undefined) updateData.localisation = projet.localisation;
        if (projet.date_debut !== undefined) updateData.date_debut = projet.date_debut;
        if (projet.date_fin !== undefined) updateData.date_fin = projet.date_fin;
        if (projet.budget_range !== undefined) updateData.budget_range = projet.budget_range;
        if (projet.type_projet !== undefined) updateData.type_projet = projet.type_projet;
        if (projet.image_principale !== undefined) updateData.image_principale = projet.image_principale;
        if (projet.statut_projet !== undefined) updateData.statut_projet = projet.statut_projet;
        if (projet.statut_publication !== undefined) updateData.statut_publication = projet.statut_publication;
        if (projet.afficher_accueil !== undefined) updateData.afficher_accueil = projet.afficher_accueil;
        if (projet.meta_title !== undefined) updateData.meta_title = projet.meta_title;
        if (projet.meta_description !== undefined) updateData.meta_description = projet.meta_description;
        if (projet.admin_id !== undefined) updateData.admin_id = projet.admin_id;
        
        console.log('Connection acquired, updating projet with ID:', id);
        console.log('Données à mettre à jour:', updateData);
        
        const [result] = await localConnection.query("UPDATE projets SET ? WHERE id = ?", [updateData, id]);
        console.log('Projet updated, affected rows:', result.affectedRows);
        return result;
    } catch (error) {
        console.error('ModifierProjet error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

Projet.supprimerProjet = async (id, connection = null) => {
    let localConnection;
    try {
        console.log('SupprimerProjet started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        // Démarrer une transaction pour supprimer aussi la galerie
        await localConnection.beginTransaction();
        
        try {
            // Supprimer d'abord les images de la galerie
            await localConnection.query("DELETE FROM galerie_projets WHERE projet_id = ?", [id]);
            
            // Puis supprimer le projet
            console.log('Connection acquired, deleting projet with ID:', id);
            const [result] = await localConnection.query("DELETE FROM projets WHERE id = ?", [id]);
            
            await localConnection.commit();
            console.log('Projet deleted, affected rows:', result.affectedRows);
            return result;
        } catch (error) {
            await localConnection.rollback();
            throw error;
        }
    } catch (error) {
        console.error('SupprimerProjet error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Récupérer les projets pour l'accueil
 */
Projet.projetsAccueil = async (limit = 6, connection = null) => {
    let localConnection;
    try {
        console.log('ProjetsAccueil started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        const [rows] = await localConnection.query(`
            SELECT id, titre, slug, description_courte, image_principale, type_projet, client, localisation
            FROM projets
            WHERE statut_publication = 'publie' AND afficher_accueil = true
            ORDER BY date_creation DESC
            LIMIT ?
        `, [limit]);
        
        console.log('Projets accueil fetched:', rows.length);
        return rows;
    } catch (error) {
        console.error('ProjetsAccueil error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Récupérer les projets récents publics
 */
Projet.projetsRecents = async (limit = 10, connection = null) => {
    let localConnection;
    try {
        console.log('ProjetsRecents started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        const [rows] = await localConnection.query(`
            SELECT id, titre, slug, description_courte, image_principale, type_projet, 
                   client, localisation, date_debut, date_fin, statut_projet
            FROM projets
            WHERE statut_publication = 'publie'
            ORDER BY COALESCE(date_fin, date_debut, date_creation) DESC
            LIMIT ?
        `, [limit]);
        
        console.log('Projets récents fetched:', rows.length);
        return rows;
    } catch (error) {
        console.error('ProjetsRecents error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Projets similaires (même type)
 */
Projet.projetsSimilaires = async (projetId, typeProjet, limit = 4, connection = null) => {
    let localConnection;
    try {
        console.log('ProjetsSimilaires started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        const [rows] = await localConnection.query(`
            SELECT id, titre, slug, description_courte, image_principale, type_projet, client
            FROM projets
            WHERE statut_publication = 'publie' 
                AND type_projet = ? 
                AND id != ?
            ORDER BY date_creation DESC
            LIMIT ?
        `, [typeProjet, projetId, limit]);
        
        console.log('Projets similaires fetched:', rows.length);
        return rows;
    } catch (error) {
        console.error('ProjetsSimilaires error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Générer un slug unique
 */
Projet.genererSlugUnique = async (titre, excludeId = null, connection = null) => {
    let localConnection;
    try {
        localConnection = connection || await sql.getConnection();
        
        let baseSlug = titre
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '');
        
        let slug = baseSlug;
        let counter = 1;
        
        // Vérifier l'unicité du slug
        while (true) {
            let query = "SELECT COUNT(*) as count FROM projets WHERE slug = ?";
            const params = [slug];
            
            if (excludeId) {
                query += " AND id != ?";
                params.push(excludeId);
            }
            
            const [result] = await localConnection.query(query, params);
            
            if (result[0].count === 0) {
                break;
            }
            
            slug = `${baseSlug}-${counter}`;
            counter++;
        }
        
        return slug;
    } catch (error) {
        console.error('GenererSlugUnique error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            localConnection.release();
        }
    }
};

/**
 * Compter les projets par statut
 */
Projet.compterParStatut = async (connection = null) => {
    let localConnection;
    try {
        console.log('CompterParStatut started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        const [stats] = await localConnection.query(`
            SELECT 
                COUNT(*) as total,
                SUM(CASE WHEN statut_publication = 'publie' THEN 1 ELSE 0 END) as publies,
                SUM(CASE WHEN statut_publication = 'brouillon' THEN 1 ELSE 0 END) as brouillons,
                SUM(CASE WHEN statut_publication = 'archive' THEN 1 ELSE 0 END) as archives,
                SUM(CASE WHEN statut_projet = 'en_cours' THEN 1 ELSE 0 END) as en_cours,
                SUM(CASE WHEN statut_projet = 'complete' THEN 1 ELSE 0 END) as completes,
                SUM(CASE WHEN statut_projet = 'planifie' THEN 1 ELSE 0 END) as planifies
            FROM projets
        `);
        
        console.log('Stats projets:', stats[0]);
        return stats[0];
    } catch (error) {
        console.error('CompterParStatut error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Projets par type
 */
Projet.projetsParType = async (connection = null) => {
    let localConnection;
    try {
        console.log('ProjetsParType started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        const [rows] = await localConnection.query(`
            SELECT type_projet, COUNT(*) as nombre
            FROM projets
            WHERE statut_publication = 'publie'
            GROUP BY type_projet
            ORDER BY nombre DESC
        `);
        
        console.log('Projets par type:', rows);
        return rows;
    } catch (error) {
        console.error('ProjetsParType error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

module.exports = Projet;
