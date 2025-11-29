const sql = require('../config/database');

const DemandeDevis = function(devis) {
    this.id = devis.id;
    this.reference = devis.reference;
    // Informations client
    this.nom_complet = devis.nom_complet;
    this.email = devis.email;
    this.telephone = devis.telephone;
    this.entreprise = devis.entreprise || null;
    this.poste = devis.poste || null;
    // Informations projet
    this.type_solution = devis.type_solution;
    this.description_projet = devis.description_projet;
    this.budget_range = devis.budget_range || null;
    this.delai_souhaite = devis.delai_souhaite || null;
    this.localisation = devis.localisation || null;
    // Suivi
    this.statut = devis.statut || 'nouveau';
    this.priorite = devis.priorite || 'normale';
    this.admin_assigne = devis.admin_assigne || null;
    this.notes_internes = devis.notes_internes || null;
    this.date_reponse = devis.date_reponse || null;
    // Métadonnées
    this.ip_address = devis.ip_address || null;
    this.user_agent = devis.user_agent || null;
    this.source = devis.source || null;
};

DemandeDevis.creerDemande = async (newDemande, connection = null) => {
    let localConnection;
    try {
        console.log('CreerDemande started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        // La référence sera générée automatiquement par le trigger
        console.log('Connection acquired, inserting demande devis:', {
            ...newDemande, 
            description_projet: newDemande.description_projet ? '...' : null
        });
        
        const [result] = await localConnection.query("INSERT INTO demandes_devis SET ?", newDemande);
        console.log('Demande devis inserted, ID:', result.insertId);
        
        // Récupérer la demande avec la référence générée
        const [rows] = await localConnection.query(
            "SELECT reference FROM demandes_devis WHERE id = ?",
            [result.insertId]
        );
        
        console.log('Reference générée:', rows[0].reference);
        return { id: result.insertId, reference: rows[0].reference };
    } catch (error) {
        console.error('CreerDemande error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

DemandeDevis.toutesLesDemandes = async (options = {}) => {
    let connection;
    try {
        console.log('ToutesLesDemandes started, acquiring connection');
        connection = await sql.getConnection();
        
        let query = `
            SELECT d.*, 
                   a.nom as admin_nom, 
                   a.prenom as admin_prenom
            FROM demandes_devis d
            LEFT JOIN administrateurs a ON d.admin_assigne = a.id
        `;
        
        const params = [];
        const conditions = [];
        
        // Filtres
        if (options.statut) {
            conditions.push('d.statut = ?');
            params.push(options.statut);
        }
        
        if (options.priorite) {
            conditions.push('d.priorite = ?');
            params.push(options.priorite);
        }
        
        if (options.type_solution) {
            conditions.push('d.type_solution = ?');
            params.push(options.type_solution);
        }
        
        if (options.admin_assigne) {
            conditions.push('d.admin_assigne = ?');
            params.push(options.admin_assigne);
        }
        
        if (options.date_debut) {
            conditions.push('DATE(d.date_creation) >= ?');
            params.push(options.date_debut);
        }
        
        if (options.date_fin) {
            conditions.push('DATE(d.date_creation) <= ?');
            params.push(options.date_fin);
        }
        
        // Recherche par email ou entreprise
        if (options.recherche) {
            conditions.push('(d.email LIKE ? OR d.entreprise LIKE ? OR d.nom_complet LIKE ?)');
            const searchTerm = `%${options.recherche}%`;
            params.push(searchTerm, searchTerm, searchTerm);
        }
        
        // Ajouter les conditions WHERE
        if (conditions.length > 0) {
            query += ` WHERE ${conditions.join(' AND ')}`;
        }
        
        // Ordre de tri
        let orderBy = 'd.date_creation DESC';
        if (options.orderBy === 'priorite') {
            orderBy = "FIELD(d.priorite, 'urgente', 'haute', 'normale', 'basse'), d.date_creation DESC";
        } else if (options.orderBy === 'statut') {
            orderBy = "FIELD(d.statut, 'nouveau', 'en_cours', 'traite'), d.date_creation DESC";
        }
        query += ` ORDER BY ${orderBy}`;
        
        // Pagination
        if (options.limit) {
            query += ` LIMIT ?`;
            params.push(parseInt(options.limit));
            
            if (options.offset) {
                query += ` OFFSET ?`;
                params.push(parseInt(options.offset));
            }
        }
        
        console.log('Connection acquired, listing demandes devis');
        const [rows] = await connection.query(query, params);
        console.log('Demandes devis fetched:', rows.length);
        return rows;
    } catch (error) {
        console.error('ToutesLesDemandes error:', error.message, error.stack);
        throw error;
    } finally {
        if (connection) {
            console.log('Releasing connection');
            connection.release();
        }
    }
};

DemandeDevis.parId = async (id, connection = null) => {
    let localConnection;
    try {
        console.log('ParId started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        console.log('Connection acquired, fetching demande devis with ID:', id);
        const [rows] = await localConnection.query(`
            SELECT d.*, 
                   a.nom as admin_nom, 
                   a.prenom as admin_prenom,
                   a.email as admin_email
            FROM demandes_devis d
            LEFT JOIN administrateurs a ON d.admin_assigne = a.id
            WHERE d.id = ?
        `, [id]);
        console.log('Demande devis fetched:', rows.length > 0 ? rows[0] : null);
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

DemandeDevis.parReference = async (reference, connection = null) => {
    let localConnection;
    try {
        console.log('ParReference started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        console.log('Connection acquired, fetching demande devis with reference:', reference);
        const [rows] = await localConnection.query(`
            SELECT d.*, 
                   a.nom as admin_nom, 
                   a.prenom as admin_prenom,
                   a.email as admin_email
            FROM demandes_devis d
            LEFT JOIN administrateurs a ON d.admin_assigne = a.id
            WHERE d.reference = ?
        `, [reference]);
        console.log('Demande devis fetched:', rows.length > 0 ? rows[0] : null);
        return rows[0] || null;
    } catch (error) {
        console.error('ParReference error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

DemandeDevis.modifierDemande = async (id, demande, connection = null) => {
    let localConnection;
    try {
        console.log('ModifierDemande started, acquiring connection');
        console.log('Données reçues:', { id, demande });
        localConnection = connection || await sql.getConnection();
        
        // Construire l'objet de mise à jour
        const updateData = {};
        
        // Informations client (généralement non modifiables après création)
        if (demande.nom_complet !== undefined) updateData.nom_complet = demande.nom_complet;
        if (demande.email !== undefined) updateData.email = demande.email;
        if (demande.telephone !== undefined) updateData.telephone = demande.telephone;
        if (demande.entreprise !== undefined) updateData.entreprise = demande.entreprise;
        if (demande.poste !== undefined) updateData.poste = demande.poste;
        
        // Informations projet
        if (demande.type_solution !== undefined) updateData.type_solution = demande.type_solution;
        if (demande.description_projet !== undefined) updateData.description_projet = demande.description_projet;
        if (demande.budget_range !== undefined) updateData.budget_range = demande.budget_range;
        if (demande.delai_souhaite !== undefined) updateData.delai_souhaite = demande.delai_souhaite;
        if (demande.localisation !== undefined) updateData.localisation = demande.localisation;
        
        // Suivi (principalement modifiable par admin)
        if (demande.statut !== undefined) updateData.statut = demande.statut;
        if (demande.priorite !== undefined) updateData.priorite = demande.priorite;
        if (demande.admin_assigne !== undefined) updateData.admin_assigne = demande.admin_assigne;
        if (demande.notes_internes !== undefined) updateData.notes_internes = demande.notes_internes;
        if (demande.date_reponse !== undefined) updateData.date_reponse = demande.date_reponse;
        
        console.log('Connection acquired, updating demande devis with ID:', id);
        console.log('Données à mettre à jour:', updateData);
        
        const [result] = await localConnection.query("UPDATE demandes_devis SET ? WHERE id = ?", [updateData, id]);
        console.log('Demande devis updated, affected rows:', result.affectedRows);
        return result;
    } catch (error) {
        console.error('ModifierDemande error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

DemandeDevis.supprimerDemande = async (id, connection = null) => {
    let localConnection;
    try {
        console.log('SupprimerDemande started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        console.log('Connection acquired, deleting demande devis with ID:', id);
        const [result] = await localConnection.query("DELETE FROM demandes_devis WHERE id = ?", [id]);
        console.log('Demande devis deleted, affected rows:', result.affectedRows);
        return result;
    } catch (error) {
        console.error('SupprimerDemande error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Marquer une demande comme lue (passer de 'nouveau' à 'en_cours')
 */
DemandeDevis.marquerCommeLue = async (id, adminId, connection = null) => {
    let localConnection;
    try {
        console.log('MarquerCommeLue started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        const [result] = await localConnection.query(
            "UPDATE demandes_devis SET statut = 'en_cours', admin_assigne = ? WHERE id = ? AND statut = 'nouveau'",
            [adminId, id]
        );
        
        console.log('Demande marquée comme lue, affected rows:', result.affectedRows);
        return result.affectedRows > 0;
    } catch (error) {
        console.error('MarquerCommeLue error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Assigner une demande à un admin
 */
DemandeDevis.assignerAdmin = async (id, adminId, connection = null) => {
    let localConnection;
    try {
        console.log('AssignerAdmin started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        const [result] = await localConnection.query(
            "UPDATE demandes_devis SET admin_assigne = ? WHERE id = ?",
            [adminId, id]
        );
        
        console.log('Admin assigné, affected rows:', result.affectedRows);
        return result.affectedRows > 0;
    } catch (error) {
        console.error('AssignerAdmin error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

// models/DemandeDevis.js (ajoute count si absente)
DemandeDevis.count = async (options = {}) => {
    let connection;
    try {
        connection = await sql.getConnection();
        
        let query = 'SELECT COUNT(*) as total FROM demandes_devis';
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
        console.error('DemandeDevis.count error:', error);
        throw error;
    } finally {
        if (connection) connection.release();
    }
};

/**
 * Changer le statut d'une demande
 */
DemandeDevis.changerStatut = async (id, nouveauStatut, dateReponse = null, connection = null) => {
    let localConnection;
    try {
        console.log('ChangerStatut started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        const updateData = { statut: nouveauStatut };
        if (dateReponse) {
            updateData.date_reponse = dateReponse;
        } else if (nouveauStatut === 'traite' || nouveauStatut === 'accepte' || nouveauStatut === 'refuse') {
            updateData.date_reponse = new Date();
        }
        
        const [result] = await localConnection.query(
            "UPDATE demandes_devis SET ? WHERE id = ?",
            [updateData, id]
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
 * Ajouter une note interne
 */
DemandeDevis.ajouterNote = async (id, note, connection = null) => {
    let localConnection;
    try {
        console.log('AjouterNote started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        // Récupérer les notes existantes
        const [existing] = await localConnection.query(
            "SELECT notes_internes FROM demandes_devis WHERE id = ?",
            [id]
        );
        
        if (existing.length === 0) {
            throw new Error('Demande de devis non trouvée');
        }
        
        // Ajouter la nouvelle note avec timestamp
        const timestamp = new Date().toISOString();
        const nouvellesNotes = existing[0].notes_internes 
            ? `${existing[0].notes_internes}\n\n[${timestamp}]\n${note}`
            : `[${timestamp}]\n${note}`;
        
        const [result] = await localConnection.query(
            "UPDATE demandes_devis SET notes_internes = ? WHERE id = ?",
            [nouvellesNotes, id]
        );
        
        console.log('Note ajoutée, affected rows:', result.affectedRows);
        return result.affectedRows > 0;
    } catch (error) {
        console.error('AjouterNote error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Récupérer les statistiques des demandes
 */
DemandeDevis.getStatistiques = async (options = {}, connection = null) => {
    let localConnection;
    try {
        console.log('GetStatistiques started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        let whereClause = '';
        const params = [];
        
        if (options.date_debut) {
            whereClause = ' WHERE DATE(date_creation) >= ?';
            params.push(options.date_debut);
            
            if (options.date_fin) {
                whereClause += ' AND DATE(date_creation) <= ?';
                params.push(options.date_fin);
            }
        } else if (options.date_fin) {
            whereClause = ' WHERE DATE(date_creation) <= ?';
            params.push(options.date_fin);
        }
        
        const [stats] = await localConnection.query(`
            SELECT 
                COUNT(*) as total,
                SUM(CASE WHEN statut = 'nouveau' THEN 1 ELSE 0 END) as nouveaux,
                SUM(CASE WHEN statut = 'en_cours' THEN 1 ELSE 0 END) as en_cours,
                SUM(CASE WHEN statut = 'traite' THEN 1 ELSE 0 END) as traites,
                SUM(CASE WHEN statut = 'accepte' THEN 1 ELSE 0 END) as acceptes,
                SUM(CASE WHEN statut = 'refuse' THEN 1 ELSE 0 END) as refuses,
                SUM(CASE WHEN priorite = 'urgente' THEN 1 ELSE 0 END) as urgents,
                SUM(CASE WHEN priorite = 'haute' THEN 1 ELSE 0 END) as haute_priorite
            FROM demandes_devis${whereClause}
        `, params);
        
        console.log('Statistiques demandes:', stats[0]);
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
 * Demandes récentes par client (email)
 */
DemandeDevis.demandesParClient = async (email, connection = null) => {
    let localConnection;
    try {
        console.log('DemandesParClient started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        const [rows] = await localConnection.query(`
            SELECT reference, type_solution, statut, date_creation
            FROM demandes_devis
            WHERE email = ?
            ORDER BY date_creation DESC
            LIMIT 10
        `, [email]);
        
        console.log('Demandes client fetched:', rows.length);
        return rows;
    } catch (error) {
        console.error('DemandesParClient error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

module.exports = DemandeDevis;
