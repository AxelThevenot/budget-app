/**
 * @file Fichier principal de la logique applicative.
 * Gère la persistance des données, les calculs complexes et les écouteurs d'événements globaux.
 */

// --- Data Persistence ---

/**
 * Sauvegarde l'état complet de l'application dans le localStorage du navigateur.
 * La clé utilisée est 'budgetAppData'.
 */
const saveData = () => {
    localStorage.setItem('budgetAppData', JSON.stringify(state));
};

/**
 * Charge l'état de l'application depuis le localStorage.
 * Si des données existent, elles sont parsées et remplacent l'état actuel.
 * Appelle ensuite `migrateState` pour assurer la compatibilité avec la version actuelle du code.
 */
const loadData = () => {
    const data = localStorage.getItem('budgetAppData');
    if (data) {
        state = JSON.parse(data);
    }
    migrateState();
};

/**
 * Assure que la structure de l'état chargé est à jour avec les nouvelles propriétés
 * ou les valeurs par défaut qui auraient pu être ajoutées dans le code.
 * Cela évite les erreurs dues à un état obsolète après une mise à jour de l'application.
 */
const migrateState = () => {
    const defaultDashboardFilters = { person: 'all', account: 'all', text: '', category: 'all', repartition: 'all' };
    const defaultTransactionFilters = { text: '', person: 'all', account: 'all', category: 'all', repartition: 'all' };

    state.dashboardFilters = { ...defaultDashboardFilters, ...state.dashboardFilters };
    if (state.dashboardFilters.accounts !== undefined) {
        delete state.dashboardFilters.accounts;
    }
    state.transactionFilters = { ...defaultTransactionFilters, ...state.transactionFilters };
    state.currentView = state.currentView || 'dashboard';
    state.currentMonth = state.currentMonth || getMonthYear(new Date());
    state.dashboardPeriod = state.dashboardPeriod || 'monthly';
    state.transactionsViewPeriod = state.transactionsViewPeriod || 'monthly';
    state.planningLocked = state.planningLocked || {};
    state.config = state.config || {};
    state.dashboardChartState = state.dashboardChartState || { selectedType: null, selectedCategory: null };

    // Assure que la sous-catégorie '(Autres)' existe pour chaque catégorie.
    if (state.config.categories) {
        state.config.categories.forEach(cat => {
            if (!cat.subcategories.includes('(Autres)')) {
                cat.subcategories.push('(Autres)');
            }
        });
    }
};

// --- Data Calculation ---

/**
 * Calcule toutes les données nécessaires pour l'affichage du tableau de bord.
 * @param {boolean} isAnnual - Si true, les calculs portent sur l'année entière, sinon sur le mois courant.
 * @param {string} currentMonth - Le mois courant (ex: "Juillet 2025").
 * @param {object} filters - L'objet contenant les filtres actifs pour le tableau de bord.
 * @returns {object} Un objet contenant toutes les données agrégées et structurées pour les différents composants du dashboard.
 */
