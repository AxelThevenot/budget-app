// --- Data Persistence ---
const saveData = () => {
    localStorage.setItem('budgetAppData', JSON.stringify(state));
};

const loadData = () => {
    const data = localStorage.getItem('budgetAppData');
    if (data) {
        state = JSON.parse(data);
        if (!state.dashboardFilters) {
             state.dashboardFilters = { person: 'all', accounts: [] };
        }
    }
};

// #region Event Listeners
document.addEventListener('DOMContentLoaded', () => {
    Chart.register(ChartDataLabels);

    loadData();
    renderAll();
    populateFormDropdowns('trans');
    document.getElementById('trans-date').valueAsDate = new Date();


    document.getElementById('main-nav')?.addEventListener('click', (e) => {
        if (e.target.matches('.nav-link')) {
            state.currentView = e.target.dataset.view;
            renderAll();
        }
    });

    document.getElementById('add-transaction-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const categoryName = document.getElementById('trans-category').value;
        const newTransaction = {
            id: Date.now(),
            date: document.getElementById('trans-date').value,
            description: document.getElementById('trans-desc').value,
            amount: parseFloat(document.getElementById('trans-amount').value),
            category: categoryName,
            subcategory: document.getElementById('trans-subcategory').value,
            payer: document.getElementById('trans-payer').value,
            account: document.getElementById('trans-account').value,
        };
        if (!newTransaction.subcategory) {
             showModal("Veuillez sélectionner une sous-catégorie valide.", [{text: 'OK', class: 'bg-lime-700 text-white font-bold py-2 px-4 rounded-lg'}]);
            return;
        }
        state.transactions.push(newTransaction);
        e.target.reset();
        document.getElementById('trans-date').valueAsDate = new Date();
        populateFormDropdowns('trans');
        saveData();
        renderAll();
    });

    document.getElementById('planning-container')?.addEventListener('change', (e) => {
        if (e.target.matches('.budget-item-desc, .budget-item-subcategory, .budget-item-repartition, .budget-item-amount')) {
            const row = e.target.closest('tr');
            const id = row.dataset.id;
            const month = state.currentMonth;
            const budgetItem = state.budgets[month].find(item => item.id == id);

            if (budgetItem) {
                budgetItem.description = row.querySelector('.budget-item-desc').value;
                budgetItem.subcategory = row.querySelector('.budget-item-subcategory').value;
                budgetItem.repartition = row.querySelector('.budget-item-repartition').value;
                budgetItem.amount = parseFloat(row.querySelector('.budget-item-amount').value) || 0;

                renderPlanning(month);
                saveData();
            }
        }
    });

    document.getElementById('planning-container')?.addEventListener('click', e => {
        if (e.target.matches('.delete-budget-item')) {
            const row = e.target.closest('tr');
            const id = row.dataset.id;
            const month = state.currentMonth;
            state.budgets[month] = state.budgets[month].filter(item => item.id != id);
            renderPlanning(month);
            saveData();
        } else if (e.target.matches('.add-budget-item-btn')) {
            const month = state.currentMonth;
            const categoryName = e.target.dataset.category;
            const category = state.config.categories.find(c => c.name === categoryName);
            if (!category) return;

            if (!state.budgets[month]) state.budgets[month] = [];
            state.budgets[month].push({
                id: Date.now(),
                description: '',
                subcategory: category.subcategories[0],
                amount: 0,
                repartition: 'PRORATA'
            });
            renderPlanning(month);
            saveData();
        } else if (e.target.matches('#prefill-budget-btn')) {
            const month = state.currentMonth;
            if (!state.budgets[month]) state.budgets[month] = [];

            const lastMonthDate = new Date(month.split(' ')[1], getMonthIndex(month.split(' ')[0]) - 1, 1);
            const lastMonthKey = getMonthYear(lastMonthDate);
            const lastMonthBudget = state.budgets[lastMonthKey];

            if (lastMonthBudget) {
                state.budgets[month] = lastMonthBudget.map(item => ({...item, id: Date.now() + Math.random()}));
            } else {
                // Prefill with default categories if no previous month
                const defaultItems = [];
                state.config.categories.forEach(cat => {
                    if (cat.type !== 'Revenus' && cat.type !== 'Virement') {
                        defaultItems.push({
                            id: Date.now() + Math.random(),
                            description: cat.subcategories[0],
                            subcategory: cat.subcategories[0],
                            amount: 0,
                            repartition: 'PRORATA'
                        });
                    }
                });
                state.budgets[month] = defaultItems;
            }
            state.planningLocked[month] = false;
            renderPlanning(month);
            saveData();
        }
    });

    document.getElementById('planning-lock-btn')?.addEventListener('click', () => {
        const month = state.currentMonth;
        state.planningLocked[month] = !state.planningLocked[month];
        renderPlanning(month);
        saveData();
    });

    document.getElementById('transactions-table-body')?.addEventListener('click', (e) => {
        const row = e.target.closest('.transaction-row');
        if (row) {
            openEditTransactionModal(parseInt(row.dataset.id));
        }
    });

    document.getElementById('edit-transaction-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const id = parseInt(document.getElementById('edit-trans-id').value);
        const transaction = state.transactions.find(t => t.id === id);
        if (transaction) {
            transaction.date = document.getElementById('edit-trans-date').value;
            transaction.description = document.getElementById('edit-trans-desc').value;
            transaction.amount = parseFloat(document.getElementById('edit-trans-amount').value);
            transaction.category = document.getElementById('edit-trans-category').value;
            transaction.subcategory = document.getElementById('edit-trans-subcategory').value;
            transaction.payer = document.getElementById('edit-trans-payer').value;
            transaction.account = document.getElementById('edit-trans-account').value;
        }
        saveData();
        renderAll();
        closeEditTransactionModal();
    });

    document.getElementById('cancel-edit-btn')?.addEventListener('click', closeEditTransactionModal);
    document.getElementById('delete-transaction-btn')?.addEventListener('click', () => {
        const id = parseInt(document.getElementById('edit-trans-id').value);
        showModal("Êtes-vous sûr de vouloir supprimer cette transaction ?", [
            { text: 'Annuler', class: 'bg-slate-200 text-slate-800 font-bold py-2 px-4 rounded-lg' },
            { text: 'Supprimer', class: 'bg-red-600 text-white font-bold py-2 px-4 rounded-lg', callback: () => {
                state.transactions = state.transactions.filter(t => t.id !== id);
                saveData();
                renderAll();
                closeEditTransactionModal();
            }}
        ]);
    });

    document.getElementById('add-transfer-form')?.addEventListener('submit', e => {
        e.preventDefault();
        const newTransfer = {
            id: Date.now(),
            date: document.getElementById('transfer-date').value,
            description: document.getElementById('transfer-desc').value,
            amount: parseFloat(document.getElementById('transfer-amount').value),
            category: 'Virements Internes',
            subcategory: document.getElementById('transfer-subcategory').value,
            payer: document.getElementById('transfer-from-account').value,
            account: document.getElementById('transfer-to-account').value,
        };
        state.transactions.push(newTransfer);
        e.target.reset();
        document.getElementById('transfer-date').valueAsDate = new Date();
        saveData();
        renderAll();
    });

    document.getElementById('transfers-table-body')?.addEventListener('click', (e) => {
        const row = e.target.closest('.transfer-row');
        if (row) {
            openEditTransferModal(parseInt(row.dataset.id));
        }
    });

     document.getElementById('edit-transfer-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const id = parseInt(document.getElementById('edit-transfer-id').value);
        const transfer = state.transactions.find(t => t.id === id);
        if (transfer) {
            transfer.date = document.getElementById('edit-transfer-date').value;
            transfer.description = document.getElementById('edit-transfer-desc').value;
            transfer.amount = parseFloat(document.getElementById('edit-transfer-amount').value);
            transfer.subcategory = document.getElementById('edit-transfer-subcategory').value;
            transfer.payer = document.getElementById('edit-transfer-from-account').value;
            transfer.account = document.getElementById('edit-transfer-to-account').value;
        }
        saveData();
        renderAll();
        closeEditTransferModal();
    });

    document.getElementById('cancel-edit-transfer-btn')?.addEventListener('click', closeEditTransferModal);
    document.getElementById('delete-transfer-btn')?.addEventListener('click', () => {
        const id = parseInt(document.getElementById('edit-transfer-id').value);
        showModal("Êtes-vous sûr de vouloir supprimer ce virement ?", [
            { text: 'Annuler', class: 'bg-slate-200 text-slate-800 font-bold py-2 px-4 rounded-lg' },
            { text: 'Supprimer', class: 'bg-red-600 text-white font-bold py-2 px-4 rounded-lg', callback: () => {
                state.transactions = state.transactions.filter(t => t.id !== id);
                saveData();
                renderAll();
                closeEditTransferModal();
            }}
        ]);
    });

    document.getElementById('save-config-btn')?.addEventListener('click', () => {
        state.config.people[0] = document.getElementById('person1-name').value;
        state.config.people[1] = document.getElementById('person2-name').value;

        const newAccounts = [];
        document.querySelectorAll('.config-account-name').forEach(input => {
            const index = input.dataset.index;
            const repartition = document.querySelector(`.config-account-repartition[data-index="${index}"]`).value;
            newAccounts.push({ name: input.value, repartition: repartition });
        });
        state.config.accounts = newAccounts;

        const newCategories = [];
        document.querySelectorAll('.config-category-name').forEach(input => {
            const index = input.dataset.index;
            const type = document.querySelector(`.config-category-type[data-index="${index}"]`).value;
            const subcategoryInputs = document.querySelectorAll(`div[data-cat-index="${index}"] .config-subcategory-name`);
            const subcategories = Array.from(subcategoryInputs).map(scInput => scInput.value).filter(sc => sc.trim() !== '');
            newCategories.push({ name: input.value, type: type, subcategories: subcategories });
        });
        state.config.categories = newCategories;

        // Update repartition modes with new names
        state.config.repartitionModes = ['PRORATA', 'EGAL', `Personnel (${state.config.people[0]})`, `Personnel (${state.config.people[1]})`];

        saveData();
        renderAll();
        showModal("Configuration sauvegardée !", [{text: 'OK', class: 'bg-lime-700 text-white font-bold py-2 px-4 rounded-lg'}]);
    });

    document.getElementById('add-account-btn')?.addEventListener('click', () => {
        state.config.accounts.push({ name: 'Nouveau Compte', repartition: 'EGAL' });
        renderConfig();
    });

    document.getElementById('add-category-btn')?.addEventListener('click', () => {
        state.config.categories.push({ name: 'Nouvelle Catégorie', type: 'Dépenses Variables', subcategories: ['Nouvelle sous-catégorie'] });
        renderConfig();
    });

    document.getElementById('config-categories-container')?.addEventListener('change', e => {
        if (e.target.matches('.add-subcategory-input') && e.target.value.trim() !== '') {
            const catIndex = e.target.dataset.catIndex;
            state.config.categories[catIndex].subcategories.push(e.target.value.trim());
            e.target.value = '';
            renderConfig();
        }
    });
     document.getElementById('config-categories-container')?.addEventListener('click', e => {
        if (e.target.matches('.delete-subcategory-btn')) {
            const catIndex = e.target.closest('[data-cat-index]').dataset.catIndex;
            const subcatIndex = e.target.closest('.flex').querySelector('.config-subcategory-name').dataset.subcatIndex;
            state.config.categories[catIndex].subcategories.splice(subcatIndex, 1);
            renderConfig();
        }
    });

    document.getElementById('dashboard-person-filter')?.addEventListener('click', e => {
        if (e.target.matches('.filter-btn')) {
            state.dashboardFilters.person = e.target.dataset.person;
            renderDashboard(state.currentMonth);
        }
    });

    document.getElementById('dashboard-account-filter')?.addEventListener('change', e => {
        if (e.target.matches('.dashboard-account-checkbox')) {
            const accountName = e.target.dataset.account;
            if (e.target.checked) {
                state.dashboardFilters.accounts.push(accountName);
            } else {
                state.dashboardFilters.accounts = state.dashboardFilters.accounts.filter(acc => acc !== accountName);
            }
            renderDashboard(state.currentMonth);
        }
    });
});
// #endregion
