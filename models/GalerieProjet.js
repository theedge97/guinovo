const sql = require('../config/database');

const GalerieProjet = function(galerie) {
    this.id = galerie.id;
    this.projet_id = galerie.projet_id;
    this.image_url = galerie.image_url;
    this.titre = galerie.titre || null;
    this.description = galerie.description || null;
    this.ordre_affichage = galerie.ordre_affichage || 0;
};

GalerieProjet.ajouterImage = async (newImage, connection = null) => {
    let localConnection;
    try {
        console.log('AjouterImage started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        console.log('Connection acquired, inserting image galerie:', newImage);
        const [result] = await localConnection.query("INSERT INTO galerie_projets SET ?", newImage);
        console.log('Image galerie inserted, ID:', result.insertId);
        return result.insertId;
    } catch (error) {
        console.error('AjouterImage error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

GalerieProjet.ajouterPlusieursImages = async (projetId, images, connection = null) => {
    let localConnection;
    try {
        console.log('AjouterPlusieursImages started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        // Démarrer une transaction si pas de connexion fournie
        const shouldCommit = !connection;
        if (shouldCommit) {
            await localConnection.beginTransaction();
        }
        
        try {
            const insertedIds = [];
            
            for (let i = 0; i < images.length; i++) {
                const imageData = {
                    projet_id: projetId,
                    image_url: images[i].image_url || images[i].url || images[i],
                    titre: images[i].titre || null,
                    description: images[i].description || null,
                    ordre_affichage: images[i].ordre_affichage || i
                };
                
                const [result] = await localConnection.query(
                    "INSERT INTO galerie_projets SET ?", 
                    imageData
                );
                insertedIds.push(result.insertId);
            }
            
            if (shouldCommit) {
                await localConnection.commit();
            }
            
            console.log(`${images.length} images ajoutées au projet ${projetId}`);
            return insertedIds;
            
        } catch (error) {
            if (shouldCommit) {
                await localConnection.rollback();
            }
            throw error;
        }
    } catch (error) {
        console.error('AjouterPlusieursImages error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

GalerieProjet.imagesParProjet = async (projetId, connection = null) => {
    let localConnection;
    try {
        console.log('ImagesParProjet started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        console.log('Connection acquired, fetching images for projet ID:', projetId);
        
        const [rows] = await localConnection.query(`
            SELECT *
            FROM galerie_projets
            WHERE projet_id = ?
            ORDER BY ordre_affichage ASC, id ASC
        `, [projetId]);
        
        console.log('Images fetched:', rows.length);
        return rows;
    } catch (error) {
        console.error('ImagesParProjet error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

GalerieProjet.parId = async (id, connection = null) => {
    let localConnection;
    try {
        console.log('ParId started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        console.log('Connection acquired, fetching image galerie with ID:', id);
        
        const [rows] = await localConnection.query(`
            SELECT g.*, p.titre as projet_titre, p.slug as projet_slug
            FROM galerie_projets g
            INNER JOIN projets p ON g.projet_id = p.id
            WHERE g.id = ?
        `, [id]);
        
        console.log('Image galerie fetched:', rows.length > 0 ? rows[0] : null);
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

GalerieProjet.modifierImage = async (id, image, connection = null) => {
    let localConnection;
    try {
        console.log('ModifierImage started, acquiring connection');
        console.log('Données reçues:', { id, image });
        localConnection = connection || await sql.getConnection();
        
        // Construire l'objet de mise à jour
        const updateData = {};
        
        if (image.image_url !== undefined) updateData.image_url = image.image_url;
        if (image.titre !== undefined) updateData.titre = image.titre;
        if (image.description !== undefined) updateData.description = image.description;
        if (image.ordre_affichage !== undefined) updateData.ordre_affichage = image.ordre_affichage;
        
        console.log('Connection acquired, updating image galerie with ID:', id);
        console.log('Données à mettre à jour:', updateData);
        
        const [result] = await localConnection.query("UPDATE galerie_projets SET ? WHERE id = ?", [updateData, id]);
        console.log('Image galerie updated, affected rows:', result.affectedRows);
        return result;
    } catch (error) {
        console.error('ModifierImage error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

GalerieProjet.supprimerImage = async (id, connection = null) => {
    let localConnection;
    try {
        console.log('SupprimerImage started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        console.log('Connection acquired, deleting image galerie with ID:', id);
        const [result] = await localConnection.query("DELETE FROM galerie_projets WHERE id = ?", [id]);
        console.log('Image galerie deleted, affected rows:', result.affectedRows);
        return result;
    } catch (error) {
        console.error('SupprimerImage error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

GalerieProjet.supprimerImagesProjet = async (projetId, connection = null) => {
    let localConnection;
    try {
        console.log('SupprimerImagesProjet started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        console.log('Connection acquired, deleting all images for projet ID:', projetId);
        const [result] = await localConnection.query("DELETE FROM galerie_projets WHERE projet_id = ?", [projetId]);
        console.log(`Images supprimées pour le projet ${projetId}, affected rows:`, result.affectedRows);
        return result;
    } catch (error) {
        console.error('SupprimerImagesProjet error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Réorganiser l'ordre des images
 */
GalerieProjet.reordonnerImages = async (ordreImages, connection = null) => {
    let localConnection;
    try {
        console.log('ReordonnerImages started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        // Démarrer une transaction
        await localConnection.beginTransaction();
        
        try {
            // ordreImages est un tableau d'objets {id: imageId, ordre: nouvelOrdre}
            for (const item of ordreImages) {
                await localConnection.query(
                    "UPDATE galerie_projets SET ordre_affichage = ? WHERE id = ?",
                    [item.ordre, item.id]
                );
            }
            
            await localConnection.commit();
            console.log('Images reordonnées avec succès');
            return true;
        } catch (error) {
            await localConnection.rollback();
            throw error;
        }
    } catch (error) {
        console.error('ReordonnerImages error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Définir l'image principale d'un projet
 */
GalerieProjet.definirImagePrincipale = async (projetId, imageId, connection = null) => {
    let localConnection;
    try {
        console.log('DefinirImagePrincipale started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        // Récupérer l'URL de l'image
        const [image] = await localConnection.query(
            "SELECT image_url FROM galerie_projets WHERE id = ? AND projet_id = ?",
            [imageId, projetId]
        );
        
        if (image.length === 0) {
            throw new Error('Image non trouvée dans ce projet');
        }
        
        // Mettre à jour l'image principale du projet
        const [result] = await localConnection.query(
            "UPDATE projets SET image_principale = ? WHERE id = ?",
            [image[0].image_url, projetId]
        );
        
        console.log('Image principale définie, affected rows:', result.affectedRows);
        return result.affectedRows > 0;
    } catch (error) {
        console.error('DefinirImagePrincipale error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Compter les images par projet
 */
GalerieProjet.compterImagesParProjet = async (projetId, connection = null) => {
    let localConnection;
    try {
        console.log('CompterImagesParProjet started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        const [result] = await localConnection.query(
            "SELECT COUNT(*) as total FROM galerie_projets WHERE projet_id = ?",
            [projetId]
        );
        
        const count = result[0].total;
        console.log(`Projet ${projetId} a ${count} images`);
        return count;
    } catch (error) {
        console.error('CompterImagesParProjet error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Récupérer la première image d'un projet
 */
GalerieProjet.premiereImage = async (projetId, connection = null) => {
    let localConnection;
    try {
        console.log('PremiereImage started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        const [rows] = await localConnection.query(`
            SELECT image_url, titre
            FROM galerie_projets
            WHERE projet_id = ?
            ORDER BY ordre_affichage ASC, id ASC
            LIMIT 1
        `, [projetId]);
        
        console.log('Première image récupérée:', rows.length > 0 ? 'trouvée' : 'non trouvée');
        return rows[0] || null;
    } catch (error) {
        console.error('PremiereImage error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Remplacer toutes les images d'un projet
 */
GalerieProjet.remplacerImages = async (projetId, nouvellesImages, connection = null) => {
    let localConnection;
    try {
        console.log('RemplacerImages started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        // Démarrer une transaction
        await localConnection.beginTransaction();
        
        try {
            // Supprimer toutes les images existantes
            await localConnection.query(
                "DELETE FROM galerie_projets WHERE projet_id = ?",
                [projetId]
            );
            
            // Ajouter les nouvelles images
            const insertedIds = [];
            for (let i = 0; i < nouvellesImages.length; i++) {
                const imageData = {
                    projet_id: projetId,
                    image_url: nouvellesImages[i].image_url || nouvellesImages[i].url || nouvellesImages[i],
                    titre: nouvellesImages[i].titre || null,
                    description: nouvellesImages[i].description || null,
                    ordre_affichage: nouvellesImages[i].ordre_affichage || i
                };
                
                const [result] = await localConnection.query(
                    "INSERT INTO galerie_projets SET ?",
                    imageData
                );
                insertedIds.push(result.insertId);
            }
            
            await localConnection.commit();
            console.log(`Images remplacées pour le projet ${projetId}: ${nouvellesImages.length} nouvelles images`);
            return insertedIds;
            
        } catch (error) {
            await localConnection.rollback();
            throw error;
        }
    } catch (error) {
        console.error('RemplacerImages error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

module.exports = GalerieProjet;
