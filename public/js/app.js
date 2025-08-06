/**
 * @file Main application logic file.
 * Handles data persistence with Firestore, complex calculations, and global event listeners.
 */

// --- Firestore Persistence ---

let planningRef;
let unsubscribe; // To detach the Firestore listener
let isInitialLoad = true; // Flag for initial data load

/**
 * Initializes the application, setting up authentication listener and loading data.
 */
const init = () => {
    firebase.auth().onAuthStateChanged(user => {
        if (user) {
            const planningId = getPlanningIdFromUrl();
            if (planningId) {
                planningRef = db.collection('plannings').doc(planningId);
                loadData(user.email);
            } else {
                window.location.href = '/home';
            }
        } else {
            // auth.js will handle redirection if not on a public page
        }
    });
};

/**
 * Refreshes only the content of the currently active view.
 * This prevents a full page reload on every data change.
 */
const refreshCurrentView = () => {
    switch (state.currentView) {
        case 'dashboard':
            renderDashboard();
            break;
        case 'transactions':
            renderTransactions();
            break;
        case 'planning':
            renderPlanning(state.currentMonth);
            break;
        case 'accounts':
            renderAccountsView();
            break;
        case 'config':
            renderConfig();
            break;
        // 'docs' view is static, no need to refresh.
    }
};

/**
 * Loads planning data from Firestore and sets up a real-time listener.
 * @param {string} userEmail - The email of the currently authenticated user.
 */
const loadData = (userEmail) => {
    unsubscribe = planningRef.onSnapshot(doc => {
        if (doc.exists) {
            const planningData = doc.data();
            console.log("Données Firestore reçues :", planningData);

            const member = planningData.members.find(m => m.email === userEmail);
            if (!member) {
                alert("Vous n'avez pas accès à ce planning.");
                window.location.href = '/home';
                return;
            }

            state.planning = planningData;
            state.user.email = userEmail;
            state.user.role = member.role;

            if (isInitialLoad) {
                const budgetedMonths = Object.keys(state.planning.budgets || {});
                if (budgetedMonths.length > 0) {
                    // Sort months chronologically and select the last one
                    const sortedMonths = budgetedMonths.sort((a, b) => {
                        const [monthA, yearA] = a.split(' ');
                        const [monthB, yearB] = b.split(' ');
                        return new Date(`${monthA} 1, ${yearA}`) - new Date(`${monthB} 1, ${yearB}`);
                    });
                    state.currentMonth = sortedMonths[sortedMonths.length - 1];
                } else {
                    state.currentMonth = getMonthYear(new Date());
                }
                renderAll();
                isInitialLoad = false; // Unset the flag after the first full render
            } else {
                // For all subsequent updates, only refresh the current view's content
                refreshCurrentView();
            }
        } else {
            alert("Ce planning n'existe pas.");
            window.location.href = '/home';
        }
    }, error => {
        console.error("Error loading planning data:", error);
        alert("Erreur lors du chargement des données.");
    });
};

/**
 * Updates a specific field in the planning document in Firestore.
 * @param {string} field - The field to update (e.g., 'config.people').
 * @param {*} value - The new value for the field.
 */
const updateField = async (field, value) => {
    if (state.user.role === 'Viewer') return;
    try {
        await planningRef.update({ [field]: value });
    } catch (error) {
        console.error(`Error updating field ${field}:`, error);
    }
};

// --- Utility ---

/**
 * Extracts the planning ID from the current URL.
 * @returns {string|null} The planning ID or null if not found.
 */
const getPlanningIdFromUrl = () => {
    const pathParts = window.location.pathname.split('/');
    if (pathParts.length >= 3 && pathParts[1] === 'planning') {
        return pathParts[2];
    }
    return null;
};

// --- Data Calculation ---

