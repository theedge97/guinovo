const sql = require('../config/database');

const Actualite = function(actualite) {
    this.id = actualite.id;
    this.titre = actualite.titre;
    this.slug = actualite.slug;
    this.contenu = actualite.contenu;
    this.extrait = actualite.extrait || null;
    this.image_principale = actualite.image_principale || null;
    this.categorie = actualite.categorie || 'actualite';
    this.tags = actualite.tags || null;
    this.statut = actualite.statut || 'brouillon';
    this.afficher_accueil = actualite.afficher_accueil || false;
    this.nb_vues = actualite.nb_vues || 0;
    this.meta_title = actualite.meta_title || null;
    this.meta_description = actualite.meta_description || null;
    this.admin_id = actualite.admin_id || null;
    this.date_publication = actualite.date_publication || null;
};

// models/Actualite.js (ajoute actualitesRecentes si absente)
Actualite.actualitesRecentes = async (limit = 5, connection = null) => {
    let localConnection;
    try {
        localConnection = connection || await sql.getConnection();
        
        const [rows] = await localConnection.query(`
            SELECT titre as message, date_publication as time, 'fas fa-newspaper' as icon
            FROM actualites
            WHERE statut = 'publie'
            ORDER BY date_publication DESC
            LIMIT ?
        `, [limit]);
        
        return rows.map(row => ({
            icon: row.icon,
            message: row.message,
            time: new Date(row.time).toLocaleString('fr-FR')
        }));
    } catch (error) {
        console.error('actualitesRecentes error:', error);
        throw error;
    } finally {
        if (localConnection && !connection) localConnection.release();
    }
}; 

