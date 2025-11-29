const sql = require('../config/database');

const MessageContact = function(message) {
    this.id = message.id;
    this.nom = message.nom;
    this.email = message.email;
    this.telephone = message.telephone || null;
    this.sujet = message.sujet;
    this.message = message.message;
    this.statut = message.statut || 'non_lu';
    this.admin_assigne = message.admin_assigne || null;
    this.notes_internes = message.notes_internes || null;
    this.date_reponse = message.date_reponse || null;
    this.ip_address = message.ip_address || null;
    this.user_agent = message.user_agent || null;
};

MessageContact.creerMessage = async (newMessage, connection = null) => {
    let localConnection;
    try {
        console.log('CreerMessage started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        console.log('Connection acquired, inserting message contact:', newMessage);
        const [result] = await localConnection.query("INSERT INTO messages_contact SET ?", newMessage);
        console.log('Message contact inserted, ID:', result.insertId);
        return result.insertId;
    } catch (error) {
        console.error('CreerMessage error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

MessageContact.tousLesMessages = async (options = {}) => {
    let connection;
    try {
        console.log('TousLesMessages started, acquiring connection');
        connection = await sql.getConnection();
        
        let query = `
            SELECT m.*, 
                   a.nom as admin_nom, 
                   a.prenom as admin_prenom
            FROM messages_contact m
            LEFT JOIN administrateurs a ON m.admin_assigne = a.id
        `;
        
        const params = [];
        const conditions = [];
        
        // Filtres
        if (options.statut) {
            conditions.push('m.statut = ?');
            params.push(options.statut);
        }
        
        if (options.admin_assigne) {
            conditions.push('m.admin_assigne = ?');
            params.push(options.admin_assigne);
        }
        
        if (options.date_debut) {
            conditions.push('DATE(m.date_creation) >= ?');
            params.push(options.date_debut);
        }
        
        if (options.date_fin) {
            conditions.push('DATE(m.date_creation) <= ?');
            params.push(options.date_fin);
        }
        
        // Recherche
        if (options.recherche) {
            conditions.push('(m.email LIKE ? OR m.nom LIKE ? OR m.sujet LIKE ? OR m.message LIKE ?)');
            const searchTerm = `%${options.recherche}%`;
            params.push(searchTerm, searchTerm, searchTerm, searchTerm);
        }
        
        // Ajouter les conditions WHERE
        if (conditions.length > 0) {
            query += ` WHERE ${conditions.join(' AND ')}`;
        }
        
        // Ordre de tri - priorité aux non lus
        query += ` ORDER BY FIELD(m.statut, 'non_lu', 'lu', 'repondu', 'archive'), m.date_creation DESC`;
        
        // Pagination
        if (options.limit) {
            query += ` LIMIT ?`;
            params.push(parseInt(options.limit));
            
            if (options.offset) {
                query += ` OFFSET ?`;
                params.push(parseInt(options.offset));
            }
        }
        
        console.log('Connection acquired, listing messages contact');
        const [rows] = await connection.query(query, params);
        console.log('Messages contact fetched:', rows.length);
        return rows;
    } catch (error) {
        console.error('TousLesMessages error:', error.message, error.stack);
        throw error;
    } finally {
        if (connection) {
            console.log('Releasing connection');
            connection.release();
        }
    }
};

MessageContact.parId = async (id, connection = null) => {
    let localConnection;
    try {
        console.log('ParId started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        console.log('Connection acquired, fetching message contact with ID:', id);
        const [rows] = await localConnection.query(`
            SELECT m.*, 
                   a.nom as admin_nom, 
                   a.prenom as admin_prenom,
                   a.email as admin_email
            FROM messages_contact m
            LEFT JOIN administrateurs a ON m.admin_assigne = a.id
            WHERE m.id = ?
        `, [id]);
        console.log('Message contact fetched:', rows.length > 0 ? rows[0] : null);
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

MessageContact.modifierMessage = async (id, message, connection = null) => {
    let localConnection;
    try {
        console.log('ModifierMessage started, acquiring connection');
        console.log('Données reçues:', { id, message });
        localConnection = connection || await sql.getConnection();
        
        // Construire l'objet de mise à jour
        const updateData = {};
        
        if (message.statut !== undefined) updateData.statut = message.statut;
        if (message.admin_assigne !== undefined) updateData.admin_assigne = message.admin_assigne;
        if (message.notes_internes !== undefined) updateData.notes_internes = message.notes_internes;
        if (message.date_reponse !== undefined) updateData.date_reponse = message.date_reponse;
        
        console.log('Connection acquired, updating message contact with ID:', id);
        console.log('Données à mettre à jour:', updateData);
        
        const [result] = await localConnection.query("UPDATE messages_contact SET ? WHERE id = ?", [updateData, id]);
        console.log('Message contact updated, affected rows:', result.affectedRows);
        return result;
    } catch (error) {
        console.error('ModifierMessage error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

MessageContact.supprimerMessage = async (id, connection = null) => {
    let localConnection;
    try {
        console.log('SupprimerMessage started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        console.log('Connection acquired, deleting message contact with ID:', id);
        const [result] = await localConnection.query("DELETE FROM messages_contact WHERE id = ?", [id]);
        console.log('Message contact deleted, affected rows:', result.affectedRows);
        return result;
    } catch (error) {
        console.error('SupprimerMessage error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Marquer un message comme lu
 */
MessageContact.marquerCommeLu = async (id, adminId = null, connection = null) => {
    let localConnection;
    try {
        console.log('MarquerCommeLu started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        const updateData = { statut: 'lu' };
        if (adminId) {
            updateData.admin_assigne = adminId;
        }
        
        const [result] = await localConnection.query(
            "UPDATE messages_contact SET ? WHERE id = ? AND statut = 'non_lu'",
            [updateData, id]
        );
        
        console.log('Message marqué comme lu, affected rows:', result.affectedRows);
        return result.affectedRows > 0;
    } catch (error) {
        console.error('MarquerCommeLu error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Marquer un message comme répondu
 */
MessageContact.marquerCommeRepondu = async (id, dateReponse = null, connection = null) => {
    let localConnection;
    try {
        console.log('MarquerCommeRepondu started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        const updateData = {
            statut: 'repondu',
            date_reponse: dateReponse || new Date()
        };
        
        const [result] = await localConnection.query(
            "UPDATE messages_contact SET ? WHERE id = ?",
            [updateData, id]
        );
        
        console.log('Message marqué comme répondu, affected rows:', result.affectedRows);
        return result.affectedRows > 0;
    } catch (error) {
        console.error('MarquerCommeRepondu error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Archiver un message
 */
MessageContact.archiverMessage = async (id, connection = null) => {
    let localConnection;
    try {
        console.log('ArchiverMessage started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        const [result] = await localConnection.query(
            "UPDATE messages_contact SET statut = 'archive' WHERE id = ?",
            [id]
        );
        
        console.log('Message archivé, affected rows:', result.affectedRows);
        return result.affectedRows > 0;
    } catch (error) {
        console.error('ArchiverMessage error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Assigner un message à un admin
 */
MessageContact.assignerAdmin = async (id, adminId, connection = null) => {
    let localConnection;
    try {
        console.log('AssignerAdmin started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        const [result] = await localConnection.query(
            "UPDATE messages_contact SET admin_assigne = ? WHERE id = ?",
            [adminId, id]
        );
        
        console.log('Admin assigné au message, affected rows:', result.affectedRows);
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
MessageContact.ajouterNote = async (id, note, adminId, connection = null) => {
    let localConnection;
    try {
        console.log('AjouterNote started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        // Récupérer les notes existantes
        const [existing] = await localConnection.query(
            "SELECT notes_internes FROM messages_contact WHERE id = ?",
            [id]
        );
        
        if (existing.length === 0) {
            throw new Error('Message non trouvé');
        }
        
        // Récupérer le nom de l'admin
        const [admin] = await localConnection.query(
            "SELECT CONCAT(prenom, ' ', nom) as nom_complet FROM administrateurs WHERE id = ?",
            [adminId]
        );
        
        const adminName = admin.length > 0 ? admin[0].nom_complet : 'Admin';
        
        // Ajouter la nouvelle note avec timestamp et auteur
        const timestamp = new Date().toISOString();
        const nouvelleNote = `[${timestamp} - ${adminName}]\n${note}`;
        
        const nouvellesNotes = existing[0].notes_internes 
            ? `${existing[0].notes_internes}\n\n${nouvelleNote}`
            : nouvelleNote;
        
        const [result] = await localConnection.query(
            "UPDATE messages_contact SET notes_internes = ? WHERE id = ?",
            [nouvellesNotes, id]
        );
        
        console.log('Note ajoutée au message, affected rows:', result.affectedRows);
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
 * Messages non lus
 */
MessageContact.messagesNonLus = async (connection = null) => {
    let localConnection;
    try {
        console.log('MessagesNonLus started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        const [rows] = await localConnection.query(`
            SELECT id, nom, email, sujet, DATE_FORMAT(date_creation, '%Y-%m-%d %H:%i') as date_formatee
            FROM messages_contact
            WHERE statut = 'non_lu'
            ORDER BY date_creation DESC
        `);
        
        console.log('Messages non lus fetched:', rows.length);
        return rows;
    } catch (error) {
        console.error('MessagesNonLus error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Compter les messages par statut
 */
MessageContact.compterParStatut = async (connection = null) => {
    let localConnection;
    try {
        console.log('CompterParStatut started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        const [stats] = await localConnection.query(`
            SELECT 
                COUNT(*) as total,
                SUM(CASE WHEN statut = 'non_lu' THEN 1 ELSE 0 END) as non_lus,
                SUM(CASE WHEN statut = 'lu' THEN 1 ELSE 0 END) as lus,
                SUM(CASE WHEN statut = 'repondu' THEN 1 ELSE 0 END) as repondus,
                SUM(CASE WHEN statut = 'archive' THEN 1 ELSE 0 END) as archives
            FROM messages_contact
        `);
        
        console.log('Stats messages:', stats[0]);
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
 * Messages récents
 */
MessageContact.messagesRecents = async (limit = 5, connection = null) => {
    let localConnection;
    try {
        console.log('MessagesRecents started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        const [rows] = await localConnection.query(`
            SELECT m.id, m.nom, m.email, m.sujet, m.statut, 
                   DATE_FORMAT(m.date_creation, '%d/%m/%Y %H:%i') as date_formatee,
                   CONCAT(a.prenom, ' ', a.nom) as admin_nom
            FROM messages_contact m
            LEFT JOIN administrateurs a ON m.admin_assigne = a.id
            ORDER BY m.date_creation DESC
            LIMIT ?
        `, [limit]);
        
        console.log('Messages récents fetched:', rows.length);
        return rows;
    } catch (error) {
        console.error('MessagesRecents error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Messages par email (historique client)
 */
MessageContact.messagesParEmail = async (email, connection = null) => {
    let localConnection;
    try {
        console.log('MessagesParEmail started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        const [rows] = await localConnection.query(`
            SELECT id, sujet, statut, date_creation, date_reponse
            FROM messages_contact
            WHERE email = ?
            ORDER BY date_creation DESC
        `, [email]);
        
        console.log('Messages par email fetched:', rows.length);
        return rows;
    } catch (error) {
        console.error('MessagesParEmail error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};
MessageContact.getStatistiques = async (connection = null) => {
    let localConnection;
    try {
        localConnection = connection || await sql.getConnection();
        
        const [stats] = await localConnection.query(`
            SELECT 
                COUNT(*) as total,
                SUM(CASE WHEN statut = 'non_lu' THEN 1 ELSE 0 END) as non_lus,
                SUM(CASE WHEN statut = 'lu' THEN 1 ELSE 0 END) as lus,
                SUM(CASE WHEN statut = 'repondu' THEN 1 ELSE 0 END) as repondus,
                SUM(CASE WHEN statut = 'archive' THEN 1 ELSE 0 END) as archives
            FROM messages_contact
        `);
        
        console.log('Statistiques messages:', stats[0]);
        return stats[0];
    } catch (error) {
        console.error('getStatistiques error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) localConnection.release();
    }
};

module.exports = MessageContact;
