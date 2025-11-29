document.addEventListener('DOMContentLoaded', () => {
    const expenseTableBody = document.getElementById('expenseTableBody');
    const addExpenseForm = document.getElementById('addExpenseForm');
    const editExpenseForm = document.getElementById('editExpenseForm');
    const addExpenseModal = new bootstrap.Modal(document.getElementById('addExpenseModal'));
    const editExpenseModal = new bootstrap.Modal(document.getElementById('editExpenseModal'));
    const expenseSiteId = document.getElementById('expenseSiteId');
    const editExpenseSiteId = document.getElementById('editExpenseSiteId');

    // Charger les chantiers pour les menus déroulants
    async function loadSites() {
        try {
            const response = await fetch('/api/sites');
            const sites = await response.json();
            expenseSiteId.innerHTML = '<option value="">Sélectionner un chantier</option>';
            editExpenseSiteId.innerHTML = '<option value="">Sélectionner un chantier</option>';
            sites.forEach(site => {
                const option = `<option value="${site.id}">${site.name}</option>`;
                expenseSiteId.innerHTML += option;
                editExpenseSiteId.innerHTML += option;
            });
        } catch (error) {
            console.error('Erreur lors du chargement des chantiers:', error);
        }
    }

    // Charger les dépenses
    async function loadExpenses() {
        try {
            const response = await fetch('/api/expenses');
            const expenses = await response.json();
            expenseTableBody.innerHTML = '';
            expenses.forEach(expense => {
                const row = document.createElement('tr');
                row.innerHTML = `
                    <td>${expense.Site ? expense.Site.name : '-'}</td>
                    <td>${expense.description}</td>
                    <td>${expense.amount}</td>
                    <td>${new Date(expense.date).toLocaleDateString()}</td>
                    <td>
                        <button class="btn btn-sm btn-warning edit-btn" data-id="${expense.id}"><i class="fas fa-edit"></i></button>
                        <button class="btn btn-sm btn-danger delete-btn" data-id="${expense.id}"><i class="fas fa-trash"></i></button>
                    </td>
                `;
                expenseTableBody.appendChild(row);
            });
        } catch (error) {
            console.error('Erreur lors du chargement des dépenses:', error);
        }
    }

    // Ajouter une dépense
    addExpenseForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(addExpenseForm);
        const data = Object.fromEntries(formData);
        try {
            const response = await fetch('/api/expenses', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
            });
            if (response.ok) {
                addExpenseModal.hide();
                addExpenseForm.reset();
                loadExpenses();
            } else {
                const error = await response.json();
                alert(error.message || 'Erreur lors de l\'ajout de la dépense');
            }
        } catch (error) {
            alert('Erreur serveur');
        }
    });

    // Modifier une dépense
    expenseTableBody.addEventListener('click', async (e) => {
        if (e.target.closest('.edit-btn')) {
            const id = e.target.closest('.edit-btn').dataset.id;
            try {
                const response = await fetch(`/api/expenses/${id}`);
                const expense = await response.json();
                document.getElementById('editExpenseId').value = expense.id;
                document.getElementById('editExpenseSiteId').value = expense.siteId;
                document.getElementById('editExpenseDescription').value = expense.description;
                document.getElementById('editExpenseAmount').value = expense.amount;
                document.getElementById('editExpenseDate').value = expense.date.split('T')[0];
                editExpenseModal.show();
            } catch (error) {
                alert('Erreur lors du chargement des données de la dépense');
            }
        }
    });

    editExpenseForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(editExpenseForm);
        const data = Object.fromEntries(formData);
        try {
            const response = await fetch(`/api/expenses/${data.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
            });
            if (response.ok) {
                editExpenseModal.hide();
                loadExpenses();
            } else {
                const error = await response.json();
                alert(error.message || 'Erreur lors de la modification de la dépense');
            }
        } catch (error) {
            alert('Erreur serveur');
        }
    });

    // Supprimer une dépense
    expenseTableBody.addEventListener('click', async (e) => {
        if (e.target.closest('.delete-btn')) {
            const id = e.target.closest('.delete-btn').dataset.id;
            if (confirm('Voulez-vous vraiment supprimer cette dépense ?')) {
                try {
                    const response = await fetch(`/api/expenses/${id}`, { method: 'DELETE' });
                    if (response.ok) {
                        loadExpenses();
                    } else {
                        const error = await response.json();
                        alert(error.message || 'Erreur lors de la suppression de la dépense');
                    }
                } catch (error) {
                    alert('Erreur serveur');
                }
            }
        }
    });

    loadSites();
    loadExpenses();
});