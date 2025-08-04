// --- Data Persistence ---
const saveData = () => {
    localStorage.setItem('budgetAppData', JSON.stringify(state));
};

const loadData = () => {
    const data = localStorage.getItem('budgetAppData');
    if (data) {
        state = JSON.parse(data);
        migrateState(); // Ensure data structure is up to date
        if (!state.dashboardFilters) {
             state.dashboardFilters = { person: 'all', accounts: [] };
        }
    }
};

const migrateState = () => {
    // Add '(Autres)' to subcategories if it doesn't exist
    if (state.config && state.config.categories) {
        state.config.categories.forEach(cat => {
            if (!cat.subcategories.includes('(Autres)')) {
                cat.subcategories.push('(Autres)');
            }
        });
    }
};

// #region Config Propagation
// No longer needed, the logic is handled by the UI layer
// #endregion

const isCategoryUsed = (categoryName) => {
    const category = state.config.categories.find(c => c.name === categoryName);
    if (!category) return false;

    const subcategories = category.subcategories;
    const isUsedInTransactions = state.transactions.some(t => t.category === categoryName);
    const isUsedInBudgets = Object.values(state.budgets).flat().some(b => subcategories.includes(b.subcategory));

    return isUsedInTransactions || isUsedInBudgets;
};

// #endregion

