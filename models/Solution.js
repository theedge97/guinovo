const sql = require('../config/database');

const Solution = function(solution) {
    this.id = solution.id;
    this.titre = solution.titre;
    this.slug = solution.slug;
    this.categorie = solution.categorie;
    this.description_courte = solution.description_courte || null;
    this.description_complete = solution.description_complete || null;
    this.icone = solution.icone || null;
    this.image = solution.image || null;
    this.caracteristiques = solution.caracteristiques || null;
    this.ordre_affichage = solution.ordre_affichage || 0;
    this.actif = solution.actif !== undefined ? solution.actif : 1;
    this.date_creation = solution.date_creation || null;
    this.date_modification = solution.date_modification || null;
};

Solution.creerSolution = async (newSolution, connection = null) => {
    let localConnection;
    try {
        console.log('CreerSolution started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        // Générer le slug si non fourni
        if (!newSolution.slug && newSolution.titre) {
            newSolution.slug = await Solution.genererSlugUnique(newSolution.titre, null, localConnection);
        }

        // Gestion des champs JSON
        if (newSolution.caracteristiques && typeof newSolution.caracteristiques !== 'string') {
            newSolution.caracteristiques = JSON.stringify(newSolution.caracteristiques);
        }

        console.log('Connection acquired, inserting solution:', newSolution);
        const [result] = await localConnection.query(
            `INSERT INTO solutions 
            (titre, slug, categorie, description_courte, description_complete, 
             icone, image, caracteristiques, ordre_affichage, actif) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                newSolution.titre,
                newSolution.slug,
                newSolution.categorie,
                newSolution.description_courte,
                newSolution.description_complete,
                newSolution.icone,
                newSolution.image,
                newSolution.caracteristiques,
                newSolution.ordre_affichage,
                newSolution.actif ? 1 : 0
            ]
        );
        console.log('Solution inserted, ID:', result.insertId);
        return result.insertId;
    } catch (error) {
        console.error('CreerSolution error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

Solution.toutesLesSolutions = async (options = {}) => {
    let connection;
    try {
        console.log('ToutesLesSolutions started, acquiring connection');
        connection = await sql.getConnection();
        
        let query = `SELECT * FROM solutions`;
        const params = [];
        const conditions = [];

        // Filtres
        if (options.categorie) {
            conditions.push('categorie = ?');
            params.push(options.categorie);
        }

        if (options.actif !== undefined) {
            conditions.push('actif = ?');
            params.push(options.actif ? 1 : 0);
        }

        // Recherche dans le titre
        if (options.recherche) {
            conditions.push('(titre LIKE ? OR description_courte LIKE ?)');
            const searchTerm = `%${options.recherche}%`;
            params.push(searchTerm, searchTerm);
        }

        // Ajouter les conditions WHERE
        if (conditions.length > 0) {
            query += ` WHERE ${conditions.join(' AND ')}`;
        }

        // Ordre de tri
        query += ` ORDER BY ordre_affichage ASC, date_creation DESC`;

        console.log('Connection acquired, listing solutions');
        const [rows] = await connection.query(query, params);

        // Parser le JSON
        const solutions = rows.map(s => {
            if (s.caracteristiques) {
                try {
                    s.caracteristiques = JSON.parse(s.caracteristiques);
                } catch (e) {
                    s.caracteristiques = null;
                }
            }
            return s;
        });

        console.log('Solutions fetched:', solutions.length);
        return solutions;
    } catch (error) {
        console.error('ToutesLesSolutions error:', error.message, error.stack);
        throw error;
    } finally {
        if (connection) {
            console.log('Releasing connection');
            connection.release();
        }
    }
};




Solution.parId = async (id, connection = null) => {
    let localConnection;
    try {
        console.log('ParId started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        console.log('Connection acquired, fetching solution with ID:', id);
        const [rows] = await localConnection.query(
            'SELECT * FROM solutions WHERE id = ?',
            [id]
        );
        if (rows.length === 0) return null;

        const s = rows[0];
        if (s.caracteristiques) {
            try {
                s.caracteristiques = JSON.parse(s.caracteristiques);
            } catch (e) {
                s.caracteristiques = null;
            }
        }

        console.log('Solution fetched:', s);
        return s;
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

Solution.parSlug = async (slug, connection = null) => {
    let localConnection;
    try {
        console.log('ParSlug started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        console.log('Connection acquired, fetching solution with slug:', slug);
        const [rows] = await localConnection.query(
            'SELECT * FROM solutions WHERE slug = ? AND actif = 1',
            [slug]
        );
        if (rows.length === 0) return null;

        const s = rows[0];
        if (s.caracteristiques) {
            try {
                s.caracteristiques = JSON.parse(s.caracteristiques);
            } catch (e) {
                s.caracteristiques = [];
            }
        }

        console.log('Solution fetched:', s);
        return s;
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

Solution.modifierSolution = async (id, solution, connection = null) => {
    let localConnection;
    try {
        console.log('ModifierSolution started, acquiring connection');
        console.log('Données reçues:', { id, solution });
        localConnection = connection || await sql.getConnection();
        
        // Construire l'objet de mise à jour
        const updateData = {};
        
        if (solution.titre !== undefined) {
            updateData.titre = solution.titre;
            // Régénérer le slug si le titre change
            const old = await Solution.parId(id, localConnection);
            if (old.titre !== solution.titre) {
                updateData.slug = await Solution.genererSlugUnique(solution.titre, id, localConnection);
            }
        }
        if (solution.slug !== undefined) updateData.slug = solution.slug;
        if (solution.categorie !== undefined) updateData.categorie = solution.categorie;
        if (solution.description_courte !== undefined) updateData.description_courte = solution.description_courte;
        if (solution.description_complete !== undefined) updateData.description_complete = solution.description_complete;
        if (solution.icone !== undefined) updateData.icone = solution.icone;
        if (solution.image !== undefined) updateData.image = solution.image;
        if (solution.ordre_affichage !== undefined) updateData.ordre_affichage = solution.ordre_affichage;
        if (solution.actif !== undefined) updateData.actif = solution.actif ? 1 : 0;

        // Gestion JSON
        if (solution.caracteristiques !== undefined) {
            updateData.caracteristiques = typeof solution.caracteristiques === 'object' 
                ? JSON.stringify(solution.caracteristiques) 
                : solution.caracteristiques;
        }

        console.log('Connection acquired, updating solution with ID:', id);
        console.log('Données à mettre à jour:', updateData);
        
        const [result] = await localConnection.query(
            "UPDATE solutions SET ? WHERE id = ?", 
            [updateData, id]
        );
        
        console.log('Solution updated, affected rows:', result.affectedRows);
        return result;
    } catch (error) {
        console.error('ModifierSolution error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

Solution.supprimerSolution = async (id, connection = null) => {
    let localConnection;
    try {
        console.log('SupprimerSolution started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        console.log('Connection acquired, deleting solution with ID:', id);
        const [result] = await localConnection.query(
            "DELETE FROM solutions WHERE id = ?", 
            [id]
        );
        console.log('Solution deleted, affected rows:', result.affectedRows);
        return result;
    } catch (error) {
        console.error('SupprimerSolution error:', error.message, error.stack);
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
Solution.genererSlugUnique = async (titre, excludeId = null, connection = null) => {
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
            let query = "SELECT COUNT(*) as count FROM solutions WHERE slug = ?";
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
 * solution actives pour le front
 */
Solution.solutionsPubliques = async (connection = null) => {
    let localConnection;
    try {
        console.log('SolutionsPubliques started, acquiring connection');
        localConnection = connection || await sql.getConnection();
        
        const [rows] = await localConnection.query(`
            SELECT * FROM solutions 
            WHERE actif = 1 
            ORDER BY ordre_affichage ASC, date_creation DESC
        `);

        const solutions = rows.map(s => {
            if (s.caracteristiques) {
                try {
                    s.caracteristiques = JSON.parse(s.caracteristiques);
                } catch (e) {
                    s.caracteristiques = [];
                }
            }
            return s;
        });
        
        console.log('Solutions publiques fetched:', solutions.length);
        return solutions;
    } catch (error) {
        console.error('SolutionsPubliques error:', error.message, error.stack);
        throw error;
    } finally {
        if (localConnection && !connection) {
            console.log('Releasing connection');
            localConnection.release();
        }
    }
};

/**
 * Compter les solutions
 */
Solution.count = async (options = {}) => {
    let connection;
    try {
        connection = await sql.getConnection();
        
        let query = 'SELECT COUNT(*) as total FROM solutions WHERE 1=1';
        const params = [];
        const conditions = [];

        if (options.categorie) {
            conditions.push('categorie = ?');
            params.push(options.categorie);
        }
        if (options.actif !== undefined) {
            conditions.push('actif = ?');
            params.push(options.actif ? 1 : 0);
        }

        if (conditions.length > 0) {
            query += ' AND ' + conditions.join(' AND ');
        }

        const [rows] = await connection.query(query, params);
        return rows[0].total;
    } catch (error) {
        console.error('Solution.count error:', error);
        throw error;
    } finally {
        if (connection) connection.release();
    }
};

module.exports = Solution;