const sql = require('../config/database');

const Document = function(document) {
    this.id = document.id;
    this.titre = document.titre;
    this.description = document.description || null;
    this.type_document = document.type_document || 'autre';
    this.fichier_url = document.fichier_url;
    this.taille_fichier = document.taille_fichier || null;
    this.format_fichier = document.format_fichier || null;
    this.nb_telechargements = document.nb_telechargements || 0;
    this.acces_public = document.acces_public !== undefined ? document.acces_public : true;
    this.admin_id = document.admin_id || null;
};

Document.creerDocument = async (newDocument, connection = null) => {
    let localConnection;
    try {
        console.log('CreerDocument started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        // Extraire le format du fichier si non fourni
        if (!newDocument.format_fichier && newDocument.fichier_url) {
            const extension = newDocument.fichier_url.split('.').pop().toLowerCase();
            newDocument.format_fichier = extension;
        }
        
        console.log('Connection acquired, inserting document:', newDocument);
        const [result] = await localConnection.query("INSERT INTO documents SET ?", newDocument);
        console.log('Document inserted, ID:', result.insertId);
        return result.insertId;
    } catch (error) {
        console.error('CreerDocument error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

Document.tousLesDocuments = async (options = {}) => {
    let connection;
    try {
        console.log('TousLesDocuments started, acquiring connection');
        connection = await sql.getConnection();
        
        let query = `
            SELECT d.*, 
                   a.nom as admin_nom, 
                   a.prenom as admin_prenom
            FROM documents d
            LEFT JOIN administrateurs a ON d.admin_id = a.id
        `;
        
        const params = [];
        const conditions = [];
        
        // Filtres
        if (options.type_document) {
            conditions.push('d.type_document = ?');
            params.push(options.type_document);
        }
        
        if (options.acces_public !== undefined) {
            conditions.push('d.acces_public = ?');
            params.push(options.acces_public ? 1 : 0);
        }
        
        if (options.format_fichier) {
            conditions.push('d.format_fichier = ?');
            params.push(options.format_fichier);
        }
        
        if (options.admin_id) {
            conditions.push('d.admin_id = ?');
            params.push(options.admin_id);
        }
        
        // Recherche
        if (options.recherche) {
            conditions.push('(d.titre LIKE ? OR d.description LIKE ?)');
            const searchTerm = `%${options.recherche}%`;
            params.push(searchTerm, searchTerm);
        }
        
        // Ajouter les conditions WHERE
        if (conditions.length > 0) {
            query += ` WHERE ${conditions.join(' AND ')}`;
        }
        
        // Ordre de tri
        if (options.orderBy === 'telechargements') {
            query += ` ORDER BY d.nb_telechargements DESC`;
        } else if (options.orderBy === 'taille') {
            query += ` ORDER BY d.taille_fichier DESC`;
        } else {
            query += ` ORDER BY d.date_creation DESC`;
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
        
        console.log('Connection acquired, listing documents');
        const [rows] = await connection.query(query, params);
        console.log('Documents fetched:', rows.length);
        return rows;
    } catch (error) {
        console.error('TousLesDocuments error:', error.message, error.stack);
        throw error;
    } finally {
        if (connection) {
            console.log('Releasing connection');
            connection.release();
        }
    }
};

Document.parId = async (id, connection = null) => {
    let localConnection;
    try {
        console.log('ParId started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        console.log('Connection acquired, fetching document with ID:', id);
        const [rows] = await localConnection.query(`
            SELECT d.*, 
                   a.nom as admin_nom, 
                   a.prenom as admin_prenom
            FROM documents d
            LEFT JOIN administrateurs a ON d.admin_id = a.id
            WHERE d.id = ?
        `, [id]);
        console.log('Document fetched:', rows.length > 0 ? rows[0] : null);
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

Document.modifierDocument = async (id, document, connection = null) => {
    let localConnection;
    try {
        console.log('ModifierDocument started, acquiring connection');
        console.log('Données reçues:', { id, document });
        localConnection = connection || await sql.getConnection();
        
        // Construire l'objet de mise à jour
        const updateData = {};
        
        if (document.titre !== undefined) updateData.titre = document.titre;
        if (document.description !== undefined) updateData.description = document.description;
        if (document.type_document !== undefined) updateData.type_document = document.type_document;
        if (document.fichier_url !== undefined) {
            updateData.fichier_url = document.fichier_url;
            // Mettre à jour le format si le fichier change
            if (!document.format_fichier) {
                const extension = document.fichier_url.split('.').pop().toLowerCase();
                updateData.format_fichier = extension;
            }
        }
        if (document.taille_fichier !== undefined) updateData.taille_fichier = document.taille_fichier;
        if (document.format_fichier !== undefined) updateData.format_fichier = document.format_fichier;
        if (document.acces_public !== undefined) updateData.acces_public = document.acces_public;
        if (document.admin_id !== undefined) updateData.admin_id = document.admin_id;
        
        console.log('Connection acquired, updating document with ID:', id);
        console.log('Données à mettre à jour:', updateData);
        
        const [result] = await localConnection.query("UPDATE documents SET ? WHERE id = ?", [updateData, id]);
        console.log('Document updated, affected rows:', result.affectedRows);
        return result;
    } catch (error) {
        console.error('ModifierDocument error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

Document.supprimerDocument = async (id, connection = null) => {
    let localConnection;
    try {
        console.log('SupprimerDocument started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        console.log('Connection acquired, deleting document with ID:', id);
        const [result] = await localConnection.query("DELETE FROM documents WHERE id = ?", [id]);
        console.log('Document deleted, affected rows:', result.affectedRows);
        return result;
    } catch (error) {
        console.error('SupprimerDocument error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Incrémenter le compteur de téléchargements
 */
Document.incrementerTelechargements = async (id, connection = null) => {
    let localConnection;
    try {
        console.log('IncrementerTelechargements started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        const [result] = await localConnection.query(
            "UPDATE documents SET nb_telechargements = nb_telechargements + 1 WHERE id = ?",
            [id]
        );
        
        console.log('Téléchargements incrémentés, affected rows:', result.affectedRows);
        return result.affectedRows > 0;
    } catch (error) {
        console.error('IncrementerTelechargements error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Documents publics (pour les visiteurs)
 */
Document.documentsPublics = async (options = {}, connection = null) => {
    let localConnection;
    try {
        console.log('DocumentsPublics started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        let query = `
            SELECT id, titre, description, type_document, format_fichier, 
                   taille_fichier, nb_telechargements, date_creation
            FROM documents
            WHERE acces_public = true
        `;
        
        const params = [];
        
        // Filtrer par type si spécifié
        if (options.type_document) {
            query += ` AND type_document = ?`;
            params.push(options.type_document);
        }
        
        // Ordre de tri
        if (options.orderBy === 'populaire') {
            query += ` ORDER BY nb_telechargements DESC`;
        } else {
            query += ` ORDER BY date_creation DESC`;
        }
        
        // Limiter les résultats
        if (options.limit) {
            query += ` LIMIT ?`;
            params.push(parseInt(options.limit));
        }
        
        const [rows] = await localConnection.query(query, params);
        console.log('Documents publics fetched:', rows.length);
        return rows;
    } catch (error) {
        console.error('DocumentsPublics error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Documents les plus téléchargés
 */
Document.documentsPopulaires = async (limit = 5, connection = null) => {
    let localConnection;
    try {
        console.log('DocumentsPopulaires started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        const [rows] = await localConnection.query(`
            SELECT id, titre, type_document, format_fichier, nb_telechargements
            FROM documents
            WHERE acces_public = true AND nb_telechargements > 0
            ORDER BY nb_telechargements DESC
            LIMIT ?
        `, [limit]);
        
        console.log('Documents populaires fetched:', rows.length);
        return rows;
    } catch (error) {
        console.error('DocumentsPopulaires error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Documents récents
 */
Document.documentsRecents = async (limit = 5, connection = null) => {
    let localConnection;
    try {
        console.log('DocumentsRecents started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        const [rows] = await localConnection.query(`
            SELECT id, titre, description, type_document, format_fichier, 
                   DATE_FORMAT(date_creation, '%d/%m/%Y') as date_formatee
            FROM documents
            WHERE acces_public = true
            ORDER BY date_creation DESC
            LIMIT ?
        `, [limit]);
        
        console.log('Documents récents fetched:', rows.length);
        return rows;
    } catch (error) {
        console.error('DocumentsRecents error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Documents par type
 */
Document.documentsParType = async (typeDocument, connection = null) => {
    let localConnection;
    try {
        console.log('DocumentsParType started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        const [rows] = await localConnection.query(`
            SELECT id, titre, description, format_fichier, taille_fichier, nb_telechargements
            FROM documents
            WHERE type_document = ? AND acces_public = true
            ORDER BY date_creation DESC
        `, [typeDocument]);
        
        console.log(`Documents de type '${typeDocument}' fetched:`, rows.length);
        return rows;
    } catch (error) {
        console.error('DocumentsParType error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Changer l'accès public d'un document
 */
Document.changerAccesPublic = async (id, accesPublic, connection = null) => {
    let localConnection;
    try {
        console.log('ChangerAccesPublic started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        const [result] = await localConnection.query(
            "UPDATE documents SET acces_public = ? WHERE id = ?",
            [accesPublic ? 1 : 0, id]
        );
        
        console.log(`Accès public changé à '${accesPublic}', affected rows:`, result.affectedRows);
        return result.affectedRows > 0;
    } catch (error) {
        console.error('ChangerAccesPublic error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Statistiques des documents
 */
Document.getStatistiques = async (connection = null) => {
    let localConnection;
    try {
        console.log('GetStatistiques started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        const [stats] = await localConnection.query(`
            SELECT 
                COUNT(*) as total,
                SUM(CASE WHEN acces_public = true THEN 1 ELSE 0 END) as publics,
                SUM(CASE WHEN acces_public = false THEN 1 ELSE 0 END) as prives,
                SUM(nb_telechargements) as total_telechargements,
                AVG(nb_telechargements) as moyenne_telechargements,
                SUM(taille_fichier) as taille_totale,
                COUNT(DISTINCT type_document) as types_differents,
                COUNT(DISTINCT format_fichier) as formats_differents
            FROM documents
        `);
        
        // Récupérer aussi les stats par type
        const [parType] = await localConnection.query(`
            SELECT type_document, COUNT(*) as nombre, SUM(nb_telechargements) as telechargements
            FROM documents
            GROUP BY type_document
            ORDER BY nombre DESC
        `);
        
        stats[0].par_type = parType;
        
        console.log('Statistiques documents:', stats[0]);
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

/**
 * Formater la taille du fichier
 */
Document.formatTaille = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

/**
 * Documents associés (même type ou format)
 */
Document.documentsAssocies = async (documentId, limit = 3, connection = null) => {
    let localConnection;
    try {
        console.log('DocumentsAssocies started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        // Récupérer le document actuel
        const [current] = await localConnection.query(
            "SELECT type_document, format_fichier FROM documents WHERE id = ?",
            [documentId]
        );
        
        if (current.length === 0) {
            return [];
        }
        
        const [rows] = await localConnection.query(`
            SELECT id, titre, type_document, format_fichier, nb_telechargements
            FROM documents
            WHERE acces_public = true 
                AND id != ?
                AND (type_document = ? OR format_fichier = ?)
            ORDER BY nb_telechargements DESC, date_creation DESC
            LIMIT ?
        `, [documentId, current[0].type_document, current[0].format_fichier, limit]);
        
        console.log('Documents associés fetched:', rows.length);
        return rows;
    } catch (error) {
        console.error('DocumentsAssocies error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

module.exports = Document;
