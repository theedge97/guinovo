document.addEventListener('DOMContentLoaded', () => {
    const clientTableBody = document.getElementById('clientTableBody');
    const addClientForm = document.getElementById('addClientForm');
    const editClientForm = document.getElementById('editClientForm');
    const addClientModal = new bootstrap.Modal(document.getElementById('addClientModal'));
    const editClientModal = new bootstrap.Modal(document.getElementById('editClientModal'));

    // Charger les clients
    async function loadClients() {
        try {
            const response = await fetch('/api/clients');
            const clients = await response.json();
            clientTableBody.innerHTML = '';
            clients.forEach(client => {
                const row = document.createElement('tr');
                row.innerHTML = `
                    <td>${client.name}</td>
                    <td>${client.email}</td>
                    <td>${client.phone || '-'}</td>
                    <td>${client.status}</td>
                    <td>
                        <button class="btn btn-sm btn-warning edit-btn" data-id="${client.id}"><i class="fas fa-edit"></i></button>
                        <button class="btn btn-sm btn-danger delete-btn" data-id="${client.id}"><i class="fas fa-trash"></i></button>
                    </td>
                `;
                clientTableBody.appendChild(row);
            });
        } catch (error) {
            console.error('Erreur lors du chargement des clients:', error);
        }
    }

    // Ajouter un client
    addClientForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(addClientForm);
        const data = Object.fromEntries(formData);
        try {
            const response = await fetch('/api/clients', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
            });
            if (response.ok) {
                addClientModal.hide();
                addClientForm.reset();
                loadClients();
            } else {
                const error = await response.json();
                alert(error.message || 'Erreur lors de l\'ajout du client');
            }
        } catch (error) {
            alert('Erreur serveur');
        }
    });

    // Modifier un client
    clientTableBody.addEventListener('click', async (e) => {
        if (e.target.closest('.edit-btn')) {
            const id = e.target.closest('.edit-btn').dataset.id;
            try {
                const response = await fetch(`/api/clients/${id}`);
                const client = await response.json();
                document.getElementById('editClientId').value = client.id;
                document.getElementById('editClientName').value = client.name;
                document.getElementById('editClientEmail').value = client.email;
                document.getElementById('editClientPhone').value = client.phone || '';
                document.getElementById('editClientStatus').value = client.status;
                document.getElementById('editClientNotes').value = client.notes || '';
                editClientModal.show();
            } catch (error) {
                alert('Erreur lors du chargement des données du client');
            }
        }
    });

    editClientForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(editClientForm);
        const data = Object.fromEntries(formData);
        try {
            const response = await fetch(`/api/clients/${data.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
            });
            if (response.ok) {
                editClientModal.hide();
                loadClients();
            } else {
                const error = await response.json();
                alert(error.message || 'Erreur lors de la modification du client');
            }
        } catch (error) {
            alert('Erreur serveur');
        }
    });

    // Supprimer un client
    clientTableBody.addEventListener('click', async (e) => {
        if (e.target.closest('.delete-btn')) {
            const id = e.target.closest('.delete-btn').dataset.id;
            if (confirm('Voulez-vous vraiment supprimer ce client ?')) {
                try {
                    const response = await fetch(`/api/clients/${id}`, { method: 'DELETE' });
                    if (response.ok) {
                        loadClients();
                    } else {
                        const error = await response.json();
                        alert(error.message || 'Erreur lors de la suppression du client');
                    }
                } catch (error) {
                    alert('Erreur serveur');
                }
            }
        }
    });

    loadClients();
});