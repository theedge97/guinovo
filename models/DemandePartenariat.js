const sql = require('../config/database');

const DemandePartenariat = function(partenariat) {
    this.id = partenariat.id;
    this.nom_entreprise = partenariat.nom_entreprise;
    this.nom_contact = partenariat.nom_contact;
    this.email = partenariat.email;
    this.telephone = partenariat.telephone;
    this.type_partenariat = partenariat.type_partenariat;
    this.domaine_activite = partenariat.domaine_activite || null;
    this.description_proposition = partenariat.description_proposition;
    this.site_web = partenariat.site_web || null;
    this.pays = partenariat.pays || null;
    this.ville = partenariat.ville || null;
    this.statut = partenariat.statut || 'nouveau';
    this.admin_assigne = partenariat.admin_assigne || null;
    this.notes_internes = partenariat.notes_internes || null;
    this.date_reponse = partenariat.date_reponse || null;
    this.ip_address = partenariat.ip_address || null;
};

DemandePartenariat.creerDemande = async (newDemande, connection = null) => {
    let localConnection;
    try {
        console.log('CreerDemande started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        console.log('Connection acquired, inserting demande partenariat:', {
            ...newDemande,
            description_proposition: newDemande.description_proposition ? '...' : null
        });
        const [result] = await localConnection.query("INSERT INTO demandes_partenariat SET ?", newDemande);
        console.log('Demande partenariat inserted, ID:', result.insertId);
        return result.insertId;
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

DemandePartenariat.toutesLesDemandes = async (options = {}) => {
    let connection;
    try {
        console.log('ToutesLesDemandes started, acquiring connection');
        connection = await sql.getConnection();
        
        let query = `
            SELECT dp.*, 
                   a.nom as admin_nom, 
                   a.prenom as admin_prenom
            FROM demandes_partenariat dp
            LEFT JOIN administrateurs a ON dp.admin_assigne = a.id
        `;
        
        const params = [];
        const conditions = [];
        
        // Filtres
        if (options.statut) {
            conditions.push('dp.statut = ?');
            params.push(options.statut);
        }
        
        if (options.type_partenariat) {
            conditions.push('dp.type_partenariat = ?');
            params.push(options.type_partenariat);
        }
        
        if (options.admin_assigne) {
            conditions.push('dp.admin_assigne = ?');
            params.push(options.admin_assigne);
        }
        
        if (options.pays) {
            conditions.push('dp.pays = ?');
            params.push(options.pays);
        }
        
        if (options.date_debut) {
            conditions.push('DATE(dp.date_creation) >= ?');
            params.push(options.date_debut);
        }
        
        if (options.date_fin) {
            conditions.push('DATE(dp.date_creation) <= ?');
            params.push(options.date_fin);
        }
        
        // Recherche
        if (options.recherche) {
            conditions.push('(dp.nom_entreprise LIKE ? OR dp.email LIKE ? OR dp.nom_contact LIKE ? OR dp.domaine_activite LIKE ?)');
            const searchTerm = `%${options.recherche}%`;
            params.push(searchTerm, searchTerm, searchTerm, searchTerm);
        }
        
        // Ajouter les conditions WHERE
        if (conditions.length > 0) {
            query += ` WHERE ${conditions.join(' AND ')}`;
        }
        
        // Ordre de tri
        let orderBy = 'dp.date_creation DESC';
        if (options.orderBy === 'statut') {
            orderBy = "FIELD(dp.statut, 'nouveau', 'en_evaluation', 'en_attente', 'accepte', 'refuse'), dp.date_creation DESC";
        } else if (options.orderBy === 'type') {
            orderBy = 'dp.type_partenariat, dp.date_creation DESC';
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
        
        console.log('Connection acquired, listing demandes partenariat');
        const [rows] = await connection.query(query, params);
        console.log('Demandes partenariat fetched:', rows.length);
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

DemandePartenariat.parId = async (id, connection = null) => {
    let localConnection;
    try {
        console.log('ParId started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        console.log('Connection acquired, fetching demande partenariat with ID:', id);
        const [rows] = await localConnection.query(`
            SELECT dp.*, 
                   a.nom as admin_nom, 
                   a.prenom as admin_prenom,
                   a.email as admin_email
            FROM demandes_partenariat dp
            LEFT JOIN administrateurs a ON dp.admin_assigne = a.id
            WHERE dp.id = ?
        `, [id]);
        console.log('Demande partenariat fetched:', rows.length > 0 ? rows[0] : null);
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

DemandePartenariat.modifierDemande = async (id, demande, connection = null) => {
    let localConnection;
    try {
        console.log('ModifierDemande started, acquiring connection');
        console.log('Données reçues:', { id, demande });
        localConnection = connection || await sql.getConnection();
        
        // Construire l'objet de mise à jour
        const updateData = {};
        
        // Informations entreprise (rarement modifiées après création)
        if (demande.nom_entreprise !== undefined) updateData.nom_entreprise = demande.nom_entreprise;
        if (demande.nom_contact !== undefined) updateData.nom_contact = demande.nom_contact;
        if (demande.email !== undefined) updateData.email = demande.email;
        if (demande.telephone !== undefined) updateData.telephone = demande.telephone;
        if (demande.type_partenariat !== undefined) updateData.type_partenariat = demande.type_partenariat;
        if (demande.domaine_activite !== undefined) updateData.domaine_activite = demande.domaine_activite;
        if (demande.description_proposition !== undefined) updateData.description_proposition = demande.description_proposition;
        if (demande.site_web !== undefined) updateData.site_web = demande.site_web;
        if (demande.pays !== undefined) updateData.pays = demande.pays;
        if (demande.ville !== undefined) updateData.ville = demande.ville;
        
        // Suivi (principalement modifiable par admin)
        if (demande.statut !== undefined) updateData.statut = demande.statut;
        if (demande.admin_assigne !== undefined) updateData.admin_assigne = demande.admin_assigne;
        if (demande.notes_internes !== undefined) updateData.notes_internes = demande.notes_internes;
        if (demande.date_reponse !== undefined) updateData.date_reponse = demande.date_reponse;
        
        console.log('Connection acquired, updating demande partenariat with ID:', id);
        console.log('Données à mettre à jour:', updateData);
        
        const [result] = await localConnection.query("UPDATE demandes_partenariat SET ? WHERE id = ?", [updateData, id]);
        console.log('Demande partenariat updated, affected rows:', result.affectedRows);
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

DemandePartenariat.supprimerDemande = async (id, connection = null) => {
    let localConnection;
    try {
        console.log('SupprimerDemande started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        console.log('Connection acquired, deleting demande partenariat with ID:', id);
        const [result] = await localConnection.query("DELETE FROM demandes_partenariat WHERE id = ?", [id]);
        console.log('Demande partenariat deleted, affected rows:', result.affectedRows);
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
 * Changer le statut d'une demande
 */
DemandePartenariat.changerStatut = async (id, nouveauStatut, dateReponse = null, connection = null) => {
    let localConnection;
    try {
        console.log('ChangerStatut started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        const updateData = { statut: nouveauStatut };
        if (dateReponse) {
            updateData.date_reponse = dateReponse;
        } else if (nouveauStatut === 'accepte' || nouveauStatut === 'refuse') {
            updateData.date_reponse = new Date();
        }
        
        const [result] = await localConnection.query(
            "UPDATE demandes_partenariat SET ? WHERE id = ?",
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
 * Marquer comme évalué
 */
DemandePartenariat.marquerCommeEvalue = async (id, adminId, connection = null) => {
    let localConnection;
    try {
        console.log('MarquerCommeEvalue started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        const [result] = await localConnection.query(
            "UPDATE demandes_partenariat SET statut = 'en_evaluation', admin_assigne = ? WHERE id = ? AND statut = 'nouveau'",
            [adminId, id]
        );
        
        console.log('Demande marquée comme en évaluation, affected rows:', result.affectedRows);
        return result.affectedRows > 0;
    } catch (error) {
        console.error('MarquerCommeEvalue error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Assigner un admin
 */
DemandePartenariat.assignerAdmin = async (id, adminId, connection = null) => {
    let localConnection;
    try {
        console.log('AssignerAdmin started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        const [result] = await localConnection.query(
            "UPDATE demandes_partenariat SET admin_assigne = ? WHERE id = ?",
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

/**
 * Ajouter une note interne
 */
DemandePartenariat.ajouterNote = async (id, note, adminId = null, connection = null) => {
    let localConnection;
    try {
        console.log('AjouterNote started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        // Récupérer les notes existantes
        const [existing] = await localConnection.query(
            "SELECT notes_internes FROM demandes_partenariat WHERE id = ?",
            [id]
        );
        
        if (existing.length === 0) {
            throw new Error('Demande de partenariat non trouvée');
        }
        
        // Construire la nouvelle note avec timestamp
        const timestamp = new Date().toISOString();
        let nouvelleNote = `[${timestamp}]`;
        
        if (adminId) {
            const [admin] = await localConnection.query(
                "SELECT CONCAT(prenom, ' ', nom) as nom_complet FROM administrateurs WHERE id = ?",
                [adminId]
            );
            if (admin.length > 0) {
                nouvelleNote = `[${timestamp} - ${admin[0].nom_complet}]`;
            }
        }
        
        nouvelleNote += `\n${note}`;
        
        const nouvellesNotes = existing[0].notes_internes 
            ? `${existing[0].notes_internes}\n\n${nouvelleNote}`
            : nouvelleNote;
        
        const [result] = await localConnection.query(
            "UPDATE demandes_partenariat SET notes_internes = ? WHERE id = ?",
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
 * Demandes récentes
 */
DemandePartenariat.demandesRecentes = async (limit = 5, connection = null) => {
    let localConnection;
    try {
        console.log('DemandesRecentes started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        const [rows] = await localConnection.query(`
            SELECT dp.id, dp.nom_entreprise, dp.type_partenariat, dp.statut,
                   dp.pays, dp.ville,
                   DATE_FORMAT(dp.date_creation, '%d/%m/%Y') as date_formatee,
                   CONCAT(a.prenom, ' ', a.nom) as admin_nom
            FROM demandes_partenariat dp
            LEFT JOIN administrateurs a ON dp.admin_assigne = a.id
            ORDER BY dp.date_creation DESC
            LIMIT ?
        `, [limit]);
        
        console.log('Demandes récentes fetched:', rows.length);
        return rows;
    } catch (error) {
        console.error('DemandesRecentes error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Demandes nouvelles (non traitées)
 */
DemandePartenariat.demandesNouvelles = async (connection = null) => {
    let localConnection;
    try {
        console.log('DemandesNouvelles started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        const [rows] = await localConnection.query(`
            SELECT id, nom_entreprise, type_partenariat, domaine_activite, pays,
                   DATE_FORMAT(date_creation, '%d/%m/%Y %H:%i') as date_formatee
            FROM demandes_partenariat
            WHERE statut = 'nouveau'
            ORDER BY date_creation DESC
        `);
        
        console.log('Demandes nouvelles fetched:', rows.length);
        return rows;
    } catch (error) {
        console.error('DemandesNouvelles error:', error.message, error.stack);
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
DemandePartenariat.statistiquesParType = async (connection = null) => {
    let localConnection;
    try {
        console.log('StatistiquesParType started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        const [rows] = await localConnection.query(`
            SELECT type_partenariat, COUNT(*) as nombre,
                   SUM(CASE WHEN statut = 'accepte' THEN 1 ELSE 0 END) as acceptes
            FROM demandes_partenariat
            GROUP BY type_partenariat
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
 * Statistiques globales
 */
DemandePartenariat.getStatistiques = async (options = {}, connection = null) => {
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
                SUM(CASE WHEN statut = 'en_evaluation' THEN 1 ELSE 0 END) as en_evaluation,
                SUM(CASE WHEN statut = 'accepte' THEN 1 ELSE 0 END) as acceptes,
                SUM(CASE WHEN statut = 'refuse' THEN 1 ELSE 0 END) as refuses,
                SUM(CASE WHEN statut = 'en_attente' THEN 1 ELSE 0 END) as en_attente
            FROM demandes_partenariat${whereClause}
        `, params);
        
        console.log('Statistiques partenariats:', stats[0]);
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
 * Partenaires par pays
 */
DemandePartenariat.partenairesParPays = async (connection = null) => {
    let localConnection;
    try {
        console.log('PartenairesParPays started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        const [rows] = await localConnection.query(`
            SELECT pays, COUNT(*) as nombre,
                   SUM(CASE WHEN statut = 'accepte' THEN 1 ELSE 0 END) as acceptes
            FROM demandes_partenariat
            WHERE pays IS NOT NULL AND pays != ''
            GROUP BY pays
            ORDER BY nombre DESC
        `);
        
        console.log('Partenaires par pays:', rows.length);
        return rows;
    } catch (error) {
        console.error('PartenairesParPays error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Vérifier si une entreprise existe déjà
 */
DemandePartenariat.entrepriseExiste = async (nomEntreprise, email, connection = null) => {
    let localConnection;
    try {
        console.log('EntrepriseExiste started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        const [rows] = await localConnection.query(
            "SELECT id, statut FROM demandes_partenariat WHERE nom_entreprise = ? OR email = ?",
            [nomEntreprise, email]
        );
        
        const exists = rows.length > 0;
        console.log(`Entreprise '${nomEntreprise}' ou email '${email}' existe:`, exists);
        
        if (exists) {
            return {
                exists: true,
                demandes: rows
            };
        }
        
        return {
            exists: false,
            demandes: []
        };
    } catch (error) {
        console.error('EntrepriseExiste error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

module.exports = DemandePartenariat;