// #region Event Listeners
document.addEventListener('DOMContentLoaded', () => {
    Chart.register(ChartDataLabels);

    loadData();
    renderAll();
    // Populate original form
    populateFormDropdowns('trans');
    document.getElementById('trans-date').valueAsDate = new Date();
    // Populate transfer form
    populateTransferForm();
    document.getElementById('transfer-date').valueAsDate = new Date();


    document.getElementById('main-nav')?.addEventListener('click', (e) => {
        if (e.target.matches('.nav-link')) {
            state.currentView = e.target.dataset.view;
            renderAll();
        }
    });

    document.getElementById('add-transaction-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const categoryName = document.getElementById('trans-category').value;
        const category = state.config.categories.find(c => c.name === categoryName);
        const type = category ? category.type : '';
        const isTransfer = type === 'Virements Internes';

        const newTransaction = {
            id: Date.now(),
            date: document.getElementById('trans-date').value,
            description: document.getElementById('trans-desc').value,
            amount: parseFloat(document.getElementById('trans-amount').value),
            category: categoryName,
            subcategory: document.getElementById('trans-subcategory').value,
            fromAccount: document.getElementById('trans-from-account').value,
            toAccount: document.getElementById('trans-to-account').value,
            author: isTransfer ? 'N/A' : document.getElementById('trans-author').value,
            repartition: isTransfer ? 'EGAL' : document.getElementById('trans-repartition').value,
        };

        if (!newTransaction.subcategory) {
            showModal("Veuillez sélectionner une sous-catégorie valide.", [{text: 'OK', class: 'bg-lime-700 text-white font-bold py-2 px-4 rounded-lg'}]);
            return;
        }
        if (isTransfer && newTransaction.fromAccount === newTransaction.toAccount) {
            showModal("Un virement doit s'effectuer entre deux comptes différents.", [{text: 'OK', class: 'bg-lime-700 text-white font-bold py-2 px-4 rounded-lg'}]);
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
        } else if (e.target.matches('#create-empty-budget-btn')) {
            const month = state.currentMonth;
            state.budgets[month] = [];
            state.planningLocked[month] = true;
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
                showModal("Aucun budget trouvé pour le mois précédent.", [{text: 'OK', class: 'bg-lime-700 text-white font-bold py-2 px-4 rounded-lg'}]);
            }
            state.planningLocked[month] = true;
            renderPlanning(month);
            saveData();
        } else if (e.target.closest('.add-unbudgeted-item')) {
            const row = e.target.closest('.add-unbudgeted-item');
            const month = state.currentMonth;
            const categoryName = row.dataset.category;
            const subcategoryName = row.dataset.subcategory;
            const category = state.config.categories.find(c => c.name === categoryName);
            if (!category) return;

            if (!state.budgets[month]) state.budgets[month] = [];
            state.budgets[month].push({
                id: Date.now(),
                description: subcategoryName,
                subcategory: subcategoryName,
                amount: 0,
                repartition: 'PRORATA'
            });
            renderPlanning(month);
            saveData();
        }
    });

    saveData();
        renderAll();
    });

    document.getElementById('add-transaction-form-alt')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const categoryName = document.getElementById('trans-category-alt').value;
        const category = state.config.categories.find(c => c.name === categoryName);
        const type = category ? category.type : '';
        const isTransfer = type === 'Virement';

        const newTransaction = {
            id: Date.now(),
            date: document.getElementById('trans-date-alt').value,
            description: document.getElementById('trans-desc-alt').value,
            amount: parseFloat(document.getElementById('trans-amount-alt').value),
            category: categoryName,
            subcategory: document.getElementById('trans-subcategory-alt').value,
            fromAccount: document.getElementById('trans-from-account-alt').value,
            toAccount: document.getElementById('trans-to-account-alt').value,
            author: isTransfer ? 'N/A' : document.getElementById('trans-author-alt').value,
            repartition: isTransfer ? 'EGAL' : document.getElementById('trans-repartition-alt').value,
        };

        if (!newTransaction.subcategory) {
            showModal("Veuillez sélectionner une sous-catégorie valide.", [{text: 'OK', class: 'bg-lime-700 text-white font-bold py-2 px-4 rounded-lg'}]);
            return;
        }
        if (isTransfer && newTransaction.fromAccount === newTransaction.toAccount) {
            showModal("Un virement doit s'effectuer entre deux comptes différents.", [{text: 'OK', class: 'bg-lime-700 text-white font-bold py-2 px-4 rounded-lg'}]);
            return;
        }

        state.transactions.push(newTransaction);
        e.target.reset();
        document.getElementById('trans-date-alt').valueAsDate = new Date();
        populateFormDropdowns('trans-alt');
        saveData();
        renderAll();
    });

    document.getElementById('add-transfer-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const fromAccountName = document.getElementById('transfer-from-account').value;
        const fromAccountConfig = state.config.accounts.find(a => a.name === fromAccountName);

        const newTransfer = {
            id: Date.now(),
            date: document.getElementById('transfer-date').value,
            description: document.getElementById('transfer-desc').value,
            amount: parseFloat(document.getElementById('transfer-amount').value),
            category: 'Virements Internes',
            subcategory: 'Virement', // Default subcategory for transfers
            fromAccount: fromAccountName,
            toAccount: document.getElementById('transfer-to-account').value,
            author: document.getElementById('transfer-author').value,
            repartition: fromAccountConfig?.repartition || 'EGAL',
        };

        if (newTransfer.fromAccount === newTransfer.toAccount) {
            showModal("Un virement doit s'effectuer entre deux comptes différents.", [{text: 'OK', class: 'bg-lime-700 text-white font-bold py-2 px-4 rounded-lg'}]);
            return;
        }

        state.transactions.push(newTransfer);
        e.target.reset();
        document.getElementById('transfer-date').valueAsDate = new Date();
        populateTransferForm(); // Use a dedicated populator
        saveData();
        renderAll();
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
        const category = state.config.categories.find(c => c.name === document.getElementById('edit-trans-category').value);
        const isTransfer = category && category.type === 'Virement';

        if (transaction) {
            transaction.date = document.getElementById('edit-trans-date').value;
            transaction.description = document.getElementById('edit-trans-desc').value;
            transaction.amount = parseFloat(document.getElementById('edit-trans-amount').value);
            transaction.category = document.getElementById('edit-trans-category').value;
            transaction.subcategory = document.getElementById('edit-trans-subcategory').value;
            transaction.fromAccount = document.getElementById('edit-trans-from-account').value;
            transaction.toAccount = document.getElementById('edit-trans-to-account').value;
            transaction.author = isTransfer ? 'N/A' : document.getElementById('edit-trans-author').value;
            transaction.repartition = isTransfer ? 'EGAL' : document.getElementById('edit-trans-repartition').value;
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

    // --- CONFIG SAVE LISTENERS ---
    document.getElementById('save-config-people-btn')?.addEventListener('click', () => {
        state.config.people = [
            document.getElementById('person1-name').value,
            document.getElementById('person2-name').value
        ];
        // No data propagation needed anymore. The UI will handle the name display.
        saveData();
        renderAll(); // Refresh the entire UI to display new names
        showModal("Noms sauvegardés !", [{text: 'OK', class: 'bg-lime-700 text-white font-bold py-2 px-4 rounded-lg'}]);
    });

    document.getElementById('save-config-accounts-btn')?.addEventListener('click', () => {
        const oldAccounts = JSON.parse(JSON.stringify(state.config.accounts));
        const newAccounts = [];
        let error = false;

        document.querySelectorAll('.config-account-name').forEach((input, index) => {
            const repartition = document.querySelector(`.config-account-repartition[data-index="${index}"]`).value;
            newAccounts.push({ name: input.value, repartition: repartition });

            const oldAccount = oldAccounts[index];
            if (oldAccount && oldAccount.repartition !== repartition) {
                const isUsed = state.transactions.some(t => t.fromAccount === oldAccount.name || t.toAccount === oldAccount.name);
                if (isUsed) {
                    showModal(`Impossible de modifier la répartition du compte "${oldAccount.name}" car il est utilisé.`, [{text: 'OK', class: 'bg-lime-700 text-white font-bold py-2 px-4 rounded-lg'}]);
                    error = true;
                }
            }
        });

        if (error) {
            renderConfig(); // Re-render to show original values
            return;
        }

        propagateAccountNameChanges(oldAccounts, newAccounts);
        state.config.accounts = newAccounts;
        saveData();
        renderAll();
        showModal("Comptes sauvegardés !", [{text: 'OK', class: 'bg-lime-700 text-white font-bold py-2 px-4 rounded-lg'}]);
    });

    document.getElementById('save-config-categories-btn')?.addEventListener('click', () => {
        const oldCategories = JSON.parse(JSON.stringify(state.config.categories));
        const newCategories = [];
        let error = false;

        document.querySelectorAll('.config-category-name').forEach((input, index) => {
            const type = document.querySelector(`.config-category-type[data-index="${index}"]`).value;
            const subcategoryInputs = document.querySelectorAll(`div[data-cat-index="${index}"] .config-subcategory-name`);
            const subcategories = Array.from(subcategoryInputs).map(scInput => scInput.value).filter(sc => sc.trim() !== '');
            newCategories.push({ name: input.value, type: type, subcategories: subcategories });

            const oldCategory = oldCategories[index];
            if (oldCategory && oldCategory.type !== type) {
                if (isCategoryUsed(oldCategory.name)) {
                    showModal(`Impossible de modifier le type de la catégorie "${oldCategory.name}" car elle est utilisée.`, [{text: 'OK', class: 'bg-lime-700 text-white font-bold py-2 px-4 rounded-lg'}]);
                    error = true;
                }
            }
        });

        if (error) {
            renderConfig(); // Re-render to show original values
            return;
        }

        propagateCategoryNameChanges(oldCategories, newCategories);
        propagateSubCategoryNameChanges(oldCategories, newCategories);
        state.config.categories = newCategories;
        saveData();
        renderAll();
        showModal("Catégories sauvegardées !", [{text: 'OK', class: 'bg-lime-700 text-white font-bold py-2 px-4 rounded-lg'}]);
    });


    document.getElementById('config-accounts-container')?.addEventListener('click', e => {
        if (e.target.matches('.delete-account-btn')) {
            const accountName = e.target.dataset.accountName;
            const isUsed = state.transactions.some(t => t.fromAccount === accountName || t.toAccount === accountName);

            if (isUsed) {
                showModal(`Le compte "${accountName}" est utilisé dans des transactions et ne peut pas être supprimé.`, [{text: 'OK', class: 'bg-lime-700 text-white font-bold py-2 px-4 rounded-lg'}]);
                return;
            }

            showModal(`Êtes-vous sûr de vouloir supprimer le compte "${accountName}" ?`, [
                { text: 'Annuler', class: 'bg-slate-200 text-slate-800 font-bold py-2 px-4 rounded-lg' },
                { text: 'Supprimer', class: 'bg-red-600 text-white font-bold py-2 px-4 rounded-lg', callback: () => {
                    state.config.accounts = state.config.accounts.filter(acc => acc.name !== accountName);
                    saveData();
                    renderConfig();
                }}
            ]);
        }
    });

    document.getElementById('add-account-btn')?.addEventListener('click', () => {
        state.config.accounts.push({ name: 'Nouveau Compte', repartition: 'EGAL' });
        renderConfig();
    });

    document.getElementById('add-category-btn')?.addEventListener('click', () => {
        state.config.categories.push({ name: 'Nouvelle Catégorie', type: 'Dépenses Variables', subcategories: ['Nouvelle sous-catégorie', '(Autres)'] });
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
            const subcatName = e.target.closest('.flex').querySelector('.config-subcategory-name').value;

            if (subcatName === '(Autres)') return;

            const isUsedInTransactions = state.transactions.some(t => t.subcategory === subcatName);
            const isUsedInBudgets = Object.values(state.budgets).flat().some(b => b.subcategory === subcatName);

            if (isUsedInTransactions || isUsedInBudgets) {
                showModal(`Voulez-vous vraiment supprimer la sous-catégorie "${subcatName}" ? Toutes les transactions et budgets associés seront déplacés vers "(Autres)".`, [
                    { text: 'Annuler', class: 'bg-slate-200 text-slate-800 font-bold py-2 px-4 rounded-lg' },
                    { text: 'Confirmer', class: 'bg-red-600 text-white font-bold py-2 px-4 rounded-lg', callback: () => {
                        // Move data to '(Autres)'
                        state.transactions.forEach(t => {
                            if (t.subcategory === subcatName) {
                                t.subcategory = '(Autres)';
                            }
                        });
                        Object.values(state.budgets).forEach(monthBudget => {
                            monthBudget.forEach(item => {
                                if (item.subcategory === subcatName) {
                                    item.subcategory = '(Autres)';
                                }
                            });
                        });

                        // Delete subcategory
                        state.config.categories[catIndex].subcategories = state.config.categories[catIndex].subcategories.filter(sc => sc !== subcatName);
                        saveData();
                        renderConfig();
                    }}
                ]);
            } else {
                // Not used, just delete it
                state.config.categories[catIndex].subcategories = state.config.categories[catIndex].subcategories.filter(sc => sc !== subcatName);
                saveData();
                renderConfig();
            }
        } else if (e.target.matches('.delete-category-btn')) {
            const categoryName = e.target.dataset.categoryName;
            if (isCategoryUsed(categoryName)) {
                showModal(`La catégorie "${categoryName}" est utilisée et ne peut pas être supprimée.`, [{text: 'OK', class: 'bg-lime-700 text-white font-bold py-2 px-4 rounded-lg'}]);
                return;
            }

            showModal(`Êtes-vous sûr de vouloir supprimer la catégorie "${categoryName}" ?`, [
                { text: 'Annuler', class: 'bg-slate-200 text-slate-800 font-bold py-2 px-4 rounded-lg' },
                { text: 'Supprimer', class: 'bg-red-600 text-white font-bold py-2 px-4 rounded-lg', callback: () => {
                    state.config.categories = state.config.categories.filter(c => c.name !== categoryName);
                    saveData();
                    renderConfig();
                }}
            ]);
        }
    });

    document.getElementById('dashboard-period-toggle')?.addEventListener('click', e => {
        if (e.target.matches('.period-btn')) {
            state.dashboardPeriod = e.target.dataset.period;
            // Update active class
            document.querySelectorAll('.period-btn').forEach(btn => btn.classList.remove('active'));
            e.target.classList.add('active');
            renderDashboard();
        }
    });

    document.getElementById('dashboard-person-filter')?.addEventListener('click', e => {
        if (e.target.matches('.filter-btn')) {
            state.dashboardFilters.person = e.target.dataset.person;
            renderDashboard();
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
            renderDashboard();
        }
    });
;