const getDashboardData = (isAnnual, currentMonth, filters) => {
    if (!state.planning || !state.planning.config || !state.planning.config.types || !state.planning.config.categories) {
        return {
            totalIncome: 0, totalExpenses: 0, totalSavings: 0, totalPlannedSavings: 0, remainder: 0,
            hierarchicalData: {},
            personalBreakdownData: { labels: [], datasets: [] },
            drilldown: { typeSpendData: {}, categorySpendData: {}, subcategorySpendData: {} },
        };
    }

    const allTransactions = state.planning.transactions;
    const budgetItems = isAnnual
        ? Object.values(state.planning.budgets || {}).flat()
        : (state.planning.budgets && state.planning.budgets[currentMonth]) || [];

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

    const totalIncome = filteredTransactions.filter(t => getCatType(t.category) === 'Revenus').reduce((s, t) => s + t.amount, 0);
    const totalExpenses = filteredTransactions.filter(t => ['Frais Fixes', 'Dépenses Variables', 'Crédits / Dettes'].includes(getCatType(t.category))).reduce((s, t) => s + t.amount, 0);
    const totalPlannedSavings = filteredTransactions.filter(t => getCatType(t.category) === 'Epargne & Investissement').reduce((s, t) => s + t.amount, 0);
    const remainder = totalIncome - totalExpenses - totalPlannedSavings;
    const totalSavings = totalPlannedSavings + remainder;

    const hierarchicalData = {};
    const relevantTypes = state.planning.config.types.filter(t => !['Revenus', 'Virement'].includes(t));
    relevantTypes.forEach(type => {
        hierarchicalData[type] = { budgeted: 0, actual: 0, categories: {} };
        state.planning.config.categories.filter(c => c.type === type).forEach(cat => {
            hierarchicalData[type].categories[cat.name] = { budgeted: 0, actual: 0, subcategories: {} };
            cat.subcategories.forEach(subcat => {
                hierarchicalData[type].categories[cat.name].subcategories[subcat] = { budgeted: 0, actual: 0 };
            });
        });
    });

    budgetItems.forEach(item => {
        const catInfo = state.planning.config.categories.find(c => c.subcategories.includes(item.subcategory));
        if (catInfo && relevantTypes.includes(catInfo.type)) {
            const { type, name: category } = catInfo;
            hierarchicalData[type].categories[category].subcategories[item.subcategory].budgeted += item.amount;
        }
    });
    filteredTransactions.forEach(item => {
        const catInfo = state.planning.config.categories.find(c => c.name === item.category);
        if (catInfo && relevantTypes.includes(catInfo.type)) {
            const { type, name: category } = catInfo;
            if (hierarchicalData[type].categories[category].subcategories[item.subcategory]) {
                hierarchicalData[type].categories[category].subcategories[item.subcategory].actual += item.amount;
            }
        }
    });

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

    const p1Name = state.planning.config.people[0];
    const p2Name = state.planning.config.people[1];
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

    return {
        totalIncome, totalExpenses, totalPlannedSavings, remainder, totalSavings,
        hierarchicalData,
        personalBreakdownData,
        drilldown: {
            typeSpendData,
            categorySpendData,
            subcategorySpendData
        },
    };
};

