const sql = require('../config/database');

const Partenaire = function(partenaire) {
    this.id = partenaire.id;
    this.nom = partenaire.nom;
    this.logo = partenaire.logo || null;
    this.site_web = partenaire.site_web || null;
    this.description = partenaire.description || null;
    this.type_partenaire = partenaire.type_partenaire || 'autre';
    this.ordre_affichage = partenaire.ordre_affichage || 0;
    this.statut = partenaire.statut || 'actif';
};

Partenaire.creerPartenaire = async (newPartenaire, connection = null) => {
    let localConnection;
    try {
        console.log('CreerPartenaire started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        console.log('Connection acquired, inserting partenaire:', newPartenaire);
        const [result] = await localConnection.query("INSERT INTO partenaires SET ?", newPartenaire);
        console.log('Partenaire inserted, ID:', result.insertId);
        return result.insertId;
    } catch (error) {
        console.error('CreerPartenaire error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

Partenaire.tousLesPartenaires = async (options = {}) => {
    let connection;
    try {
        console.log('TousLesPartenaires started, acquiring connection');
        connection = await sql.getConnection();
        
        let query = `
            SELECT *
            FROM partenaires
        `;
        
        const params = [];
        const conditions = [];
        
        // Filtres
        if (options.statut) {
            conditions.push('statut = ?');
            params.push(options.statut);
        }
        
        if (options.type_partenaire) {
            conditions.push('type_partenaire = ?');
            params.push(options.type_partenaire);
        }
        
        // Ajouter les conditions WHERE
        if (conditions.length > 0) {
            query += ` WHERE ${conditions.join(' AND ')}`;
        }
        
        // Ordre de tri
        query += ` ORDER BY ordre_affichage ASC, nom ASC`;
        
        // Pagination
        if (options.limit) {
            query += ` LIMIT ?`;
            params.push(parseInt(options.limit));
            
            if (options.offset) {
                query += ` OFFSET ?`;
                params.push(parseInt(options.offset));
            }
        }
        
        console.log('Connection acquired, listing partenaires');
        const [rows] = await connection.query(query, params);
        console.log('Partenaires fetched:', rows.length);
        return rows;
    } catch (error) {
        console.error('TousLesPartenaires error:', error.message, error.stack);
        throw error;
    } finally {
        if (connection) {
            console.log('Releasing connection');
            connection.release();
        }
    }
};

Partenaire.parId = async (id, connection = null) => {
    let localConnection;
    try {
        console.log('ParId started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        console.log('Connection acquired, fetching partenaire with ID:', id);
        const [rows] = await localConnection.query(`
            SELECT *
            FROM partenaires 
            WHERE id = ?
        `, [id]);
        console.log('Partenaire fetched:', rows.length > 0 ? rows[0] : null);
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

Partenaire.modifierPartenaire = async (id, partenaire, connection = null) => {
    let localConnection;
    try {
        console.log('ModifierPartenaire started, acquiring connection');
        console.log('Données reçues:', { id, partenaire });
        localConnection = connection || await sql.getConnection();
        
        // Construire l'objet de mise à jour
        const updateData = {};
        
        if (partenaire.nom !== undefined) updateData.nom = partenaire.nom;
        if (partenaire.logo !== undefined) updateData.logo = partenaire.logo;
        if (partenaire.site_web !== undefined) updateData.site_web = partenaire.site_web;
        if (partenaire.description !== undefined) updateData.description = partenaire.description;
        if (partenaire.type_partenaire !== undefined) updateData.type_partenaire = partenaire.type_partenaire;
        if (partenaire.ordre_affichage !== undefined) updateData.ordre_affichage = partenaire.ordre_affichage;
        if (partenaire.statut !== undefined) updateData.statut = partenaire.statut;
        
        console.log('Connection acquired, updating partenaire with ID:', id);
        console.log('Données à mettre à jour:', updateData);
        
        const [result] = await localConnection.query("UPDATE partenaires SET ? WHERE id = ?", [updateData, id]);
        console.log('Partenaire updated, affected rows:', result.affectedRows);
        return result;
    } catch (error) {
        console.error('ModifierPartenaire error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

Partenaire.supprimerPartenaire = async (id, connection = null) => {
    let localConnection;
    try {
        console.log('SupprimerPartenaire started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        console.log('Connection acquired, deleting partenaire with ID:', id);
        const [result] = await localConnection.query("DELETE FROM partenaires WHERE id = ?", [id]);
        console.log('Partenaire deleted, affected rows:', result.affectedRows);
        return result;
    } catch (error) {
        console.error('SupprimerPartenaire error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Partenaires actifs pour affichage public
 */
Partenaire.partenairesActifs = async (options = {}, connection = null) => {
    let localConnection;
    try {
        console.log('PartenairesActifs started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        let query = `
            SELECT nom, logo, site_web, description, type_partenaire
            FROM partenaires
            WHERE statut = 'actif'
        `;
        
        const params = [];
        
        // Filtrer par type si spécifié
        if (options.type_partenaire) {
            query += ` AND type_partenaire = ?`;
            params.push(options.type_partenaire);
        }
        
        // Ordre d'affichage
        query += ` ORDER BY ordre_affichage ASC, nom ASC`;
        
        // Limiter les résultats
        if (options.limit) {
            query += ` LIMIT ?`;
            params.push(parseInt(options.limit));
        }
        
        const [rows] = await localConnection.query(query, params);
        console.log('Partenaires actifs fetched:', rows.length);
        return rows;
    } catch (error) {
        console.error('PartenairesActifs error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Partenaires par type
 */
Partenaire.partenairesParType = async (typePartenaire, connection = null) => {
    let localConnection;
    try {
        console.log('PartenairesParType started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        const [rows] = await localConnection.query(`
            SELECT nom, logo, site_web, description
            FROM partenaires
            WHERE type_partenaire = ? AND statut = 'actif'
            ORDER BY ordre_affichage ASC, nom ASC
        `, [typePartenaire]);
        
        console.log(`Partenaires de type '${typePartenaire}' fetched:`, rows.length);
        return rows;
    } catch (error) {
        console.error('PartenairesParType error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Réorganiser l'ordre des partenaires
 */
Partenaire.reordonnerPartenaires = async (ordrePartenaires, connection = null) => {
    let localConnection;
    try {
        console.log('ReordonnerPartenaires started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        // Démarrer une transaction
        await localConnection.beginTransaction();
        
        try {
            // ordrePartenaires est un tableau d'objets {id: partenaireId, ordre: nouvelOrdre}
            for (const item of ordrePartenaires) {
                await localConnection.query(
                    "UPDATE partenaires SET ordre_affichage = ? WHERE id = ?",
                    [item.ordre, item.id]
                );
            }
            
            await localConnection.commit();
            console.log('Partenaires reordonnés avec succès');
            return true;
        } catch (error) {
            await localConnection.rollback();
            throw error;
        }
    } catch (error) {
        console.error('ReordonnerPartenaires error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Changer le statut
 */
Partenaire.changerStatut = async (id, nouveauStatut, connection = null) => {
    let localConnection;
    try {
        console.log('ChangerStatut started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        const [result] = await localConnection.query(
            "UPDATE partenaires SET statut = ? WHERE id = ?",
            [nouveauStatut, id]
        );
        
        console.log(`Statut changé à '${nouveauStatut}', affected rows:`, result.affectedRows);
        return result.affectedRows > 0;
    } catch (error) {
        console.error('ChangerStatut error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Basculer le statut (actif/inactif)
 */
Partenaire.toggleStatut = async (id, connection = null) => {
    let localConnection;
    try {
        console.log('ToggleStatut started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        const [result] = await localConnection.query(
            "UPDATE partenaires SET statut = CASE WHEN statut = 'actif' THEN 'inactif' ELSE 'actif' END WHERE id = ?",
            [id]
        );
        
        console.log('Statut basculé, affected rows:', result.affectedRows);
        return result.affectedRows > 0;
    } catch (error) {
        console.error('ToggleStatut error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Partenaires avec logo
 */
Partenaire.partenairesAvecLogo = async (limit = null, connection = null) => {
    let localConnection;
    try {
        console.log('PartenairesAvecLogo started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        let query = `
            SELECT nom, logo, site_web, type_partenaire
            FROM partenaires
            WHERE statut = 'actif' AND logo IS NOT NULL AND logo != ''
            ORDER BY ordre_affichage ASC, nom ASC
        `;
        
        const params = [];
        if (limit) {
            query += ` LIMIT ?`;
            params.push(parseInt(limit));
        }
        
        const [rows] = await localConnection.query(query, params);
        console.log('Partenaires avec logo fetched:', rows.length);
        return rows;
    } catch (error) {
        console.error('PartenairesAvecLogo error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Statistiques par type
 */
Partenaire.statistiquesParType = async (connection = null) => {
    let localConnection;
    try {
        console.log('StatistiquesParType started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        const [rows] = await localConnection.query(`
            SELECT type_partenaire, 
                   COUNT(*) as nombre,
                   SUM(CASE WHEN statut = 'actif' THEN 1 ELSE 0 END) as actifs
            FROM partenaires
            GROUP BY type_partenaire
            ORDER BY nombre DESC
        `);
        
        console.log('Statistiques par type:', rows);
        return rows;
    } catch (error) {
        console.error('StatistiquesParType error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Vérifier si un partenaire existe déjà
 */
Partenaire.partenaireExiste = async (nom, excludeId = null, connection = null) => {
    let localConnection;
    try {
        console.log('PartenaireExiste started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        let query = "SELECT COUNT(*) as count FROM partenaires WHERE nom = ?";
        const params = [nom];
        
        if (excludeId) {
            query += " AND id != ?";
            params.push(excludeId);
        }
        
        const [result] = await localConnection.query(query, params);
        const exists = result[0].count > 0;
        
        console.log(`Partenaire '${nom}' exists:`, exists);
        return exists;
    } catch (error) {
        console.error('PartenaireExiste error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Partenaires récents
 */
Partenaire.partenairesRecents = async (limit = 5, connection = null) => {
    let localConnection;
    try {
        console.log('PartenairesRecents started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        const [rows] = await localConnection.query(`
            SELECT nom, type_partenaire, statut,
                   DATE_FORMAT(date_creation, '%d/%m/%Y') as date_formatee
            FROM partenaires
            ORDER BY date_creation DESC
            LIMIT ?
        `, [limit]);
        
        console.log('Partenaires récents fetched:', rows.length);
        return rows;
    } catch (error) {
        console.error('PartenairesRecents error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Statistiques globales
 */
Partenaire.getStatistiques = async (connection = null) => {
    let localConnection;
    try {
        console.log('GetStatistiques started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        const [stats] = await localConnection.query(`
            SELECT 
                COUNT(*) as total,
                SUM(CASE WHEN statut = 'actif' THEN 1 ELSE 0 END) as actifs,
                SUM(CASE WHEN statut = 'inactif' THEN 1 ELSE 0 END) as inactifs,
                SUM(CASE WHEN logo IS NOT NULL AND logo != '' THEN 1 ELSE 0 END) as avec_logo,
                SUM(CASE WHEN site_web IS NOT NULL AND site_web != '' THEN 1 ELSE 0 END) as avec_site,
                COUNT(DISTINCT type_partenaire) as types_differents
            FROM partenaires
        `);
        
        console.log('Statistiques partenaires:', stats[0]);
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
 * Dupliquer un partenaire
 */
Partenaire.dupliquerPartenaire = async (id, nouveauNom = null, connection = null) => {
    let localConnection;
    try {
        console.log('DupliquerPartenaire started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        // Récupérer le partenaire original
        const [original] = await localConnection.query(
            "SELECT * FROM partenaires WHERE id = ?",
            [id]
        );
        
        if (original.length === 0) {
            throw new Error('Partenaire original non trouvé');
        }
        
        // Créer la copie
        const nouveauPartenaire = {
            ...original[0],
            id: undefined,
            nom: nouveauNom || `${original[0].nom} (Copie)`,
            statut: 'inactif', // Désactivé par défaut
            date_creation: undefined,
            date_modification: undefined
        };
        
        const [result] = await localConnection.query(
            "INSERT INTO partenaires SET ?",
            nouveauPartenaire
        );
        
        console.log('Partenaire dupliqué, nouvel ID:', result.insertId);
        return result.insertId;
    } catch (error) {
        console.error('DupliquerPartenaire error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

module.exports = Partenaire;
