// Gestion de la navigation dans le menu
document.querySelectorAll('.offcanvas a, .sidebar a').forEach(link => {
    link.addEventListener('click', function(e) {
        e.preventDefault();
        document.querySelectorAll('.offcanvas a, .sidebar a').forEach(a => a.classList.remove('active'));
        this.classList.add('active');
        if (window.innerWidth <= 768) {
            const offcanvasElement = document.getElementById('sidebarMenu');
            const offcanvas = bootstrap.Offcanvas.getInstance(offcanvasElement) || new bootstrap.Offcanvas(offcanvasElement);
            offcanvas.hide();
        }
        window.location.href = this.href;
    });
});

// Animation pour les boutons
document.querySelectorAll('.btn').forEach(btn => {
    btn.addEventListener('mouseover', () => {
        btn.style.transform = 'scale(1.05)';
        btn.style.transition = 'transform 0.2s';
    });
    btn.addEventListener('mouseout', () => {
        btn.style.transform = 'scale(1)';
    });
});

// Fonctions spécifiques aux prospects
async function loadProspects(status = '') {
    try {
        const response = await fetch(`/api/prospects${status ? `?status=${status}` : ''}`);
        const prospects = await response.json();
        const tbody = document.querySelector('table tbody');
        const cardContainer = document.querySelector('#prospects .prospect-card').parentElement;
        tbody.innerHTML = '';
        cardContainer.innerHTML = '';

        prospects.forEach(prospect => {
            // Tableau (desktop)
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${prospect.name}</td>
                <td>${prospect.email}</td>
                <td>${prospect.phone || ''}</td>
                <td><span class="badge bg-primary">${prospect.status}</span></td>
                <td>
                    <button class="btn btn-sm btn-primary" onclick="viewProspect(${prospect.id})" data-bs-toggle="modal" data-bs-target="#viewProspectModal">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="btn btn-sm btn-warning" onclick="editProspect(${prospect.id})" data-bs-toggle="modal" data-bs-target="#editProspectModal">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-sm btn-danger" onclick="deleteProspect(${prospect.id})">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            `;
            tbody.appendChild(row);

            // Carte (mobile)
            const card = document.createElement('div');
            card.className = 'prospect-card';
            card.innerHTML = `
                <div class="row g-2">
                    <div class="col-12">
                        <h6>${prospect.name}</h6>
                        <p><strong>Email :</strong> ${prospect.email}</p>
                        <p><strong>Téléphone :</strong> ${prospect.phone || 'N/A'}</p>
                        <p><strong>Statut :</strong> <span class="badge bg-primary">${prospect.status}</span></p>
                        <div class="row row-cols-3 g-2">
                            <div class="col">
                                <button class="btn btn-sm btn-primary" onclick="viewProspect(${prospect.id})" data-bs-toggle="modal" data-bs-target="#viewProspectModal">
                                    <i class="fas fa-eye"></i> Voir
                                </button>
                            </div>
                            <div class="col">
                                <button class="btn btn-sm btn-warning" onclick="editProspect(${prospect.id})" data-bs-toggle="modal" data-bs-target="#editProspectModal">
                                    <i class="fas fa-edit"></i> Modifier
                                </button>
                            </div>
                            <div class="col">
                                <button class="btn btn-sm btn-danger" onclick="deleteProspect(${prospect.id})">
                                    <i class="fas fa-trash"></i> Supprimer
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            `;
            cardContainer.appendChild(card);
        });
    } catch (error) {
        console.error('Erreur lors du chargement des prospects:', error);
    }
}

// Filtrer les prospects par statut
document.getElementById('statusFilter')?.addEventListener('change', function() {
    const status = this.value;
    loadProspects(status);
});

// Enregistrer un prospect
async function saveProspect() {
    const name = document.getElementById('prospectName').value;
    const email = document.getElementById('prospectEmail').value;
    const phone = document.getElementById('prospectPhone').value;
    const status = document.getElementById('prospectStatus').value;
    const notes = document.getElementById('prospectNotes').value;
    try {
        const response = await fetch('/api/prospects', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, phone, status, notes }),
        });
        if (response.ok) {
            document.getElementById('prospectForm').reset();
            bootstrap.Modal.getInstance(document.getElementById('addProspectModal')).hide();
            loadProspects();
        } else {
            console.error('Erreur:', await response.json());
        }
    } catch (error) {
        console.error('Erreur lors de l\'enregistrement:', error);
    }
}

// Afficher les détails d'un prospect
async function viewProspect(id) {
    try {
        const response = await fetch(`/api/prospects/${id}`);
        const prospect = await response.json();
        const modalBody = document.querySelector('#viewProspectModal .modal-body');
        modalBody.innerHTML = `
            <p><strong>Nom :</strong> ${prospect.name}</p>
            <p><strong>Email :</strong> ${prospect.email}</p>
            <p><strong>Téléphone :</strong> ${prospect.phone || 'N/A'}</p>
            <p><strong>Statut :</strong> ${prospect.status}</p>
            <p><strong>Notes :</strong> ${prospect.notes || 'Aucune'}</p>
        `;
    } catch (error) {
        console.error('Erreur lors de l\'affichage:', error);
    }
}

// Préparer le formulaire de modification
async function editProspect(id) {
    try {
        const response = await fetch(`/api/prospects/${id}`);
        const prospect = await response.json();
        document.getElementById('editProspectId').value = prospect.id;
        document.getElementById('editProspectName').value = prospect.name;
        document.getElementById('editProspectEmail').value = prospect.email;
        document.getElementById('editProspectPhone').value = prospect.phone || '';
        document.getElementById('editProspectStatus').value = prospect.status;
        document.getElementById('editProspectNotes').value = prospect.notes || '';
    } catch (error) {
        console.error('Erreur lors du chargement pour modification:', error);
    }
}

// Enregistrer les modifications d'un prospect
async function saveEditedProspect() {
    const id = document.getElementById('editProspectId').value;
    const name = document.getElementById('editProspectName').value;
    const email = document.getElementById('editProspectEmail').value;
    const phone = document.getElementById('editProspectPhone').value;
    const status = document.getElementById('editProspectStatus').value;
    const notes = document.getElementById('editProspectNotes').value;
    try {
        const response = await fetch(`/api/prospects/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, phone, status, notes }),
        });
        if (response.ok) {
            document.getElementById('editProspectForm').reset();
            bootstrap.Modal.getInstance(document.getElementById('editProspectModal')).hide();
            loadProspects();
        } else {
            console.error('Erreur:', await response.json());
        }
    } catch (error) {
        console.error('Erreur lors de la mise à jour:', error);
    }
}

// Supprimer un prospect
async function deleteProspect(id) {
    if (confirm('Voulez-vous vraiment supprimer ce prospect ?')) {
        try {
            const response = await fetch(`/api/prospects/${id}`, {
                method: 'DELETE',
            });
            if (response.ok) {
                loadProspects();
            } else {
                console.error('Erreur:', await response.json());
            }
        } catch (error) {
            console.error('Erreur lors de la suppression:', error);
        }
    }
}

// Charger les prospects au démarrage
document.addEventListener('DOMContentLoaded', () => loadProspects());