document.addEventListener('DOMContentLoaded', () => {
    const siteTableBody = document.getElementById('siteTableBody');
    const addSiteForm = document.getElementById('addSiteForm');
    const editSiteForm = document.getElementById('editSiteForm');
    const addSiteModal = new bootstrap.Modal(document.getElementById('addSiteModal'));
    const editSiteModal = new bootstrap.Modal(document.getElementById('editSiteModal'));
    const siteInvoiceId = document.getElementById('siteInvoiceId');
    const editSiteInvoiceId = document.getElementById('editSiteInvoiceId');

    // Charger les factures pour les menus déroulants
    async function loadInvoices() {
        try {
            const response = await fetch('/api/invoices?status=valide');
            const invoices = await response.json();
            siteInvoiceId.innerHTML = '<option value="">Sélectionner une facture</option>';
            editSiteInvoiceId.innerHTML = '<option value="">Sélectionner une facture</option>';
            invoices.forEach(invoice => {
                const option = `<option value="${invoice.id}">${invoice.Client ? invoice.Client.name : 'Client inconnu'} - ${invoice.amount}</option>`;
                siteInvoiceId.innerHTML += option;
                editSiteInvoiceId.innerHTML += option;
            });
        } catch (error) {
            console.error('Erreur lors du chargement des factures:', error);
        }
    }

    // Charger les chantiers
    async function loadSites() {
        try {
            const response = await fetch('/api/sites');
            const sites = await response.json();
            siteTableBody.innerHTML = '';
            sites.forEach(site => {
                const row = document.createElement('tr');
                row.innerHTML = `
                    <td>${site.name}</td>
                    <td>${site.location}</td>
                    <td>${new Date(site.startDate).toLocaleDateString()}</td>
                    <td>${site.budget}</td>
                    <td>${site.status}</td>
                    <td>
                        <button class="btn btn-sm btn-warning edit-btn" data-id="${site.id}"><i class="fas fa-edit"></i></button>
                        <button class="btn btn-sm btn-danger delete-btn" data-id="${site.id}"><i class="fas fa-trash"></i></button>
                    </td>
                `;
                siteTableBody.appendChild(row);
            });
        } catch (error) {
            console.error('Erreur lors du chargement des chantiers:', error);
        }
    }

    // Ajouter un chantier
    addSiteForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(addSiteForm);
        const data = Object.fromEntries(formData);
        try {
            const response = await fetch('/api/sites', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
            });
            if (response.ok) {
                addSiteModal.hide();
                addSiteForm.reset();
                loadSites();
            } else {
                const error = await response.json();
                alert(error.message || 'Erreur lors de l\'ajout du chantier');
            }
        } catch (error) {
            alert('Erreur serveur');
        }
    });

    // Modifier un chantier
    siteTableBody.addEventListener('click', async (e) => {
        if (e.target.closest('.edit-btn')) {
            const id = e.target.closest('.edit-btn').dataset.id;
            try {
                const response = await fetch(`/api/sites/${id}`);
                const site = await response.json();
                document.getElementById('editSiteId').value = site.id;
                document.getElementById('editSiteInvoiceId').value = site.invoiceId;
                document.getElementById('editSiteName').value = site.name;
                document.getElementById('editSiteLocation').value = site.location;
                document.getElementById('editSiteStartDate').value = site.startDate.split('T')[0];
                document.getElementById('editSiteEndDate').value = site.endDate ? site.endDate.split('T')[0] : '';
                document.getElementById('editSiteBudget').value = site.budget;
                document.getElementById('editSiteStatus').value = site.status;
                editSiteModal.show();
            } catch (error) {
                alert('Erreur lors du chargement des données du chantier');
            }
        }
    });

    editSiteForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(editSiteForm);
        const data = Object.fromEntries(formData);
        try {
            const response = await fetch(`/api/sites/${data.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
            });
            if (response.ok) {
                editSiteModal.hide();
                loadSites();
            } else {
                const error = await response.json();
                alert(error.message || 'Erreur lors de la modification du chantier');
            }
        } catch (error) {
            alert('Erreur serveur');
        }
    });

    // Supprimer un chantier
    siteTableBody.addEventListener('click', async (e) => {
        if (e.target.closest('.delete-btn')) {
            const id = e.target.closest('.delete-btn').dataset.id;
            if (confirm('Voulez-vous vraiment supprimer ce chantier ?')) {
                try {
                    const response = await fetch(`/api/sites/${id}`, { method: 'DELETE' });
                    if (response.ok) {
                        loadSites();
                    } else {
                        const error = await response.json();
                        alert(error.message || 'Erreur lors de la suppression du chantier');
                    }
                } catch (error) {
                    alert('Erreur serveur');
                }
            }
        }
    });

    loadInvoices();
    loadSites();
});