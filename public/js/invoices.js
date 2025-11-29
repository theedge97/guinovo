document.addEventListener('DOMContentLoaded', () => {
    const invoiceTableBody = document.getElementById('invoiceTableBody');
    const addInvoiceForm = document.getElementById('addInvoiceForm');
    const editInvoiceForm = document.getElementById('editInvoiceForm');
    const addInvoiceModal = new bootstrap.Modal(document.getElementById('addInvoiceModal'));
    const editInvoiceModal = new bootstrap.Modal(document.getElementById('editInvoiceModal'));
    const invoiceClientId = document.getElementById('invoiceClientId');
    const editInvoiceClientId = document.getElementById('editInvoiceClientId');

    // Charger les clients pour les menus déroulants
    async function loadClients() {
        try {
            const response = await fetch('/api/clients');
            const clients = await response.json();
            invoiceClientId.innerHTML = '<option value="">Sélectionner un client</option>';
            editInvoiceClientId.innerHTML = '<option value="">Sélectionner un client</option>';
            clients.forEach(client => {
                const option = `<option value="${client.id}">${client.name}</option>`;
                invoiceClientId.innerHTML += option;
                editInvoiceClientId.innerHTML += option;
            });
        } catch (error) {
            console.error('Erreur lors du chargement des clients:', error);
        }
    }

    // Charger les factures
    async function loadInvoices() {
        try {
            const response = await fetch('/api/invoices');
            const invoices = await response.json();
            invoiceTableBody.innerHTML = '';
            invoices.forEach(invoice => {
                const row = document.createElement('tr');
                row.innerHTML = `
                    <td>${invoice.Client ? invoice.Client.name : '-'}</td>
                    <td>${invoice.amount}</td>
                    <td>${invoice.status}</td>
                    <td>${new Date(invoice.issueDate).toLocaleDateString()}</td>
                    <td>
                        <button class="btn btn-sm btn-warning edit-btn" data-id="${invoice.id}"><i class="fas fa-edit"></i></button>
                        <button class="btn btn-sm btn-danger delete-btn" data-id="${invoice.id}"><i class="fas fa-trash"></i></button>
                    </td>
                `;
                invoiceTableBody.appendChild(row);
            });
        } catch (error) {
            console.error('Erreur lors du chargement des factures:', error);
        }
    }

    // Ajouter une facture
    addInvoiceForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(addInvoiceForm);
        const data = Object.fromEntries(formData);
        try {
            const response = await fetch('/api/invoices', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
            });
            if (response.ok) {
                addInvoiceModal.hide();
                addInvoiceForm.reset();
                loadInvoices();
            } else {
                const error = await response.json();
                alert(error.message || 'Erreur lors de l\'ajout de la facture');
            }
        } catch (error) {
            alert('Erreur serveur');
        }
    });

    // Modifier une facture
    invoiceTableBody.addEventListener('click', async (e) => {
        if (e.target.closest('.edit-btn')) {
            const id = e.target.closest('.edit-btn').dataset.id;
            try {
                const response = await fetch(`/api/invoices/${id}`);
                const invoice = await response.json();
                document.getElementById('editInvoiceId').value = invoice.id;
                document.getElementById('editInvoiceClientId').value = invoice.clientId;
                document.getElementById('editInvoiceAmount').value = invoice.amount;
                document.getElementById('editInvoiceStatus').value = invoice.status;
                editInvoiceModal.show();
            } catch (error) {
                alert('Erreur lors du chargement des données de la facture');
            }
        }
    });

    editInvoiceForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(editInvoiceForm);
        const data = Object.fromEntries(formData);
        try {
            const response = await fetch(`/api/invoices/${data.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
            });
            if (response.ok) {
                editInvoiceModal.hide();
                loadInvoices();
            } else {
                const error = await response.json();
                alert(error.message || 'Erreur lors de la modification de la facture');
            }
        } catch (error) {
            alert('Erreur serveur');
        }
    });

    // Supprimer une facture
    invoiceTableBody.addEventListener('click', async (e) => {
        if (e.target.closest('.delete-btn')) {
            const id = e.target.closest('.delete-btn').dataset.id;
            if (confirm('Voulez-vous vraiment supprimer cette facture ?')) {
                try {
                    const response = await fetch(`/api/invoices/${id}`, { method: 'DELETE' });
                    if (response.ok) {
                        loadInvoices();
                    } else {
                        const error = await response.json();
                        alert(error.message || 'Erreur lors de la suppression de la facture');
                    }
                } catch (error) {
                    alert('Erreur serveur');
                }
            }
        }
    });

    loadClients();
    loadInvoices();
});