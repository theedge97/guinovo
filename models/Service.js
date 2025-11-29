const sql = require('../config/database');

const Service = function(service) {
    this.id = service.id;
    this.titre = service.titre;
    this.slug = service.slug;
    this.description = service.description;
    this.description_courte = service.description_courte || null;
    this.image_principale = service.image_principale || null;
    this.icone = service.icone || null;
    this.ordre_affichage = service.ordre_affichage || 0;
    this.statut = service.statut || 'actif';
    this.meta_title = service.meta_title || null;
    this.meta_description = service.meta_description || null;
};

Service.creerService = async (newService, connection = null) => {
    let localConnection;
    try {
        console.log('CreerService started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        // Générer le slug si non fourni
        if (!newService.slug && newService.titre) {
            newService.slug = Service.genererSlug(newService.titre);
        }
        
        console.log('Connection acquired, inserting service:', newService);
        const [result] = await localConnection.query("INSERT INTO services SET ?", newService);
        console.log('Service inserted, ID:', result.insertId);
        return result.insertId;
    } catch (error) {
        console.error('CreerService error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

Service.tousLesServices = async (options = {}) => {
    let connection;
    try {
        console.log('TousLesServices started, acquiring connection');
        connection = await sql.getConnection();
        
        let query = `
            SELECT *
            FROM services
        `;
        
        const params = [];
        const conditions = [];
        
        // Filtrer par statut
        if (options.statut) {
            conditions.push('statut = ?');
            params.push(options.statut);
        }
        
        // Ajouter les conditions WHERE si nécessaire
        if (conditions.length > 0) {
            query += ` WHERE ${conditions.join(' AND ')}`;
        }
        
        // Ordre d'affichage
        query += ` ORDER BY ordre_affichage ASC, date_creation DESC`;
        
        console.log('Connection acquired, listing services');
        const [rows] = await connection.query(query, params);
        console.log('Services fetched:', rows.length);
        return rows;
    } catch (error) {
        console.error('TousLesServices error:', error.message, error.stack);
        throw error;
    } finally {
        if (connection) {
            console.log('Releasing connection');
            connection.release();
        }
    }
};

Service.parId = async (id, connection = null) => {
    let localConnection;
    try {
        console.log('ParId started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        console.log('Connection acquired, fetching service with ID:', id);
        const [rows] = await localConnection.query(`
            SELECT *
            FROM services 
            WHERE id = ?
        `, [id]);
        console.log('Service fetched:', rows.length > 0 ? rows[0] : null);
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

Service.parSlug = async (slug, connection = null) => {
    let localConnection;
    try {
        console.log('ParSlug started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        console.log('Connection acquired, fetching service with slug:', slug);
        const [rows] = await localConnection.query(`
            SELECT *
            FROM services 
            WHERE slug = ?
        `, [slug]);
        console.log('Service fetched:', rows.length > 0 ? rows[0] : null);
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

Service.modifierService = async (id, service, connection = null) => {
    let localConnection;
    try {
        console.log('ModifierService started, acquiring connection');
        console.log('Données reçues:', { id, service });
        localConnection = connection || await sql.getConnection();
        
        // Construire l'objet de mise à jour
        const updateData = {};
        
        if (service.titre !== undefined) {
            updateData.titre = service.titre;
            // Régénérer le slug si le titre change et pas de slug fourni
            if (!service.slug) {
                updateData.slug = Service.genererSlug(service.titre);
            }
        }
        if (service.slug !== undefined) updateData.slug = service.slug;
        if (service.description !== undefined) updateData.description = service.description;
        if (service.description_courte !== undefined) updateData.description_courte = service.description_courte;
        if (service.image_principale !== undefined) updateData.image_principale = service.image_principale;
        if (service.icone !== undefined) updateData.icone = service.icone;
        if (service.ordre_affichage !== undefined) updateData.ordre_affichage = service.ordre_affichage;
        if (service.statut !== undefined) updateData.statut = service.statut;
        if (service.meta_title !== undefined) updateData.meta_title = service.meta_title;
        if (service.meta_description !== undefined) updateData.meta_description = service.meta_description;
        
        console.log('Connection acquired, updating service with ID:', id);
        console.log('Données à mettre à jour:', updateData);
        
        const [result] = await localConnection.query("UPDATE services SET ? WHERE id = ?", [updateData, id]);
        console.log('Service updated, affected rows:', result.affectedRows);
        return result;
    } catch (error) {
        console.error('ModifierService error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

Service.supprimerService = async (id, connection = null) => {
    let localConnection;
    try {
        console.log('SupprimerService started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        console.log('Connection acquired, deleting service with ID:', id);
        const [result] = await localConnection.query("DELETE FROM services WHERE id = ?", [id]);
        console.log('Service deleted, affected rows:', result.affectedRows);
        return result;
    } catch (error) {
        console.error('SupprimerService error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Réorganiser l'ordre d'affichage des services
 */
Service.reordonnerServices = async (ordreServices, connection = null) => {
    let localConnection;
    try {
        console.log('ReordonnerServices started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        // Démarrer une transaction
        await localConnection.beginTransaction();
        
        try {
            // ordreServices est un tableau d'objets {id: serviceId, ordre: nouvelOrdre}
            for (const item of ordreServices) {
                await localConnection.query(
                    "UPDATE services SET ordre_affichage = ? WHERE id = ?",
                    [item.ordre, item.id]
                );
            }
            
            await localConnection.commit();
            console.log('Services reordered successfully');
            return true;
        } catch (error) {
            await localConnection.rollback();
            throw error;
        }
    } catch (error) {
        console.error('ReordonnerServices error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Récupérer les services actifs pour l'affichage public
 */
Service.servicesPublics = async (connection = null) => {
    let localConnection;
    try {
        console.log('ServicesPublics started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        const [rows] = await localConnection.query(`
            SELECT id, titre, slug, description_courte, image_principale, icone
            FROM services
            WHERE statut = 'actif'
            ORDER BY ordre_affichage ASC, titre ASC
        `);
        
        console.log('Services publics fetched:', rows.length);
        return rows;
    } catch (error) {
        console.error('ServicesPublics error:', error.message, error.stack);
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
Service.genererSlug = (titre) => {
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
Service.slugExiste = async (slug, excludeId = null, connection = null) => {
    let localConnection;
    try {
        console.log('SlugExiste started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        let query = "SELECT COUNT(*) as count FROM services WHERE slug = ?";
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
 * Récupérer les statistiques des services
 */
Service.getStatistiques = async (connection = null) => {
    let localConnection;
    try {
        console.log('GetStatistiques started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        const [stats] = await localConnection.query(`
            SELECT 
                COUNT(*) as total_services,
                SUM(CASE WHEN statut = 'actif' THEN 1 ELSE 0 END) as services_actifs,
                SUM(CASE WHEN statut = 'inactif' THEN 1 ELSE 0 END) as services_inactifs
            FROM services
        `);
        
        console.log('Statistiques services:', stats[0]);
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

module.exports = Service;