const getDashboardData = (isAnnual, currentMonth, filters) => {
    const allTransactions = state.transactions;
    const budgetItems = isAnnual ? Object.values(state.budgets).flat() : state.budgets[currentMonth] || [];

    // Applique les filtres sur les transactions
    let filteredTransactions = allTransactions.filter(t => t.subcategory !== '(Rééquilibrage)');
    if (!isAnnual) {
        filteredTransactions = filteredTransactions.filter(t => getMonthYear(new Date(t.date)) === currentMonth);
    }
    if (filters) {
        if (filters.text) filteredTransactions = filteredTransactions.filter(t => t.description.toLowerCase().includes(filters.text.toLowerCase()));
        if (filters.category !== 'all') filteredTransactions = filteredTransactions.filter(t => t.category === filters.category);
        if (filters.repartition !== 'all') filteredTransactions = filteredTransactions.filter(t => t.repartition === filters.repartition);
        if (filters.account !== 'all') filteredTransactions = filteredTransactions.filter(t => t.fromAccount === filters.account || t.toAccount === filters.account);
        if (filters.person !== 'all') filteredTransactions = filteredTransactions.filter(t => t.author === filters.person);
    }

    // Calcule les KPIs principaux
    const totalIncome = filteredTransactions.filter(t => getCatType(t.category) === 'Revenus').reduce((s, t) => s + t.amount, 0);
    const totalExpenses = filteredTransactions.filter(t => ['Frais Fixes', 'Dépenses Variables', 'Crédits / Dettes'].includes(getCatType(t.category))).reduce((s, t) => s + t.amount, 0);
    const totalPlannedSavings = filteredTransactions.filter(t => getCatType(t.category) === 'Epargne & Investissement').reduce((s, t) => s + t.amount, 0);
    const remainder = totalIncome - totalExpenses - totalPlannedSavings;
    const totalSavings = totalPlannedSavings + remainder;

    // Construit la structure hiérarchique pour la vue "Budget Restant"
    const hierarchicalData = {};
    const relevantTypes = state.config.types.filter(t => !['Revenus', 'Virement'].includes(t));
    relevantTypes.forEach(type => {
        hierarchicalData[type] = { budgeted: 0, actual: 0, categories: {} };
        state.config.categories.filter(c => c.type === type).forEach(cat => {
            hierarchicalData[type].categories[cat.name] = { budgeted: 0, actual: 0, subcategories: {} };
            cat.subcategories.forEach(subcat => {
                hierarchicalData[type].categories[cat.name].subcategories[subcat] = { budgeted: 0, actual: 0 };
            });
        });
    });

    // Remplit la structure avec les données budgétées et réelles
    budgetItems.forEach(item => {
        const catInfo = state.config.categories.find(c => c.subcategories.includes(item.subcategory));
        if (catInfo && relevantTypes.includes(catInfo.type)) {
            const { type, name: category } = catInfo;
            hierarchicalData[type].categories[category].subcategories[item.subcategory].budgeted += item.amount;
        }
    });
    filteredTransactions.forEach(item => {
        const catInfo = state.config.categories.find(c => c.name === item.category);
        if (catInfo && relevantTypes.includes(catInfo.type)) {
            const { type, name: category } = catInfo;
            if (hierarchicalData[type].categories[category].subcategories[item.subcategory]) {
                hierarchicalData[type].categories[category].subcategories[item.subcategory].actual += item.amount;
            }
        }
    });

    // Agrège les totaux pour les catégories et les types
    Object.keys(hierarchicalData).forEach(type => {
        Object.keys(hierarchicalData[type].categories).forEach(category => {
            let catBudgeted = 0, catActual = 0;
            Object.keys(hierarchicalData[type].categories[category].subcategories).forEach(subcat => {
                catBudgeted += hierarchicalData[type].categories[category].subcategories[subcat].budgeted;
                catActual += hierarchicalData[type].categories[category].subcategories[subcat].actual;
            });
            hierarchicalData[type].categories[category].budgeted = catBudgeted;
            hierarchicalData[type].categories[category].actual = catActual;
        });
        let typeBudgeted = 0, typeActual = 0;
        Object.values(hierarchicalData[type].categories).forEach(cat => {
            typeBudgeted += cat.budgeted;
            typeActual += cat.actual;
        });
        hierarchicalData[type].budgeted = typeBudgeted;
        hierarchicalData[type].actual = typeActual;
    });

    // Calcule les données pour le graphique "Bilan par Personne"
    const p1Name = state.config.people[0];
    const p2Name = state.config.people[1];
    const periodTransactions = (isAnnual ? allTransactions : allTransactions.filter(t => getMonthYear(new Date(t.date)) === currentMonth)).filter(t => t.subcategory !== '(Rééquilibrage)');
    const incomeP1All = periodTransactions.filter(t => getCatType(t.category) === 'Revenus' && t.author === p1Name).reduce((sum, t) => sum + t.amount, 0);
    const incomeP2All = periodTransactions.filter(t => getCatType(t.category) === 'Revenus' && t.author === p2Name).reduce((sum, t) => sum + t.amount, 0);
    const totalIncomeAll = incomeP1All + incomeP2All;
    const prorataP1 = totalIncomeAll > 0 ? incomeP1All / totalIncomeAll : 0.5;

    const expensesBreakdown = { p1Personal: 0, p2Personal: 0, p1Common: 0, p2Common: 0, p1Epargne: 0, p2Epargne: 0 };
    filteredTransactions.filter(t => !['Revenus', 'Virement'].includes(getCatType(t.category))).forEach(t => {
        const type = getCatType(t.category);
        const amount = t.amount;
        if (type === 'Epargne & Investissement') {
            if (t.repartition === 'Personnel P1') expensesBreakdown.p1Epargne += amount;
            else if (t.repartition === 'Personnel P2') expensesBreakdown.p2Epargne += amount;
        } else {
            if (t.repartition === 'Personnel P1') expensesBreakdown.p1Personal += amount;
            else if (t.repartition === 'Personnel P2') expensesBreakdown.p2Personal += amount;
            else if (t.repartition === 'EGAL') {
                expensesBreakdown.p1Common += amount / 2;
                expensesBreakdown.p2Common += amount / 2;
            } else if (t.repartition === 'PRORATA') {
                expensesBreakdown.p1Common += amount * prorataP1;
                expensesBreakdown.p2Common += amount * (1 - prorataP1);
            }
        }
    });

    const incomeP1Filtered = filteredTransactions.filter(t => getCatType(t.category) === 'Revenus' && t.author === p1Name).reduce((sum, t) => sum + t.amount, 0);
    const incomeP2Filtered = filteredTransactions.filter(t => getCatType(t.category) === 'Revenus' && t.author === p2Name).reduce((sum, t) => sum + t.amount, 0);
    const totalExpensesP1 = expensesBreakdown.p1Personal + expensesBreakdown.p1Common + expensesBreakdown.p1Epargne;
    const totalExpensesP2 = expensesBreakdown.p2Personal + expensesBreakdown.p2Common + expensesBreakdown.p2Epargne;

    const personalBreakdownData = {
        labels: [p1Name, p2Name],
        datasets: [
            { label: 'Dépenses Communes', data: [roundToCent(expensesBreakdown.p1Common), roundToCent(expensesBreakdown.p2Common)], backgroundColor: '#f59e0b' },
            { label: 'Dépenses Personnelles', data: [roundToCent(expensesBreakdown.p1Personal), roundToCent(expensesBreakdown.p2Personal)], backgroundColor: '#f97316' },
            { label: 'Epargne & Investissement', data: [roundToCent(expensesBreakdown.p1Epargne), roundToCent(expensesBreakdown.p2Epargne)], backgroundColor: COLORS.EPARGNE },
            { label: 'Restant', data: [roundToCent(incomeP1Filtered - totalExpensesP1), roundToCent(incomeP2Filtered - totalExpensesP2)], backgroundColor: '#cbd5e1' }
        ]
    };

    // Prépare les données pour le graphique interactif avec "drilldown"
    const { selectedType, selectedCategory } = state.dashboardChartState;
    const typeSpendData = {};
    filteredTransactions.filter(t => !['Revenus', 'Virement'].includes(getCatType(t.category))).forEach(t => {
        const type = getCatType(t.category);
        if (type) typeSpendData[type] = (typeSpendData[type] || 0) + t.amount;
    });
    if (remainder > 0) {
        typeSpendData['Restant'] = remainder;
    }
    const categorySpendData = {};
    if (selectedType) {
        filteredTransactions.filter(t => getCatType(t.category) === selectedType).forEach(t => {
            categorySpendData[t.category] = (categorySpendData[t.category] || 0) + t.amount;
        });
    }
    const subcategorySpendData = {};
    if (selectedCategory) {
        filteredTransactions.filter(t => t.category === selectedCategory).forEach(t => {
            subcategorySpendData[t.subcategory] = (subcategorySpendData[t.subcategory] || 0) + t.amount;
        });
    }

    // Prépare les données pour l'analyse des revenus
    const incomeHierarchicalData = {};
    const incomeTransactions = filteredTransactions.filter(t => getCatType(t.category) === 'Revenus');
    const totalUserIncome = { [p1Name]: 0, [p2Name]: 0 };
    incomeTransactions.forEach(t => {
        totalUserIncome[t.author] += t.amount;
    });
    const totalHouseholdIncome = totalUserIncome[p1Name] + totalUserIncome[p2Name];

    incomeTransactions.forEach(t => {
        if (!incomeHierarchicalData[t.category]) {
            incomeHierarchicalData[t.category] = { total: 0, subcategories: {} };
        }
        if (!incomeHierarchicalData[t.category].subcategories[t.subcategory]) {
            incomeHierarchicalData[t.category].subcategories[t.subcategory] = { total: 0, p1: 0, p2: 0, p1_prorata: 0, p2_prorata: 0 };
        }
        
        const subcat = incomeHierarchicalData[t.category].subcategories[t.subcategory];
        subcat.total += t.amount;
        if (t.author === p1Name) subcat.p1 += t.amount;
        else if (t.author === p2Name) subcat.p2 += t.amount;
    });

    Object.values(incomeHierarchicalData).forEach(cat => {
        cat.total = Object.values(cat.subcategories).reduce((sum, subcat) => sum + subcat.total, 0);
        Object.values(cat.subcategories).forEach(subcat => {
            if (totalHouseholdIncome > 0) {
                subcat.p1_prorata = (subcat.p1 / totalHouseholdIncome) * 100;
                subcat.p2_prorata = (subcat.p2 / totalHouseholdIncome) * 100;
            }
        });
    });

    return { 
        totalIncome, totalExpenses, totalPlannedSavings, remainder, totalSavings, 
        hierarchicalData, 
        personalBreakdownData,
        drilldown: {
            typeSpendData,
            categorySpendData,
            subcategorySpendData
        },
        incomeHierarchicalData
    };
};