const getAccountsChartData = () => {
    if (!state.planning || !state.planning.config || !state.planning.config.accounts) {
        return { labels: [], totalBalance: [], monthlyFlows: { income: [], outflows: [] }, accountEvolution: {} };
    }
    const transactions = state.planning.transactions.sort((a, b) => new Date(a.date) - new Date(b.date));
    if (transactions.length === 0) return { labels: [], totalBalance: [], monthlyFlows: { income: [], outflows: [] }, accountEvolution: {} };

    const monthlyData = {};
    const accountBalances = {};
    state.planning.config.accounts.forEach(acc => accountBalances[acc.name] = 0);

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
    state.planning.config.accounts.forEach(acc => lastKnownBalances[acc.name] = 0);
    Object.keys(monthlyData).forEach(monthKey => {
        if (monthlyData[monthKey].currentBalances) lastKnownBalances = monthlyData[monthKey].currentBalances;
        monthlyData[monthKey].endOfMonthBalances = { ...lastKnownBalances };
        monthlyData[monthKey].totalBalance = Object.values(lastKnownBalances).reduce((a, b) => a + b, 0);
    });

    const labels = Object.keys(monthlyData);
    const accountEvolution = {};
    state.planning.config.accounts.forEach(acc => {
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

// --- Event Listeners ---

document.addEventListener('DOMContentLoaded', () => {
    Chart.register(ChartDataLabels);
    init(); // Start the application

    // Main Navigation
    document.getElementById('main-nav')?.addEventListener('click', (e) => {
        if (e.target.matches('.nav-link')) {
            state.currentView = e.target.dataset.view;
            renderAll();
        }
    });

    // Add buttons
    document.getElementById('show-add-transaction-modal-btn')?.addEventListener('click', () => openTransactionModal(null));
    document.getElementById('show-add-transfer-modal-btn')?.addEventListener('click', () => openTransferModal(null));

    // Planning view events
    const planningContainer = document.getElementById('planning-container');
    if (planningContainer) {
        planningContainer.addEventListener('change', async (e) => {
            if (e.target.matches('.budget-item-desc, .budget-item-subcategory, .budget-item-repartition, .budget-item-amount')) {
                const row = e.target.closest('tr');
                const id = row.dataset.id;
                const month = state.currentMonth;
                const budgetItem = state.planning.budgets[month].find(item => item.id == id);
                if (budgetItem) {
                    budgetItem.description = row.querySelector('.budget-item-desc').value;
                    budgetItem.subcategory = row.querySelector('.budget-item-subcategory').value;
                    budgetItem.repartition = row.querySelector('.budget-item-repartition').value;
                    budgetItem.amount = parseFloat(row.querySelector('.budget-item-amount').value) || 0;
                    await updateField(`budgets.${month}`, state.planning.budgets[month]);
                }
            }
        });

        planningContainer.addEventListener('click', async (e) => {
            if (e.target.matches('.delete-budget-item')) {
                const row = e.target.closest('tr');
                const id = row.dataset.id;
                const month = state.currentMonth;
                state.planning.budgets[month] = state.planning.budgets[month].filter(item => item.id != id);
                await updateField(`budgets.${month}`, state.planning.budgets[month]);
            } else if (e.target.matches('.add-budget-item-btn')) {
                const month = state.currentMonth;
                const categoryName = e.target.dataset.category;
                const category = state.planning.config.categories.find(c => c.name === categoryName);
                if (!category) return;
                if (!state.planning.budgets[month]) state.planning.budgets[month] = [];
                state.planning.budgets[month].push({ id: Date.now(), description: '', category: categoryName, subcategory: category.subcategories[0], amount: 0, repartition: 'PRORATA' });
                await updateField(`budgets.${month}`, state.planning.budgets[month]);
            } else if (e.target.matches('#create-empty-budget-btn')) {
                const month = state.currentMonth;
                state.planning.budgets[month] = [];
                state.planning.planningLocked[month] = false;
                await updateField(`budgets.${month}`, []);
                await updateField(`planningLocked.${month}`, false);
            } else if (e.target.matches('#prefill-budget-btn')) {
                const month = state.currentMonth;
                const lastMonthDate = new Date(month.split(' ')[1], getMonthIndex(month.split(' ')[0]) - 1, 1);
                const lastMonthKey = getMonthYear(lastMonthDate);
                const lastMonthBudget = state.planning.budgets[lastMonthKey];
                if (lastMonthBudget) {
                    state.planning.budgets[month] = lastMonthBudget.map(item => ({...item, id: Date.now() + Math.random()}));
                } else {
                    showModal("Aucun budget trouvé pour le mois précédent.", [{text: 'OK', class: 'btn btn-primary'}]);
                }
                await updateField(`budgets.${month}`, state.planning.budgets[month]);
            } else if (e.target.closest('.add-unbudgeted-item')) {
                const row = e.target.closest('.add-unbudgeted-item');
                const month = state.currentMonth;
                const categoryName = row.dataset.category;
                const subcategoryName = row.dataset.subcategory;
                if (!state.planning.budgets[month]) state.planning.budgets[month] = [];
                state.planning.budgets[month].push({ id: Date.now(), description: subcategoryName, category: categoryName, subcategory: subcategoryName, amount: 0, repartition: 'PRORATA' });
                await updateField(`budgets.${month}`, state.planning.budgets[month]);
            }
        });
    }

    // Lock/Unlock budget
    document.getElementById('planning-lock-btn')?.addEventListener('click', async () => {
        const month = state.currentMonth;
        const currentLockState = state.planning.planningLocked[month] || false;
        await updateField(`planningLocked.${month}`, !currentLockState);
    });

    // Transaction/Transfer editing
    document.getElementById('transactions-table-body')?.addEventListener('click', (e) => {
        const row = e.target.closest('.transaction-row');
        if (row) {
            const transactionId = parseInt(row.dataset.id);
            const transaction = state.planning.transactions.find(t => t.id === transactionId);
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

    // Modal forms submission
    document.getElementById('edit-transaction-form')?.addEventListener('submit', async (e) => {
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
        let newTransactions = [...state.planning.transactions];
        if (id) {
            const index = newTransactions.findIndex(t => t.id == id);
            newTransactions[index] = { ...newTransactions[index], ...transactionData };
        } else {
            newTransactions.push({ ...transactionData, id: Date.now() });
        }
        await updateField('transactions', newTransactions);
        closeEditTransactionModal();
    });

    document.getElementById('edit-transfer-form')?.addEventListener('submit', async (e) => {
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
            showModal("Un virement doit s'effectuer entre deux comptes différents.", [{text: 'OK', class: 'btn btn-primary'}]);
            return;
        }
        let newTransactions = [...state.planning.transactions];
        if (id) {
            const index = newTransactions.findIndex(t => t.id == id);
            newTransactions[index] = { ...newTransactions[index], ...transferData };
        } else {
            newTransactions.push({ ...transferData, id: Date.now() });
        }
        await updateField('transactions', newTransactions);
        closeEditTransferModal();
    });

    // Modal cancellation and deletion
    document.getElementById('cancel-edit-btn')?.addEventListener('click', closeEditTransactionModal);
    document.getElementById('cancel-edit-transfer-btn')?.addEventListener('click', closeEditTransferModal);

    document.getElementById('delete-transaction-btn')?.addEventListener('click', () => {
        const id = parseInt(document.getElementById('edit-trans-id').value);
        showModal("Êtes-vous sûr de vouloir supprimer cette transaction ?", [
            { text: 'Annuler', class: 'btn btn-secondary' },
            { text: 'Supprimer', class: 'btn btn-danger', callback: async () => {
                const newTransactions = state.planning.transactions.filter(t => t.id !== id);
                await updateField('transactions', newTransactions);
                closeEditTransactionModal();
            }}
        ]);
    });

    document.getElementById('delete-transfer-btn')?.addEventListener('click', () => {
        const id = parseInt(document.getElementById('edit-transfer-id').value);
        showModal("Êtes-vous sûr de vouloir supprimer ce virement ?", [
            { text: 'Annuler', class: 'btn btn-secondary' },
            { text: 'Supprimer', class: 'btn btn-danger', callback: async () => {
                const newTransactions = state.planning.transactions.filter(t => t.id !== id);
                await updateField('transactions', newTransactions);
                closeEditTransferModal();
            }}
        ]);
    });

    // Config view events
    document.getElementById('save-config-people-btn')?.addEventListener('click', async () => {
        const newPeople = [document.getElementById('person1-name').value, document.getElementById('person2-name').value];
        await updateField('config.people', newPeople);
        showModal("Noms sauvegardés !", [{text: 'OK', class: 'btn btn-primary'}]);
    });


    document.getElementById('save-config-accounts-btn')?.addEventListener('click', async () => {
        const newAccounts = [];
        document.querySelectorAll('.config-account-name').forEach((input, index) => {
            const repartition = document.querySelector(`.config-account-repartition[data-index="${index}"]`).value;
            newAccounts.push({ name: input.value, repartition: repartition });
        });
        await updateField('config.accounts', newAccounts);
        showModal("Comptes sauvegardés !", [{text: 'OK', class: 'btn btn-primary'}]);
    });

    document.getElementById('save-config-categories-btn')?.addEventListener('click', async () => {
        const newCategories = [];
        document.querySelectorAll('.config-category-name').forEach((input, index) => {
            const type = document.querySelector(`.config-category-type[data-index="${index}"]`).value;
            const subcategoryInputs = document.querySelectorAll(`div[data-cat-index="${index}"] .config-subcategory-name`);
            const subcategories = Array.from(subcategoryInputs).map(scInput => scInput.value).filter(sc => sc.trim() !== '');
            newCategories.push({ name: input.value, type: type, subcategories: subcategories });
        });
        await updateField('config.categories', newCategories);
        showModal("Catégories sauvegardées !", [{text: 'OK', class: 'btn btn-primary'}]);
    });

    document.getElementById('config-accounts-container')?.addEventListener('click', async e => {
        if (e.target.matches('.delete-account-btn')) {
            const accountName = e.target.dataset.accountName;
            if (state.planning.transactions.some(t => t.fromAccount === accountName || t.toAccount === accountName)) {
                showModal(`Le compte "${accountName}" est utilisé dans des transactions et ne peut pas être supprimé.`, [{text: 'OK', class: 'btn btn-primary'}]);
                return;
            }
            const newAccounts = state.planning.config.accounts.filter(acc => acc.name !== accountName);
            await updateField('config.accounts', newAccounts);
        }
    });

    document.getElementById('add-account-btn')?.addEventListener('click', async () => {
        const newAccounts = [...state.planning.config.accounts, { name: 'Nouveau Compte', repartition: 'EGAL' }];
        await updateField('config.accounts', newAccounts);
    });

    document.getElementById('add-category-btn')?.addEventListener('click', async () => {
        const newCategories = [...state.planning.config.categories, { name: 'Nouvelle Catégorie', type: 'Dépenses Variables', subcategories: ['(Autres)'] }];
        await updateField('config.categories', newCategories);
    });

    document.getElementById('config-categories-container')?.addEventListener('change', async e => {
        if (e.target.matches('.add-subcategory-input') && e.target.value.trim() !== '') {
            const catIndex = e.target.dataset.catIndex;
            const newSubcategory = e.target.value.trim();
            const newCategories = [...state.planning.config.categories];
            const currentSubcategories = newCategories[catIndex].subcategories;

            // --- VALIDATION ---
            if (newSubcategory === '(Autres)' && currentSubcategories.includes('(Autres)')) {
                showModal("La sous-catégorie \"(Autres)\" existe déjà pour cette catégorie.", [{text: 'OK', class: 'btn btn-primary'}]);
                e.target.value = ''; // Clear the input
                return; // Stop the process
            }

            currentSubcategories.push(newSubcategory);
            await updateField('config.categories', newCategories);
        }
    });

    document.getElementById('config-categories-container')?.addEventListener('click', async e => {
        if (e.target.matches('.delete-subcategory-btn')) {
            const catIndex = e.target.closest('[data-cat-index]').dataset.catIndex;
            const subcatName = e.target.closest('.flex').querySelector('.config-subcategory-name').value;
            const category = state.planning.config.categories[catIndex];

            if (!category || subcatName === '(Autres)') return; // On ne peut pas supprimer la catégorie par défaut

            const isUsedInTransactions = state.planning.transactions.some(t => t.subcategory === subcatName);
            const isUsedInBudgets = Object.values(state.planning.budgets).flat().some(b => b.subcategory === subcatName);

            const performDeletionAndMigration = async () => {
                // 1. Migrer les transactions et les budgets
                const newTransactions = state.planning.transactions.map(t =>
                    t.subcategory === subcatName ? { ...t, subcategory: '(Autres)' } : t
                );
                const newBudgets = { ...state.planning.budgets };
                for (const month in newBudgets) {
                    newBudgets[month] = newBudgets[month].map(b =>
                        b.subcategory === subcatName ? { ...b, subcategory: '(Autres)' } : b
                    );
                }

                // 2. Supprimer la sous-catégorie de la configuration
                const newCategories = JSON.parse(JSON.stringify(state.planning.config.categories)); // Copie profonde
                newCategories[catIndex].subcategories = newCategories[catIndex].subcategories.filter(sc => sc !== subcatName);

                // 3. Mettre à jour Firestore en une seule opération
                await planningRef.update({
                    transactions: newTransactions,
                    budgets: newBudgets,
                    'config.categories': newCategories
                });
            };

            if (isUsedInTransactions || isUsedInBudgets) {
                showModal(`Voulez-vous vraiment supprimer la sous-catégorie "${subcatName}" ? Toutes les transactions et budgets associés seront déplacés vers "(Autres)".`, [
                    { text: 'Annuler', class: 'btn btn-secondary' },
                    { text: 'Confirmer', class: 'btn btn-danger', callback: performDeletionAndMigration}
                ]);
            } else {
                // Si elle n'est pas utilisée, la supprimer directement
                const newCategories = JSON.parse(JSON.stringify(state.planning.config.categories));
                newCategories[catIndex].subcategories = newCategories[catIndex].subcategories.filter(sc => sc !== subcatName);
                await updateField('config.categories', newCategories);
            }

        } else if (e.target.matches('.delete-category-btn')) {
            const categoryName = e.target.dataset.categoryName;
            if (isCategoryUsed(categoryName)) {
                showModal(`La catégorie "${categoryName}" est utilisée et ne peut pas être supprimée.`, [{text: 'OK', class: 'btn btn-primary'}]);
                return;
            }
            const newCategories = state.planning.config.categories.filter(c => c.name !== categoryName);
            await updateField('config.categories', newCategories);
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

});