Actualite.creerActualite = async (newActualite, connection = null) => {
    let localConnection;
    try {
        console.log('CreerActualite started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        // Générer le slug si non fourni
        if (!newActualite.slug && newActualite.titre) {
            newActualite.slug = await Actualite.genererSlugUnique(newActualite.titre, null, localConnection);
        }
        
        // Si publié et pas de date de publication, mettre la date actuelle
        if (newActualite.statut === 'publie' && !newActualite.date_publication) {
            newActualite.date_publication = new Date();
        }
        
        console.log('Connection acquired, inserting actualite:', newActualite);
        const [result] = await localConnection.query("INSERT INTO actualites SET ?", newActualite);
        console.log('Actualite inserted, ID:', result.insertId);
        return result.insertId;
    } catch (error) {
        console.error('CreerActualite error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

Actualite.toutesLesActualites = async (options = {}) => {
    let connection;
    try {
        console.log('ToutesLesActualites started, acquiring connection');
        connection = await sql.getConnection();
        
        let query = `
            SELECT a.*, 
                   ad.nom as admin_nom, 
                   ad.prenom as admin_prenom
            FROM actualites a
            LEFT JOIN administrateurs ad ON a.admin_id = ad.id
        `;
        
        const params = [];
        const conditions = [];
        
        // Filtres
        if (options.statut) {
            conditions.push('a.statut = ?');
            params.push(options.statut);
        }
        
        if (options.categorie) {
            conditions.push('a.categorie = ?');
            params.push(options.categorie);
        }
        
        if (options.admin_id) {
            conditions.push('a.admin_id = ?');
            params.push(options.admin_id);
        }
        
        if (options.afficher_accueil !== undefined) {
            conditions.push('a.afficher_accueil = ?');
            params.push(options.afficher_accueil ? 1 : 0);
        }
        
        // Recherche dans le titre, contenu et tags
        if (options.recherche) {
            conditions.push('(a.titre LIKE ? OR a.contenu LIKE ? OR a.tags LIKE ?)');
            const searchTerm = `%${options.recherche}%`;
            params.push(searchTerm, searchTerm, searchTerm);
        }
        
        // Recherche par tags spécifiques
        if (options.tag) {
            conditions.push('a.tags LIKE ?');
            params.push(`%${options.tag}%`);
        }
        
        // Articles publiés avant une date
        if (options.avant_date) {
            conditions.push('a.date_publication <= ?');
            params.push(options.avant_date);
        }
        
        // Ajouter les conditions WHERE
        if (conditions.length > 0) {
            query += ` WHERE ${conditions.join(' AND ')}`;
        }
        
        // Ordre de tri
        if (options.orderBy === 'vues') {
            query += ` ORDER BY a.nb_vues DESC, a.date_publication DESC`;
        } else if (options.orderBy === 'ancien') {
            query += ` ORDER BY a.date_publication ASC`;
        } else {
            query += ` ORDER BY a.date_publication DESC, a.date_creation DESC`;
        }
        
        // Pagination
        if (options.limit) {
            query += ` LIMIT ?`;
            params.push(parseInt(options.limit));
            
            if (options.offset) {
                query += ` OFFSET ?`;
                params.push(parseInt(options.offset));
            }
        }
        
        console.log('Connection acquired, listing actualites');
        const [rows] = await connection.query(query, params);
        console.log('Actualites fetched:', rows.length);
        return rows;
    } catch (error) {
        console.error('ToutesLesActualites error:', error.message, error.stack);
        throw error;
    } finally {
        if (connection) {
            console.log('Releasing connection');
            connection.release();
        }
    }
};

Actualite.parId = async (id, connection = null) => {
    let localConnection;
    try {
        console.log('ParId started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        console.log('Connection acquired, fetching actualite with ID:', id);
        const [rows] = await localConnection.query(`
            SELECT a.*, 
                   ad.nom as admin_nom, 
                   ad.prenom as admin_prenom
            FROM actualites a
            LEFT JOIN administrateurs ad ON a.admin_id = ad.id
            WHERE a.id = ?
        `, [id]);
        console.log('Actualite fetched:', rows.length > 0 ? rows[0] : null);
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

Actualite.parSlug = async (slug, connection = null) => {
    let localConnection;
    try {
        console.log('ParSlug started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        console.log('Connection acquired, fetching actualite with slug:', slug);
        const [rows] = await localConnection.query(`
            SELECT a.*, 
                   ad.nom as admin_nom, 
                   ad.prenom as admin_prenom
            FROM actualites a
            LEFT JOIN administrateurs ad ON a.admin_id = ad.id
            WHERE a.slug = ? AND a.statut = 'publie'
        `, [slug]);
        console.log('Actualite fetched:', rows.length > 0 ? rows[0] : null);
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

Actualite.modifierActualite = async (id, actualite, connection = null) => {
    let localConnection;
    try {
        console.log('ModifierActualite started, acquiring connection');
        console.log('Données reçues:', { id, actualite });
        localConnection = connection || await sql.getConnection();
        
        // Construire l'objet de mise à jour
        const updateData = {};
        
        if (actualite.titre !== undefined) {
            updateData.titre = actualite.titre;
            // Régénérer le slug si le titre change et pas de slug fourni
            if (!actualite.slug) {
                updateData.slug = await Actualite.genererSlugUnique(actualite.titre, id, localConnection);
            }
        }
        if (actualite.slug !== undefined) updateData.slug = actualite.slug;
        if (actualite.contenu !== undefined) updateData.contenu = actualite.contenu;
        if (actualite.extrait !== undefined) updateData.extrait = actualite.extrait;
        if (actualite.image_principale !== undefined) updateData.image_principale = actualite.image_principale;
        if (actualite.categorie !== undefined) updateData.categorie = actualite.categorie;
        if (actualite.tags !== undefined) updateData.tags = actualite.tags;
        if (actualite.statut !== undefined) {
            updateData.statut = actualite.statut;
            // Si on passe en publié et pas de date de publication
            if (actualite.statut === 'publie' && !actualite.date_publication) {
                const [existing] = await localConnection.query(
                    "SELECT date_publication FROM actualites WHERE id = ?",
                    [id]
                );
                if (!existing[0].date_publication) {
                    updateData.date_publication = new Date();
                }
            }
        }
        if (actualite.afficher_accueil !== undefined) updateData.afficher_accueil = actualite.afficher_accueil;
        if (actualite.meta_title !== undefined) updateData.meta_title = actualite.meta_title;
        if (actualite.meta_description !== undefined) updateData.meta_description = actualite.meta_description;
        if (actualite.admin_id !== undefined) updateData.admin_id = actualite.admin_id;
        if (actualite.date_publication !== undefined) updateData.date_publication = actualite.date_publication;
        
        console.log('Connection acquired, updating actualite with ID:', id);
        console.log('Données à mettre à jour:', updateData);
        
        const [result] = await localConnection.query("UPDATE actualites SET ? WHERE id = ?", [updateData, id]);
        console.log('Actualite updated, affected rows:', result.affectedRows);
        return result;
    } catch (error) {
        console.error('ModifierActualite error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

Actualite.supprimerActualite = async (id, connection = null) => {
    let localConnection;
    try {
        console.log('SupprimerActualite started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        console.log('Connection acquired, deleting actualite with ID:', id);
        const [result] = await localConnection.query("DELETE FROM actualites WHERE id = ?", [id]);
        console.log('Actualite deleted, affected rows:', result.affectedRows);
        return result;
    } catch (error) {
        console.error('SupprimerActualite error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Incrémenter le nombre de vues
 */
Actualite.incrementerVues = async (id, connection = null) => {
    let localConnection;
    try {
        console.log('IncrementerVues started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        const [result] = await localConnection.query(
            "UPDATE actualites SET nb_vues = nb_vues + 1 WHERE id = ?",
            [id]
        );
        
        console.log('Vues incrémentées, affected rows:', result.affectedRows);
        return result.affectedRows > 0;
    } catch (error) {
        console.error('IncrementerVues error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Récupérer les articles pour l'accueil
 */
Actualite.actualitesAccueil = async (limit = 3, connection = null) => {
    let localConnection;
    try {
        console.log('ActualitesAccueil started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        const [rows] = await localConnection.query(`
            SELECT id, titre, slug, extrait, image_principale, categorie, date_publication
            FROM actualites
            WHERE statut = 'publie' AND afficher_accueil = true
            ORDER BY date_publication DESC
            LIMIT ?
        `, [limit]);
        
        console.log('Actualites accueil fetched:', rows.length);
        return rows;
    } catch (error) {
        console.error('ActualitesAccueil error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Articles récents publics
 */
Actualite.actualitesRecentes = async (limit = 5, excludeId = null, connection = null) => {
    let localConnection;
    try {
        console.log('ActualitesRecentes started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        let query = `
            SELECT id, titre, slug, extrait, image_principale, categorie, date_publication, nb_vues
            FROM actualites
            WHERE statut = 'publie'
        `;
        
        const params = [];
        
        if (excludeId) {
            query += ` AND id != ?`;
            params.push(excludeId);
        }
        
        query += ` ORDER BY date_publication DESC LIMIT ?`;
        params.push(limit);
        
        const [rows] = await localConnection.query(query, params);
        
        console.log('Actualites récentes fetched:', rows.length);
        return rows;
    } catch (error) {
        console.error('ActualitesRecentes error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Articles populaires (les plus vus)
 */
Actualite.actualitesPopulaires = async (limit = 5, connection = null) => {
    let localConnection;
    try {
        console.log('ActualitesPopulaires started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        const [rows] = await localConnection.query(`
            SELECT id, titre, slug, extrait, nb_vues, date_publication
            FROM actualites
            WHERE statut = 'publie' AND nb_vues > 0
            ORDER BY nb_vues DESC, date_publication DESC
            LIMIT ?
        `, [limit]);
        
        console.log('Actualites populaires fetched:', rows.length);
        return rows;
    } catch (error) {
        console.error('ActualitesPopulaires error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Articles similaires (même catégorie)
 */
Actualite.actualitesSimilaires = async (actualiteId, categorie, limit = 3, connection = null) => {
    let localConnection;
    try {
        console.log('ActualitesSimilaires started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        const [rows] = await localConnection.query(`
            SELECT id, titre, slug, extrait, image_principale, date_publication
            FROM actualites
            WHERE statut = 'publie' 
                AND categorie = ? 
                AND id != ?
            ORDER BY date_publication DESC
            LIMIT ?
        `, [categorie, actualiteId, limit]);
        
        console.log('Actualites similaires fetched:', rows.length);
        return rows;
    } catch (error) {
        console.error('ActualitesSimilaires error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Recherche d'articles
 */
Actualite.rechercherActualites = async (termeRecherche, options = {}, connection = null) => {
    let localConnection;
    try {
        console.log('RechercherActualites started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        const limit = options.limit || 10;
        
        const [rows] = await localConnection.query(`
            SELECT id, titre, slug, extrait, image_principale, categorie, date_publication,
                   MATCH(titre, contenu, extrait) AGAINST(? IN NATURAL LANGUAGE MODE) as pertinence
            FROM actualites
            WHERE statut = 'publie' 
                AND MATCH(titre, contenu, extrait) AGAINST(? IN NATURAL LANGUAGE MODE)
            ORDER BY pertinence DESC, date_publication DESC
            LIMIT ?
        `, [termeRecherche, termeRecherche, limit]);
        
        console.log('Articles trouvés:', rows.length);
        return rows;
    } catch (error) {
        console.error('RechercherActualites error:', error.message, error.stack);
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
Actualite.genererSlugUnique = async (titre, excludeId = null, connection = null) => {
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
        
        while (true) {
            let query = "SELECT COUNT(*) as count FROM actualites WHERE slug = ?";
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
 * Récupérer toutes les catégories utilisées
 */
Actualite.getCategories = async (connection = null) => {
    let localConnection;
    try {
        console.log('GetCategories started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        const [rows] = await localConnection.query(`
            SELECT categorie, COUNT(*) as nombre
            FROM actualites
            WHERE statut = 'publie'
            GROUP BY categorie
            ORDER BY nombre DESC
        `);
        
        console.log('Catégories fetched:', rows.length);
        return rows;
    } catch (error) {
        console.error('GetCategories error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Récupérer tous les tags utilisés
 */
Actualite.getTags = async (connection = null) => {
    let localConnection;
    try {
        console.log('GetTags started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        const [rows] = await localConnection.query(`
            SELECT tags
            FROM actualites
            WHERE statut = 'publie' AND tags IS NOT NULL AND tags != ''
        `);
        
        // Parser et compter les tags
        const tagCount = {};
        rows.forEach(row => {
            if (row.tags) {
                const tags = row.tags.split(',').map(t => t.trim());
                tags.forEach(tag => {
                    if (tag) {
                        tagCount[tag] = (tagCount[tag] || 0) + 1;
                    }
                });
            }
        });
        
        // Convertir en tableau et trier
        const tagsArray = Object.entries(tagCount)
            .map(([tag, count]) => ({ tag, count }))
            .sort((a, b) => b.count - a.count);
        
        console.log('Tags fetched:', tagsArray.length);
        return tagsArray;
    } catch (error) {
        console.error('GetTags error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Statistiques des actualités
 */
Actualite.getStatistiques = async (connection = null) => {
    let localConnection;
    try {
        console.log('GetStatistiques started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        const [stats] = await localConnection.query(`
            SELECT 
                COUNT(*) as total,
                SUM(CASE WHEN statut = 'publie' THEN 1 ELSE 0 END) as publiees,
                SUM(CASE WHEN statut = 'brouillon' THEN 1 ELSE 0 END) as brouillons,
                SUM(CASE WHEN statut = 'archive' THEN 1 ELSE 0 END) as archives,
                SUM(nb_vues) as total_vues,
                AVG(nb_vues) as moyenne_vues
            FROM actualites
        `);
        
        console.log('Statistiques actualités:', stats[0]);
        return stats[0];
    } catch (error) {
        console.error('GetStatistiques error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};
// AJOUT : Compter les actualités
Actualite.count = async (options = {}) => {
    let connection;
    try {
        connection = await sql.getConnection();
        
        let query = 'SELECT COUNT(*) as total FROM actualites';
        const params = [];
        const conditions = [];

        if (options.statut) {
            conditions.push('statut = ?');
            params.push(options.statut);
        }

        if (conditions.length > 0) {
            query += ' WHERE ' + conditions.join(' AND ');
        }

        const [rows] = await connection.query(query, params);
        return rows[0].total;
    } catch (error) {
        console.error('Actualite.count error:', error);
        throw error;
    } finally {
        if (connection) connection.release();
    }
};

// AJOUT : Somme des vues
Actualite.sum = async (column, options = {}) => {
    let connection;
    try {
        connection = await sql.getConnection();
        
        let query = `SELECT SUM(${column}) as total FROM actualites`;
        const params = [];
        const conditions = [];

        if (options.statut) {
            conditions.push('statut = ?');
            params.push(options.statut);
        }

        if (conditions.length > 0) {
            query += ' WHERE ' + conditions.join(' AND ');
        }

        const [rows] = await connection.query(query, params);
        return rows[0].total || 0;
    } catch (error) {
        console.error('Actualite.sum error:', error);
        throw error;
    } finally {
        if (connection) connection.release();
    }
};

// Liste avec filtres
Actualite.liste = async (options = {}) => {
    const { page = 1, limit = 10, recherche = '', statut = '' } = options;
    const offset = (page - 1) * limit;

    let query = 'SELECT * FROM actualites WHERE 1=1';
    const params = [];

    if (recherche) {
        query += ' AND titre LIKE ?';
        params.push(`%${recherche}%`);
    }
    if (statut) {
        query += ' AND statut = ?';
        params.push(statut);
    }

    query += ' ORDER BY date_creation DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);

    const [rows] = await sql.query(query, params);
    return rows;
};

// Total pour pagination
Actualite.total = async (options = {}) => {
    let query = 'SELECT COUNT(*) as total FROM actualites WHERE 1=1';
    const params = [];

    if (options.recherche) {
        query += ' AND titre LIKE ?';
        params.push(`%${options.recherche}%`);
    }
    if (options.statut) {
        query += ' AND statut = ?';
        params.push(options.statut);
    }

    const [rows] = await sql.query(query, params);
    return rows[0].total;
};

// Par ID
Actualite.parId = async (id) => {
    const [rows] = await sql.query('SELECT * FROM actualites WHERE id = ?', [id]);
    return rows[0];
};

// Mettre à jour
Actualite.mettreAJour = async (id, data) => {
    const { titre, contenu, statut, image } = data;
    await sql.query(
        'UPDATE actualites SET titre = ?, contenu = ?, statut = ?, image = ? WHERE id = ?',
        [titre, contenu, statut, image, id]
    );
};
module.exports = Actualite;