/**
 * Calcule les données nécessaires pour les graphiques de la vue "Comptes".
 * @returns {object} Un objet contenant les labels (mois), le solde total, les flux mensuels et l'évolution de chaque compte.
 */
const getAccountsChartData = () => {
    const transactions = state.transactions.sort((a, b) => new Date(a.date) - new Date(b.date));
    if (transactions.length === 0) return { labels: [], totalBalance: [], monthlyFlows: { income: [], outflows: [] }, accountEvolution: {} };

    const monthlyData = {};
    const accountBalances = {};
    state.config.accounts.forEach(acc => accountBalances[acc.name] = 0);

    const startDate = new Date(transactions[0].date);
    const endDate = new Date();
    for (let d = new Date(startDate.getFullYear(), startDate.getMonth(), 1); d <= endDate; d.setMonth(d.getMonth() + 1)) {
        monthlyData[getMonthYear(d)] = { income: 0, outflows: 0, endOfMonthBalances: {}, totalBalance: 0 };
    }

    transactions.forEach(t => {
        const monthKey = getMonthYear(new Date(t.date));
        if (!monthlyData[monthKey]) return;
        const type = getCatType(t.category);
        if (type === 'Revenus') monthlyData[monthKey].income += t.amount;
        else if (type !== 'Virement') monthlyData[monthKey].outflows += t.amount;
        if (accountBalances[t.fromAccount] !== undefined) accountBalances[t.fromAccount] -= t.amount;
        if (accountBalances[t.toAccount] !== undefined) accountBalances[t.toAccount] += t.amount;
        monthlyData[monthKey].currentBalances = { ...accountBalances };
    });

    let lastKnownBalances = {};
    state.config.accounts.forEach(acc => lastKnownBalances[acc.name] = 0);
    Object.keys(monthlyData).forEach(monthKey => {
        if (monthlyData[monthKey].currentBalances) lastKnownBalances = monthlyData[monthKey].currentBalances;
        monthlyData[monthKey].endOfMonthBalances = { ...lastKnownBalances };
        monthlyData[monthKey].totalBalance = Object.values(lastKnownBalances).reduce((a, b) => a + b, 0);
    });

    const labels = Object.keys(monthlyData);
    const accountEvolution = {};
    state.config.accounts.forEach(acc => {
        accountEvolution[acc.name] = labels.map(m => monthlyData[m].endOfMonthBalances[acc.name] || 0);
    });

    return {
        labels,
        totalBalance: labels.map(m => monthlyData[m].totalBalance),
        monthlyFlows: {
            income: labels.map(m => monthlyData[m].income),
            outflows: labels.map(m => monthlyData[m].outflows)
        },
        accountEvolution
    };
};

