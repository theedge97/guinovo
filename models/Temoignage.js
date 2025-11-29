const sql = require('../config/database');

const Temoignage = function(temoignage) {
    this.id = temoignage.id;
    this.nom_client = temoignage.nom_client;
    this.entreprise = temoignage.entreprise || null;
    this.poste = temoignage.poste || null;
    this.photo = temoignage.photo || null;
    this.temoignage = temoignage.temoignage;
    this.note = temoignage.note || null;
    this.afficher_accueil = temoignage.afficher_accueil || false;
    this.statut = temoignage.statut || 'actif';
    this.ordre_affichage = temoignage.ordre_affichage || 0;
};

Temoignage.creerTemoignage = async (newTemoignage, connection = null) => {
    let localConnection;
    try {
        console.log('CreerTemoignage started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        // Valider la note si fournie
        if (newTemoignage.note && (newTemoignage.note < 1 || newTemoignage.note > 5)) {
            throw new Error('La note doit être entre 1 et 5');
        }
        
        console.log('Connection acquired, inserting temoignage:', newTemoignage);
        const [result] = await localConnection.query("INSERT INTO temoignages SET ?", newTemoignage);
        console.log('Temoignage inserted, ID:', result.insertId);
        return result.insertId;
    } catch (error) {
        console.error('CreerTemoignage error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

Temoignage.tousLesTemoignages = async (options = {}) => {
    let connection;
    try {
        console.log('TousLesTemoignages started, acquiring connection');
        connection = await sql.getConnection();
        
        let query = `
            SELECT *
            FROM temoignages
        `;
        
        const params = [];
        const conditions = [];
        
        // Filtres
        if (options.statut) {
            conditions.push('statut = ?');
            params.push(options.statut);
        }
        
        if (options.afficher_accueil !== undefined) {
            conditions.push('afficher_accueil = ?');
            params.push(options.afficher_accueil ? 1 : 0);
        }
        
        if (options.note_min) {
            conditions.push('note >= ?');
            params.push(options.note_min);
        }
        
        // Ajouter les conditions WHERE
        if (conditions.length > 0) {
            query += ` WHERE ${conditions.join(' AND ')}`;
        }
        
        // Ordre de tri
        query += ` ORDER BY ordre_affichage ASC, date_creation DESC`;
        
        // Pagination
        if (options.limit) {
            query += ` LIMIT ?`;
            params.push(parseInt(options.limit));
            
            if (options.offset) {
                query += ` OFFSET ?`;
                params.push(parseInt(options.offset));
            }
        }
        
        console.log('Connection acquired, listing temoignages');
        const [rows] = await connection.query(query, params);
        console.log('Temoignages fetched:', rows.length);
        return rows;
    } catch (error) {
        console.error('TousLesTemoignages error:', error.message, error.stack);
        throw error;
    } finally {
        if (connection) {
            console.log('Releasing connection');
            connection.release();
        }
    }
};

Temoignage.parId = async (id, connection = null) => {
    let localConnection;
    try {
        console.log('ParId started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        console.log('Connection acquired, fetching temoignage with ID:', id);
        const [rows] = await localConnection.query(`
            SELECT *
            FROM temoignages 
            WHERE id = ?
        `, [id]);
        console.log('Temoignage fetched:', rows.length > 0 ? rows[0] : null);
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

Temoignage.modifierTemoignage = async (id, temoignage, connection = null) => {
    let localConnection;
    try {
        console.log('ModifierTemoignage started, acquiring connection');
        console.log('Données reçues:', { id, temoignage });
        localConnection = connection || await sql.getConnection();
        
        // Construire l'objet de mise à jour
        const updateData = {};
        
        if (temoignage.nom_client !== undefined) updateData.nom_client = temoignage.nom_client;
        if (temoignage.entreprise !== undefined) updateData.entreprise = temoignage.entreprise;
        if (temoignage.poste !== undefined) updateData.poste = temoignage.poste;
        if (temoignage.photo !== undefined) updateData.photo = temoignage.photo;
        if (temoignage.temoignage !== undefined) updateData.temoignage = temoignage.temoignage;
        if (temoignage.note !== undefined) {
            if (temoignage.note < 1 || temoignage.note > 5) {
                throw new Error('La note doit être entre 1 et 5');
            }
            updateData.note = temoignage.note;
        }
        if (temoignage.afficher_accueil !== undefined) updateData.afficher_accueil = temoignage.afficher_accueil;
        if (temoignage.statut !== undefined) updateData.statut = temoignage.statut;
        if (temoignage.ordre_affichage !== undefined) updateData.ordre_affichage = temoignage.ordre_affichage;
        
        console.log('Connection acquired, updating temoignage with ID:', id);
        console.log('Données à mettre à jour:', updateData);
        
        const [result] = await localConnection.query("UPDATE temoignages SET ? WHERE id = ?", [updateData, id]);
        console.log('Temoignage updated, affected rows:', result.affectedRows);
        return result;
    } catch (error) {
        console.error('ModifierTemoignage error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

Temoignage.supprimerTemoignage = async (id, connection = null) => {
    let localConnection;
    try {
        console.log('SupprimerTemoignage started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        console.log('Connection acquired, deleting temoignage with ID:', id);
        const [result] = await localConnection.query("DELETE FROM temoignages WHERE id = ?", [id]);
        console.log('Temoignage deleted, affected rows:', result.affectedRows);
        return result;
    } catch (error) {
        console.error('SupprimerTemoignage error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Témoignages pour l'accueil
 */
Temoignage.temoignagesAccueil = async (limit = 3, connection = null) => {
    let localConnection;
    try {
        console.log('TemoignagesAccueil started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        const [rows] = await localConnection.query(`
            SELECT nom_client, entreprise, poste, photo, temoignage, note
            FROM temoignages
            WHERE statut = 'actif' AND afficher_accueil = true
            ORDER BY ordre_affichage ASC, note DESC, date_creation DESC
            LIMIT ?
        `, [limit]);
        
        console.log('Temoignages accueil fetched:', rows.length);
        return rows;
    } catch (error) {
        console.error('TemoignagesAccueil error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Témoignages publics
 */
Temoignage.temoignagesPublics = async (options = {}, connection = null) => {
    let localConnection;
    try {
        console.log('TemoignagesPublics started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        let query = `
            SELECT nom_client, entreprise, poste, photo, temoignage, note, date_creation
            FROM temoignages
            WHERE statut = 'actif'
        `;
        
        const params = [];
        
        // Filtrer par note minimum
        if (options.note_min) {
            query += ` AND note >= ?`;
            params.push(options.note_min);
        }
        
        // Ordre de tri
        query += ` ORDER BY ordre_affichage ASC, note DESC, date_creation DESC`;
        
        // Limiter les résultats
        if (options.limit) {
            query += ` LIMIT ?`;
            params.push(parseInt(options.limit));
            
            if (options.offset) {
                query += ` OFFSET ?`;
                params.push(parseInt(options.offset));
            }
        }
        
        const [rows] = await localConnection.query(query, params);
        console.log('Temoignages publics fetched:', rows.length);
        return rows;
    } catch (error) {
        console.error('TemoignagesPublics error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Réorganiser l'ordre des témoignages
 */
Temoignage.reordonnerTemoignages = async (ordreTemoignages, connection = null) => {
    let localConnection;
    try {
        console.log('ReordonnerTemoignages started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        // Démarrer une transaction
        await localConnection.beginTransaction();
        
        try {
            // ordreTemoignages est un tableau d'objets {id: temoignageId, ordre: nouvelOrdre}
            for (const item of ordreTemoignages) {
                await localConnection.query(
                    "UPDATE temoignages SET ordre_affichage = ? WHERE id = ?",
                    [item.ordre, item.id]
                );
            }
            
            await localConnection.commit();
            console.log('Temoignages reordonnés avec succès');
            return true;
        } catch (error) {
            await localConnection.rollback();
            throw error;
        }
    } catch (error) {
        console.error('ReordonnerTemoignages error:', error.message, error.stack);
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
Temoignage.changerStatut = async (id, nouveauStatut, connection = null) => {
    let localConnection;
    try {
        console.log('ChangerStatut started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        const [result] = await localConnection.query(
            "UPDATE temoignages SET statut = ? WHERE id = ?",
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
 * Basculer l'affichage accueil
 */
Temoignage.toggleAccueil = async (id, connection = null) => {
    let localConnection;
    try {
        console.log('ToggleAccueil started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        const [result] = await localConnection.query(
            "UPDATE temoignages SET afficher_accueil = NOT afficher_accueil WHERE id = ?",
            [id]
        );
        
        console.log('Affichage accueil basculé, affected rows:', result.affectedRows);
        return result.affectedRows > 0;
    } catch (error) {
        console.error('ToggleAccueil error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Témoignages par note
 */
Temoignage.temoignagesParNote = async (note, connection = null) => {
    let localConnection;
    try {
        console.log('TemoignagesParNote started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        const [rows] = await localConnection.query(`
            SELECT nom_client, entreprise, poste, temoignage
            FROM temoignages
            WHERE statut = 'actif' AND note = ?
            ORDER BY date_creation DESC
        `, [note]);
        
        console.log(`Temoignages avec note ${note} fetched:`, rows.length);
        return rows;
    } catch (error) {
        console.error('TemoignagesParNote error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Note moyenne
 */
Temoignage.noteMoyenne = async (connection = null) => {
    let localConnection;
    try {
        console.log('NoteMoyenne started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        const [result] = await localConnection.query(`
            SELECT 
                AVG(note) as moyenne,
                COUNT(*) as nombre_avis
            FROM temoignages
            WHERE statut = 'actif' AND note IS NOT NULL
        `);
        
        const moyenne = parseFloat(result[0].moyenne) || 0;
        const nombreAvis = result[0].nombre_avis || 0;
        
        console.log(`Note moyenne: ${moyenne.toFixed(1)} sur ${nombreAvis} avis`);
        return {
            moyenne: moyenne.toFixed(1),
            nombre_avis: nombreAvis
        };
    } catch (error) {
        console.error('NoteMoyenne error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Distribution des notes
 */
Temoignage.distributionNotes = async (connection = null) => {
    let localConnection;
    try {
        console.log('DistributionNotes started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        const [rows] = await localConnection.query(`
            SELECT note, COUNT(*) as nombre
            FROM temoignages
            WHERE statut = 'actif' AND note IS NOT NULL
            GROUP BY note
            ORDER BY note DESC
        `);
        
        console.log('Distribution des notes:', rows);
        return rows;
    } catch (error) {
        console.error('DistributionNotes error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Témoignages récents
 */
Temoignage.temoignagesRecents = async (limit = 5, connection = null) => {
    let localConnection;
    try {
        console.log('TemoignagesRecents started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        const [rows] = await localConnection.query(`
            SELECT nom_client, entreprise, note, 
                   LEFT(temoignage, 100) as extrait,
                   DATE_FORMAT(date_creation, '%d/%m/%Y') as date_formatee
            FROM temoignages
            WHERE statut = 'actif'
            ORDER BY date_creation DESC
            LIMIT ?
        `, [limit]);
        
        console.log('Temoignages récents fetched:', rows.length);
        return rows;
    } catch (error) {
        console.error('TemoignagesRecents error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Statistiques
 */
Temoignage.getStatistiques = async (connection = null) => {
    let localConnection;
    try {
        console.log('GetStatistiques started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        const [stats] = await localConnection.query(`
            SELECT 
                COUNT(*) as total,
                SUM(CASE WHEN statut = 'actif' THEN 1 ELSE 0 END) as actifs,
                SUM(CASE WHEN statut = 'inactif' THEN 1 ELSE 0 END) as inactifs,
                SUM(CASE WHEN afficher_accueil = true THEN 1 ELSE 0 END) as sur_accueil,
                AVG(CASE WHEN note IS NOT NULL THEN note END) as note_moyenne,
                SUM(CASE WHEN note = 5 THEN 1 ELSE 0 END) as cinq_etoiles,
                SUM(CASE WHEN note = 4 THEN 1 ELSE 0 END) as quatre_etoiles,
                SUM(CASE WHEN note = 3 THEN 1 ELSE 0 END) as trois_etoiles,
                SUM(CASE WHEN note <= 2 AND note IS NOT NULL THEN 1 ELSE 0 END) as deux_etoiles_moins
            FROM temoignages
        `);
        
        console.log('Statistiques temoignages:', stats[0]);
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

module.exports = Temoignage;
