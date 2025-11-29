const sql = require('../config/database');

const Page = function(page) {
    this.id = page.id;
    this.titre = page.titre;
    this.slug = page.slug;
    this.contenu = page.contenu || null;
    this.type_page = page.type_page || 'autre';
    this.meta_title = page.meta_title || null;
    this.meta_description = page.meta_description || null;
    this.meta_keywords = page.meta_keywords || null;
    this.statut = page.statut || 'publie';
    this.admin_id = page.admin_id || null;
};

Page.creerPage = async (newPage, connection = null) => {
    let localConnection;
    try {
        console.log('CreerPage started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        // Générer le slug si non fourni
        if (!newPage.slug && newPage.titre) {
            newPage.slug = Page.genererSlug(newPage.titre);
        }
        
        console.log('Connection acquired, inserting page:', newPage);
        const [result] = await localConnection.query("INSERT INTO pages SET ?", newPage);
        console.log('Page inserted, ID:', result.insertId);
        return result.insertId;
    } catch (error) {
        console.error('CreerPage error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

Page.toutesLesPages = async (options = {}) => {
    let connection;
    try {
        console.log('ToutesLesPages started, acquiring connection');
        connection = await sql.getConnection();
        
        let query = `
            SELECT p.*, 
                   a.nom as admin_nom, 
                   a.prenom as admin_prenom
            FROM pages p
            LEFT JOIN administrateurs a ON p.admin_id = a.id
        `;
        
        const params = [];
        const conditions = [];
        
        // Filtres
        if (options.statut) {
            conditions.push('p.statut = ?');
            params.push(options.statut);
        }
        
        if (options.type_page) {
            conditions.push('p.type_page = ?');
            params.push(options.type_page);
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
        query += ` ORDER BY p.type_page, p.titre`;
        
        console.log('Connection acquired, listing pages');
        const [rows] = await connection.query(query, params);
        console.log('Pages fetched:', rows.length);
        return rows;
    } catch (error) {
        console.error('ToutesLesPages error:', error.message, error.stack);
        throw error;
    } finally {
        if (connection) {
            console.log('Releasing connection');
            connection.release();
        }
    }
};

Page.parId = async (id, connection = null) => {
    let localConnection;
    try {
        console.log('ParId started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        console.log('Connection acquired, fetching page with ID:', id);
        const [rows] = await localConnection.query(`
            SELECT p.*, 
                   a.nom as admin_nom, 
                   a.prenom as admin_prenom
            FROM pages p
            LEFT JOIN administrateurs a ON p.admin_id = a.id
            WHERE p.id = ?
        `, [id]);
        console.log('Page fetched:', rows.length > 0 ? rows[0] : null);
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

Page.parSlug = async (slug, connection = null) => {
    let localConnection;
    try {
        console.log('ParSlug started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        console.log('Connection acquired, fetching page with slug:', slug);
        const [rows] = await localConnection.query(`
            SELECT *
            FROM pages 
            WHERE slug = ? AND statut = 'publie'
        `, [slug]);
        console.log('Page fetched:', rows.length > 0 ? rows[0] : null);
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

Page.parType = async (typePage, connection = null) => {
    let localConnection;
    try {
        console.log('ParType started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        console.log('Connection acquired, fetching page with type:', typePage);
        const [rows] = await localConnection.query(`
            SELECT *
            FROM pages 
            WHERE type_page = ? AND statut = 'publie'
            LIMIT 1
        `, [typePage]);
        console.log('Page fetched:', rows.length > 0 ? rows[0] : null);
        return rows[0] || null;
    } catch (error) {
        console.error('ParType error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

Page.modifierPage = async (id, page, connection = null) => {
    let localConnection;
    try {
        console.log('ModifierPage started, acquiring connection');
        console.log('Données reçues:', { id, page });
        localConnection = connection || await sql.getConnection();
        
        // Construire l'objet de mise à jour
        const updateData = {};
        
        if (page.titre !== undefined) {
            updateData.titre = page.titre;
            // Régénérer le slug si le titre change et pas de slug fourni
            if (!page.slug) {
                updateData.slug = Page.genererSlug(page.titre);
            }
        }
        if (page.slug !== undefined) updateData.slug = page.slug;
        if (page.contenu !== undefined) updateData.contenu = page.contenu;
        if (page.type_page !== undefined) updateData.type_page = page.type_page;
        if (page.meta_title !== undefined) updateData.meta_title = page.meta_title;
        if (page.meta_description !== undefined) updateData.meta_description = page.meta_description;
        if (page.meta_keywords !== undefined) updateData.meta_keywords = page.meta_keywords;
        if (page.statut !== undefined) updateData.statut = page.statut;
        if (page.admin_id !== undefined) updateData.admin_id = page.admin_id;
        
        console.log('Connection acquired, updating page with ID:', id);
        console.log('Données à mettre à jour:', updateData);
        
        const [result] = await localConnection.query("UPDATE pages SET ? WHERE id = ?", [updateData, id]);
        console.log('Page updated, affected rows:', result.affectedRows);
        return result;
    } catch (error) {
        console.error('ModifierPage error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

Page.supprimerPage = async (id, connection = null) => {
    let localConnection;
    try {
        console.log('SupprimerPage started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        console.log('Connection acquired, deleting page with ID:', id);
        const [result] = await localConnection.query("DELETE FROM pages WHERE id = ?", [id]);
        console.log('Page deleted, affected rows:', result.affectedRows);
        return result;
    } catch (error) {
        console.error('SupprimerPage error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Récupérer toutes les pages publiques
 */
Page.pagesPubliques = async (connection = null) => {
    let localConnection;
    try {
        console.log('PagesPubliques started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        const [rows] = await localConnection.query(`
            SELECT id, titre, slug, type_page, meta_title
            FROM pages
            WHERE statut = 'publie'
            ORDER BY 
                CASE type_page
                    WHEN 'accueil' THEN 1
                    WHEN 'apropos' THEN 2
                    WHEN 'services' THEN 3
                    WHEN 'contact' THEN 4
                    ELSE 5
                END,
                titre ASC
        `);
        
        console.log('Pages publiques fetched:', rows.length);
        return rows;
    } catch (error) {
        console.error('PagesPubliques error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Récupérer les pages pour le menu
 */
Page.pagesMenu = async (connection = null) => {
    let localConnection;
    try {
        console.log('PagesMenu started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        const [rows] = await localConnection.query(`
            SELECT id, titre, slug, type_page
            FROM pages
            WHERE statut = 'publie' 
                AND type_page IN ('accueil', 'apropos', 'services', 'contact')
            ORDER BY 
                CASE type_page
                    WHEN 'accueil' THEN 1
                    WHEN 'apropos' THEN 2
                    WHEN 'services' THEN 3
                    WHEN 'contact' THEN 4
                END
        `);
        
        console.log('Pages menu fetched:', rows.length);
        return rows;
    } catch (error) {
        console.error('PagesMenu error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Récupérer les pages légales (mentions, CGU, etc)
 */
Page.pagesLegales = async (connection = null) => {
    let localConnection;
    try {
        console.log('PagesLegales started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        const [rows] = await localConnection.query(`
            SELECT id, titre, slug, type_page
            FROM pages
            WHERE statut = 'publie' 
                AND type_page IN ('mentions_legales', 'politique_confidentialite')
            ORDER BY titre ASC
        `);
        
        console.log('Pages légales fetched:', rows.length);
        return rows;
    } catch (error) {
        console.error('PagesLegales error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Mettre à jour le contenu d'une page
 */
Page.mettreAJourContenu = async (id, contenu, adminId, connection = null) => {
    let localConnection;
    try {
        console.log('MettreAJourContenu started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        const [result] = await localConnection.query(
            "UPDATE pages SET contenu = ?, admin_id = ?, date_modification = NOW() WHERE id = ?",
            [contenu, adminId, id]
        );
        
        console.log('Contenu mis à jour, affected rows:', result.affectedRows);
        return result.affectedRows > 0;
    } catch (error) {
        console.error('MettreAJourContenu error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Générer un slug à partir d'un titre
 */
Page.genererSlug = (titre) => {
    return titre
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '') // Supprimer les accents
        .replace(/[^a-z0-9]+/g, '-') // Remplacer les caractères spéciaux par des tirets
        .replace(/^-+|-+$/g, ''); // Supprimer les tirets au début et à la fin
};

/**
 * Vérifier l'unicité d'un slug
 */
Page.slugExiste = async (slug, excludeId = null, connection = null) => {
    let localConnection;
    try {
        console.log('SlugExiste started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        let query = "SELECT COUNT(*) as count FROM pages WHERE slug = ?";
        const params = [slug];
        
        if (excludeId) {
            query += " AND id != ?";
            params.push(excludeId);
        }
        
        const [result] = await localConnection.query(query, params);
        const exists = result[0].count > 0;
        
        console.log(`Slug '${slug}' exists:`, exists);
        return exists;
    } catch (error) {
        console.error('SlugExiste error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Dupliquer une page
 */
Page.dupliquerPage = async (id, nouveauTitre, adminId, connection = null) => {
    let localConnection;
    try {
        console.log('DupliquerPage started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        // Récupérer la page originale
        const [original] = await localConnection.query(
            "SELECT * FROM pages WHERE id = ?",
            [id]
        );
        
        if (original.length === 0) {
            throw new Error('Page originale non trouvée');
        }
        
        // Créer la copie
        const nouvellePage = {
            ...original[0],
            id: undefined,
            titre: nouveauTitre || `${original[0].titre} (Copie)`,
            slug: Page.genererSlug(nouveauTitre || `${original[0].titre} Copie`),
            statut: 'brouillon',
            admin_id: adminId,
            date_creation: undefined,
            date_modification: undefined
        };
        
        // S'assurer que le slug est unique
        let slugBase = nouvellePage.slug;
        let counter = 1;
        while (await Page.slugExiste(nouvellePage.slug, null, localConnection)) {
            nouvellePage.slug = `${slugBase}-${counter}`;
            counter++;
        }
        
        const [result] = await localConnection.query(
            "INSERT INTO pages SET ?",
            nouvellePage
        );
        
        console.log('Page dupliquée, nouvel ID:', result.insertId);
        return result.insertId;
    } catch (error) {
        console.error('DupliquerPage error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Statistiques des pages
 */
Page.getStatistiques = async (connection = null) => {
    let localConnection;
    try {
        console.log('GetStatistiques started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        const [stats] = await localConnection.query(`
            SELECT 
                COUNT(*) as total,
                SUM(CASE WHEN statut = 'publie' THEN 1 ELSE 0 END) as publiees,
                SUM(CASE WHEN statut = 'brouillon' THEN 1 ELSE 0 END) as brouillons,
                SUM(CASE WHEN type_page = 'accueil' THEN 1 ELSE 0 END) as pages_accueil,
                SUM(CASE WHEN type_page = 'apropos' THEN 1 ELSE 0 END) as pages_apropos,
                SUM(CASE WHEN type_page = 'services' THEN 1 ELSE 0 END) as pages_services,
                SUM(CASE WHEN type_page = 'contact' THEN 1 ELSE 0 END) as pages_contact,
                SUM(CASE WHEN type_page = 'autre' THEN 1 ELSE 0 END) as pages_autres
            FROM pages
        `);
        
        console.log('Statistiques pages:', stats[0]);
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

module.exports = Page;