/**
 * Vérifie si une catégorie ou ses sous-catégories sont utilisées dans les transactions ou les budgets.
 * @param {string} categoryName - Le nom de la catégorie à vérifier.
 * @returns {boolean} True si la catégorie est utilisée, sinon false.
 */
const isCategoryUsed = (categoryName) => {
    const category = state.config.categories.find(c => c.name === categoryName);
    if (!category) return false;
    const subcategories = category.subcategories;
    return state.transactions.some(t => t.category === categoryName) || Object.values(state.budgets).flat().some(b => subcategories.includes(b.subcategory));
};

// --- Event Listeners ---

/**
 * Initialise l'application une fois le DOM chargé.
 * Charge les données, enregistre les écouteurs d'événements principaux et lance le premier rendu.
 */
document.addEventListener('DOMContentLoaded', () => {
    Chart.register(ChartDataLabels);
    loadData();
    renderAll();

    // Navigation principale
    document.getElementById('main-nav')?.addEventListener('click', (e) => {
        if (e.target.matches('.nav-link')) {
            state.currentView = e.target.dataset.view;
            renderAll();
        }
    });

    // Boutons d'ajout
    document.getElementById('show-add-transaction-modal-btn')?.addEventListener('click', () => openTransactionModal(null));
    document.getElementById('show-add-transfer-modal-btn')?.addEventListener('click', () => openTransferModal(null));

    // Gestion des événements de la vue Planification (édition, ajout, suppression)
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
            state.budgets[month].push({ id: Date.now(), description: '', subcategory: category.subcategories[0], amount: 0, repartition: 'PRORATA' });
            renderPlanning(month);
            saveData();
        } else if (e.target.matches('#create-empty-budget-btn')) {
            const month = state.currentMonth;
            state.budgets[month] = [];
            state.planningLocked[month] = false; // Unlock when creating
            renderPlanning(month);
            saveData();
        } else if (e.target.matches('#prefill-budget-btn')) {
            const month = state.currentMonth;
            const lastMonthDate = new Date(month.split(' ')[1], getMonthIndex(month.split(' ')[0]) - 1, 1);
            const lastMonthKey = getMonthYear(lastMonthDate);
            const lastMonthBudget = state.budgets[lastMonthKey];
            if (lastMonthBudget) {
                state.budgets[month] = lastMonthBudget.map(item => ({...item, id: Date.now() + Math.random()}));
            } else {
                showModal("Aucun budget trouvé pour le mois précédent.", [{text: 'OK', class: 'bg-lime-700 text-white font-bold py-2 px-4 rounded-lg'}]);
            }
            renderPlanning(month);
            saveData();
        } else if (e.target.closest('.add-unbudgeted-item')) {
            const row = e.target.closest('.add-unbudgeted-item');
            const month = state.currentMonth;
            const categoryName = row.dataset.category;
            const subcategoryName = row.dataset.subcategory;
            if (!state.budgets[month]) state.budgets[month] = [];
            state.budgets[month].push({ id: Date.now(), description: subcategoryName, subcategory: subcategoryName, amount: 0, repartition: 'PRORATA' });
            renderPlanning(month);
            saveData();
        }
    });

    // Verrouillage/Déverrouillage du budget
    document.getElementById('planning-lock-btn')?.addEventListener('click', () => {
        const month = state.currentMonth;
        state.planningLocked[month] = !state.planningLocked[month];
        renderPlanning(month);
        saveData();
    });

    // Clic sur une ligne de transaction ou de virement pour édition
    document.getElementById('transactions-table-body')?.addEventListener('click', (e) => {
        const row = e.target.closest('.transaction-row');
        if (row) {
            const transactionId = parseInt(row.dataset.id);
            const transaction = state.transactions.find(t => t.id === transactionId);
            if (transaction) {
                if (getCatType(transaction.category) === 'Virement') openTransferModal(transactionId);
                else openTransactionModal(transactionId);
            }
        }
    });

    document.getElementById('transfers-table-body')?.addEventListener('click', (e) => {
        const row = e.target.closest('.transaction-row');
        if (row) openTransferModal(parseInt(row.dataset.id));
    });

    // Soumission des formulaires de modale
    document.getElementById('edit-transaction-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const id = document.getElementById('edit-trans-id').value;
        const transactionData = {
            date: document.getElementById('edit-trans-date').value,
            description: document.getElementById('edit-trans-desc').value,
            amount: parseFloat(document.getElementById('edit-trans-amount').value),
            category: document.getElementById('edit-trans-category').value,
            subcategory: document.getElementById('edit-trans-subcategory').value,
            fromAccount: document.getElementById('edit-trans-from-account').value,
            toAccount: document.getElementById('edit-trans-to-account').value,
            author: document.getElementById('edit-trans-author').value,
            repartition: document.getElementById('edit-trans-repartition').value,
        };
        if (id) Object.assign(state.transactions.find(t => t.id == id), transactionData);
        else state.transactions.push({ ...transactionData, id: Date.now() });
        saveData();
        renderAll();
        closeEditTransactionModal();
    });

    document.getElementById('edit-transfer-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const id = document.getElementById('edit-transfer-id').value;
        const transferData = {
            date: document.getElementById('edit-transfer-date').value,
            description: document.getElementById('edit-transfer-desc').value,
            amount: parseFloat(document.getElementById('edit-transfer-amount').value),
            category: document.getElementById('edit-transfer-category').value,
            subcategory: document.getElementById('edit-transfer-subcategory').value,
            fromAccount: document.getElementById('edit-transfer-from-account').value,
            toAccount: document.getElementById('edit-transfer-to-account').value,
            author: document.getElementById('edit-transfer-author').value,
            repartition: 'N/A',
        };
        if (transferData.fromAccount === transferData.toAccount) {
            showModal("Un virement doit s'effectuer entre deux comptes différents.", [{text: 'OK', class: 'bg-lime-700 text-white font-bold py-2 px-4 rounded-lg'}]);
            return;
        }
        if (id) Object.assign(state.transactions.find(t => t.id == id), transferData);
        else state.transactions.push({ ...transferData, id: Date.now() });
        saveData();
        renderAll();
        closeEditTransferModal();
    });

    // Annulation et suppression depuis les modales
    document.getElementById('cancel-edit-btn')?.addEventListener('click', closeEditTransactionModal);
    document.getElementById('cancel-edit-transfer-btn')?.addEventListener('click', closeEditTransferModal);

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

    // Gestion des événements de la vue Configuration
    document.getElementById('save-config-people-btn')?.addEventListener('click', () => {
        state.config.people = [document.getElementById('person1-name').value, document.getElementById('person2-name').value];
        saveData();
        renderAll();
        showModal("Noms sauvegardés !", [{text: 'OK', class: 'bg-lime-700 text-white font-bold py-2 px-4 rounded-lg'}]);
    });

    document.getElementById('save-config-accounts-btn')?.addEventListener('click', () => {
        const newAccounts = [];
        document.querySelectorAll('.config-account-name').forEach((input, index) => {
            const repartition = document.querySelector(`.config-account-repartition[data-index="${index}"]`).value;
            newAccounts.push({ name: input.value, repartition: repartition });
        });
        state.config.accounts = newAccounts;
        saveData();
        renderAll();
        showModal("Comptes sauvegardés !", [{text: 'OK', class: 'bg-lime-700 text-white font-bold py-2 px-4 rounded-lg'}]);
    });

    document.getElementById('save-config-categories-btn')?.addEventListener('click', () => {
        const newCategories = [];
        document.querySelectorAll('.config-category-name').forEach((input, index) => {
            const type = document.querySelector(`.config-category-type[data-index="${index}"]`).value;
            const subcategoryInputs = document.querySelectorAll(`div[data-cat-index="${index}"] .config-subcategory-name`);
            const subcategories = Array.from(subcategoryInputs).map(scInput => scInput.value).filter(sc => sc.trim() !== '');
            newCategories.push({ name: input.value, type: type, subcategories: subcategories });
        });
        state.config.categories = newCategories;
        saveData();
        renderAll();
        showModal("Catégories sauvegardées !", [{text: 'OK', class: 'bg-lime-700 text-white font-bold py-2 px-4 rounded-lg'}]);
    });

    document.getElementById('config-accounts-container')?.addEventListener('click', e => {
        if (e.target.matches('.delete-account-btn')) {
            const accountName = e.target.dataset.accountName;
            if (state.transactions.some(t => t.fromAccount === accountName || t.toAccount === accountName)) {
                showModal(`Le compte "${accountName}" est utilisé et ne peut pas être supprimé.`, [{text: 'OK', class: 'bg-lime-700 text-white font-bold py-2 px-4 rounded-lg'}]);
                return;
            }
            state.config.accounts = state.config.accounts.filter(acc => acc.name !== accountName);
            renderConfig();
        }
    });

    document.getElementById('add-account-btn')?.addEventListener('click', () => {
        state.config.accounts.push({ name: 'Nouveau Compte', repartition: 'EGAL' });
        renderConfig();
    });

    document.getElementById('add-category-btn')?.addEventListener('click', () => {
        state.config.categories.push({ name: 'Nouvelle Catégorie', type: 'Dépenses Variables', subcategories: ['(Autres)'] });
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
            state.config.categories[catIndex].subcategories = state.config.categories[catIndex].subcategories.filter(sc => sc !== subcatName);
            renderConfig();
        } else if (e.target.matches('.delete-category-btn')) {
            const categoryName = e.target.dataset.categoryName;
            if (isCategoryUsed(categoryName)) {
                showModal(`La catégorie "${categoryName}" est utilisée et ne peut pas être supprimée.`, [{text: 'OK', class: 'bg-lime-700 text-white font-bold py-2 px-4 rounded-lg'}]);
                return;
            }
            state.config.categories = state.config.categories.filter(c => c.name !== categoryName);
            renderConfig();
        }
    });

    // Gestion des filtres et toggles
    document.getElementById('dashboard-period-toggle')?.addEventListener('click', e => {
        if (e.target.matches('.period-btn')) {
            state.dashboardPeriod = e.target.dataset.period;
            document.querySelectorAll('#dashboard-period-toggle .period-btn').forEach(btn => btn.classList.remove('active'));
            e.target.classList.add('active');
            renderDashboard();
        }
    });

    document.getElementById('dashboard-filter-bar')?.addEventListener('input', e => {
        if (e.target.matches('#dash-filter-text, #dash-filter-person, #dash-filter-account, #dash-filter-category, #dash-filter-repartition')) {
            state.dashboardFilters.text = document.getElementById('dash-filter-text').value;
            state.dashboardFilters.person = document.getElementById('dash-filter-person').value;
            state.dashboardFilters.account = document.getElementById('dash-filter-account').value;
            state.dashboardFilters.category = document.getElementById('dash-filter-category').value;
            state.dashboardFilters.repartition = document.getElementById('dash-filter-repartition').value;
            renderDashboard();
        }
    });

    document.getElementById('dash-filter-reset')?.addEventListener('click', () => {
        state.dashboardFilters = { person: 'all', account: 'all', text: '', category: 'all', repartition: 'all' };
        state.dashboardChartState = { selectedType: null, selectedCategory: null };
        const textInput = document.getElementById('dash-filter-text');
        if (textInput) textInput.value = '';
        renderDashboard();
    });

    document.getElementById('interactive-chart-header')?.addEventListener('click', (e) => {
        if (e.target.matches('#chart-reset-btn')) {
            e.preventDefault();
            state.dashboardChartState.selectedType = null;
            state.dashboardChartState.selectedCategory = null;
            renderDashboard();
        }
    });

    document.getElementById('interactive-chart-breadcrumb')?.addEventListener('click', (e) => {
        if (e.target.matches('a[data-level="type"]')) {
            e.preventDefault();
            state.dashboardChartState.selectedCategory = null;
            renderDashboard();
        }
    });

    document.getElementById('transactions-period-toggle')?.addEventListener('click', e => {
        if (e.target.matches('.period-btn')) {
            state.transactionsViewPeriod = e.target.dataset.period;
            document.querySelectorAll('#transactions-period-toggle .period-btn').forEach(btn => btn.classList.remove('active'));
            e.target.classList.add('active');
            renderTransactions();
        }
    });

    document.getElementById('transactions-filter-bar')?.addEventListener('input', e => {
        if (e.target.matches('#trans-filter-text, #trans-filter-person, #trans-filter-account, #trans-filter-category, #trans-filter-repartition')) {
            state.transactionFilters.text = document.getElementById('trans-filter-text').value;
            state.transactionFilters.person = document.getElementById('trans-filter-person').value;
            state.transactionFilters.account = document.getElementById('trans-filter-account').value;
            state.transactionFilters.category = document.getElementById('trans-filter-category').value;
            state.transactionFilters.repartition = document.getElementById('trans-filter-repartition').value;
            renderTransactions();
        }
    });

    document.getElementById('trans-filter-reset')?.addEventListener('click', () => {
        state.transactionFilters = { text: '', person: 'all', account: 'all', category: 'all', repartition: 'all' };
        document.getElementById('trans-filter-text').value = '';
        renderTransactions();
    });

})
