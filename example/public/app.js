'use strict';

document.addEventListener('DOMContentLoaded', () => {
    // =================================================================================
    // I. APPLICATION INITIALIZATION & STATE MANAGEMENT
    // =================================================================================

    // --- Global State ---
    let state = {};
    let charts = {}; // To hold Chart.js instances
    let listenersAttached = false;

    // --- Firebase References ---
    const planningId = window.location.pathname.split('/').pop();
    if (!planningId) {
        alert("ID de planning invalide.");
        window.location.href = '/home';
        return;
    }
    const planningRef = db.collection('plannings').doc(planningId);

    // --- Constants ---
    const COLORS = {
        REVENUS: '#16a34a', EPARTGNE: '#2563eb', FRAIS_FIXES: '#dc2626',
        DEPENSES_VARIABLES: '#f97316', CREDITS: '#f59e0b', VIREMENT: '#0ea5e9',
        DEFAULT_EXPENSE: '#ef4444'
    };

    // --- Initialization ---
    function init() {
        firebase.auth().onAuthStateChanged(user => {
            if (user) {
                loadData(user);
            } else {
                // auth.js should handle redirection if not on login page
            }
        });
    }

    // =================================================================================
    // II. DATA PERSISTENCE (FIRESTORE)
    // =================================================================================

    async function loadData(user) {
        console.log("loadData called with user:", user ? user.uid : "null");
        try {
            const doc = await planningRef.get();

            if (!doc.exists) {
                console.log("Planning document does not exist. Creating new one.");
            } else {
                console.log("Planning document exists. Loading data.");
                state = doc.data();
                if (state.userId !== user.uid) {
                    throw new Error("Accès non autorisé à ce planning.");
                }

                // Ensure config, budgets, and transactions are initialized
                state.config = state.config || { people: [], accounts: [], repartitionModes: [], types: [], categories: [] };
                state.budgets = state.budgets || {};
                state.transactions = state.transactions || [];

                // Load budgets from subcollection
                const budgetsSnapshot = await planningRef.collection('budgets').get();
                state.budgets = {}; // Reset budgets to load new structure
                budgetsSnapshot.forEach(doc => {
                    const monthlyBudget = doc.data();
                    // Assign a unique ID to each line item for easier manipulation in the UI
                    const linesWithIds = (monthlyBudget.lines || []).map(line => ({ ...line, id: line.id || Date.now() + Math.random() }));
                    state.budgets[monthlyBudget.month] = { id: doc.id, lines: linesWithIds }; // Store lines array under month key, with Firestore doc.id
                });

                // Load transactions from subcollection
                const transactionsSnapshot = await planningRef.collection('transactions').get();
                transactionsSnapshot.forEach(doc => {
                    state.transactions.push({ ...doc.data(), id: doc.id }); // Store Firestore doc.id
                });

            }

            console.log("Final state loaded:", state);
            renderAll();

        } catch (error) {
            console.error('Error in loadData:', error);
            document.getElementById('app-content').innerHTML = `<div class="card text-center"><p class="text-red-500">${error.message}</p><a href="/home" class="btn btn-primary mt-4">Retour à l'accueil</a></div>`;
        }
    }

    async function saveData() {
        console.log("saveData called. State to save:", state);
        console.log("userId in state:", state.userId);
        try {
            state.lastModified = new Date().toISOString();
            // Save main planning document (config, currentMonth, etc.)
            await planningRef.set({
                userId: state.userId,
                currentView: state.currentView,
                currentMonth: state.currentMonth,
                planningLocked: state.planningLocked,
                dashboardFilters: state.dashboardFilters,
                config: state.config,
                lastModified: state.lastModified
            }, { merge: true });

            console.log("State saved successfully.");
        } catch (error) {
            console.error('Failed to save planning data:', error);
            // Here, you could implement a visual indicator for save failure
        }
    }

    async function createEmptyBudgetForMonth(month) {
        const newMonthlyBudget = {
            month: month, // Store the ISO-formatted month string
            lines: [] // Initialize with an empty array of budget lines
        };
        const newBudgetDocRef = await planningRef.collection('budgets').add(newMonthlyBudget); // Let Firestore generate the document ID
        // Set the planning for this new month to unlocked
        state.planningLocked[month] = false;
        // Save the updated planningLocked state
        await saveData();
        loadData(firebase.auth().currentUser);
    }

    // =================================================================================
    // III. UTILITY & HELPER FUNCTIONS
    // =================================================================================

    const getTypeColor = (type) => {
        if (!type) return COLORS.DEFAULT_EXPENSE;
        const typeKey = type.toUpperCase().replace(/ & /g, '_').replace(/ \/ /g, '_').replace(/ /g, '_');
        return COLORS[typeKey] || COLORS.DEFAULT_EXPENSE;
    };
    const formatCurrency = (amount) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(amount);
    const getMonthYear = (date) => {
        if (!(date instanceof Date)) date = new Date(date);
        return date.toLocaleString('fr-FR', { month: 'long', year: 'numeric' }).replace(/^\w/, c => c.toUpperCase());
    }
    const roundToCent = (value) => Math.round(value * 100) / 100;
    const getMonthIndex = (monthName) => ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'].indexOf(monthName.toLowerCase());

    // =================================================================================
    // IV. RENDERING ENGINE
    // =================================================================================

    // --- Main Render Orchestrator ---
    function renderAll() {
        const appContent = document.getElementById('app-content');
        if (!appContent) return;

        const headerTitle = document.querySelector('#app h1');
        if (headerTitle) headerTitle.textContent = state.name || 'Tableau de Bord Budgétaire';

        appContent.innerHTML = `
            <div id="dashboard-view" class="view space-y-6"></div>
            <div id="transactions-view" class="view hidden space-y-6"></div>
            <div id="planning-view" class="view hidden space-y-6"></div>
            <div id="annual-view" class="view hidden space-y-6"></div>
            <div id="config-view" class="view hidden space-y-6"></div>
        `;

        const month = state.currentMonth;

        // Render all views (they are hidden by default except the active one)
        renderDashboard(month);
        renderTransactions(month);
        renderPlanning(month);
        renderAnnual();
        renderConfig();

        updateActiveNav();
        setupEventListeners();
    }

    function updateActiveNav() {
        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.toggle('active', link.dataset.view === state.currentView);
        });
        document.querySelectorAll('.view').forEach(view => {
            view.classList.toggle('hidden', view.id !== `${state.currentView}-view`);
        });
    }

    function renderMonthNavigator(idPrefix, currentMonth) {
        const allMonths2025 = [];
        for (let i = 0; i < 12; i++) {
            allMonths2025.push(new Date(2025, i, 1).toLocaleString('fr-FR', { month: 'long', year: 'numeric' }).replace(/^\w/, c => c.toUpperCase()));
        }

        // Combine allMonths2025 with months that have existing budgets, then sort
        const monthList = [...new Set([...allMonths2025, ...Object.keys(state.budgets)])].sort((a, b) => {
            const dateA = new Date(a.split(' ')[1], getMonthIndex(a.split(' ')[0]));
            const dateB = new Date(b.split(' ')[1], getMonthIndex(b.split(' ')[0]));
            return dateA - dateB;
        });

        const currentIndex = monthList.indexOf(currentMonth);
        // If currentMonth is not in the list (e.g., initial load before any budget exists), default to current month of 2025
        if (currentIndex === -1) {
            const today = new Date();
            const currentMonthName = today.toLocaleString('fr-FR', { month: 'long', year: 'numeric' }).replace(/^\w/, c => c.toUpperCase());
            state.currentMonth = currentMonthName;
            // Try to find the index again with the new currentMonth
            const newIndex = monthList.indexOf(state.currentMonth);
            if (newIndex !== -1) {
                currentIndex = newIndex;
            } else {
                // If still not found (e.g., outside 2025 and no budget), default to Jan 2025
                state.currentMonth = allMonths2025[0];
                currentIndex = 0;
            }
        }


        const navContainer = document.getElementById(`month-navigator-${idPrefix}`);
        if (!navContainer) return;

        navContainer.className = 'flex justify-center items-center gap-4';

        navContainer.innerHTML = `
            <button id="${idPrefix}-prev-month-btn" class="month-nav-btn" ${currentIndex === 0 ? 'disabled' : ''}>‹</button>
            <h2 class="text-2xl font-bold text-slate-800 text-center mx-2">${state.currentMonth}</h2>
            <button id="${idPrefix}-next-month-btn" class="month-nav-btn" ${currentIndex === monthList.length - 1 ? 'disabled' : ''}>›</button>
        `;

        const changeMonth = (direction) => {
            const newIndex = currentIndex + direction;
            if (newIndex >= 0 && newIndex < monthList.length) {
                state.currentMonth = monthList[newIndex];
                renderAll();
            }
        };

        document.getElementById(`${idPrefix}-prev-month-btn`).onclick = () => changeMonth(-1);
        document.getElementById(`${idPrefix}-next-month-btn`).onclick = () => changeMonth(1);
    }
});
    // --- Dashboard Rendering ---
function renderDashboard(month) {
    const view = document.getElementById('dashboard-view');
    if (!view) return;

    // Inject the HTML structure for the dashboard
    view.innerHTML = `
        <div id="month-navigator-dashboard"></div>
        <div class="card">
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                    <h4 class="font-bold mb-2">Filtrer par personne</h4>
                    <div id="dashboard-person-filter" class="flex space-x-2"></div>
                </div>
                <div>
                    <h4 class="font-bold mb-2">Filtrer par compte</h4>
                    <div id="dashboard-account-filter" class="grid grid-cols-2 sm:grid-cols-3 gap-2 text-sm"></div>
                </div>
            </div>
        </div>
        <div id="dashboard-summary-cards" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"></div>
        <div class="card">
            <h3 class="text-xl font-bold mb-4">Budget Restant ce Mois-ci</h3>
            <div id="dashboard-remaining-budget" class="space-y-2"></div>
        </div>
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div class="card lg:col-span-1">
                 <h3 class="text-xl font-bold text-center mb-4">Détail des Revenus</h3>
                 <div id="dashboard-income-details"></div>
            </div>
            <div class="card lg:col-span-2">
                <h3 class="text-xl font-bold text-center mb-4">Répartition des Sorties par Type</h3>
                <div class="chart-container"><canvas id="dashboard-type-chart"></canvas></div>
            </div>
        </div>
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div class="card">
                <h3 class="text-xl font-bold text-center mb-4">Dépenses par Catégorie</h3>
                <div class="chart-container h-[400px]"><canvas id="dashboard-category-chart"></canvas></div>
            </div>
            <div class="card">
                <h3 class="text-xl font-bold text-center mb-4">Bilan par Personne</h3>
                <div class="chart-container h-[400px]"><canvas id="personal-breakdown-chart"></canvas></div>
            </div>
        </div>
    `;

    renderMonthNavigator('dashboard', month);
    renderDashboardFilters();

    const { filteredTransactions, budgetItems } = getFilteredDashboardData(month);

    renderDashboardSummaryCards(filteredTransactions);
    renderHierarchicalRemainingView(document.getElementById('dashboard-remaining-budget'), budgetItems, filteredTransactions);
    renderDashboardIncomeDetails(filteredTransactions);
    renderDashboardCharts(filteredTransactions);
    renderPersonalBreakdownChart(filteredTransactions, month);
}

function renderDashboardFilters() {
    const personContainer = document.getElementById('dashboard-person-filter');
    const accountContainer = document.getElementById('dashboard-account-filter');
    if (!personContainer || !accountContainer) return;

    const p1Name = state.config.people[0] || 'P1';
    const p2Name = state.config.people[1] || 'P2';
    personContainer.innerHTML = `
        <button data-person="all" class="filter-btn ${state.dashboardFilters.person === 'all' ? 'active' : ''}">Tous</button>
        <button data-person="p1" class="filter-btn ${state.dashboardFilters.person === 'p1' ? 'active' : ''}">${p1Name}</button>
        <button data-person="p2" class="filter-btn ${state.dashboardFilters.person === 'p2' ? 'active' : ''}">${p2Name}</button>
    `;

    accountContainer.innerHTML = (state.config.accounts || []).map(acc => `
        <label class="flex items-center space-x-2 cursor-pointer">
            <input type="checkbox" data-account="${acc.name}" class="dashboard-account-checkbox rounded" ${state.dashboardFilters.accounts.includes(acc.name) ? 'checked' : ''}>
            <span>${acc.name}</span>
        </label>
    `).join('');
}

function renderDashboardSummaryCards(transactions) {
    const container = document.getElementById('dashboard-summary-cards');
    if (!container) return;

    const getCatType = (t) => (state.config.categories.find(c => c.name === t.category) || {}).type;

    const realIncome = transactions.filter(t => getCatType(t) === 'Revenus').reduce((sum, t) => sum + t.amount, 0);
    const realExpenses = transactions.filter(t => ['Frais Fixes', 'Dépenses Variables', 'Crédits / Dettes'].includes(getCatType(t))).reduce((sum, t) => sum + t.amount, 0);
    const realSavings = transactions.filter(t => getCatType(t) === 'Epargne & Investissement').reduce((sum, t) => sum + t.amount, 0);

    const totalOutflows = realExpenses + realSavings;
    const remainder = realIncome - totalOutflows;
    const totalSaved = realSavings + remainder;

    container.innerHTML = `
        <div class="card text-center"><h3 class="text-lg font-semibold text-slate-500">Revenus</h3><p class="text-2xl font-bold" style="color: ${COLORS.REVENUS};">${formatCurrency(realIncome)}</p></div>
        <div class="card text-center"><h3 class="text-lg font-semibold text-slate-500">Dépenses</h3><p class="text-2xl font-bold" style="color: ${COLORS.DEFAULT_EXPENSE};">${formatCurrency(realExpenses)}</p></div>
        <div class="card text-center"><h3 class="text-lg font-semibold text-slate-500">Épargne Totale</h3><p class="text-2xl font-bold" style="color: ${COLORS.EPARGNE};">${formatCurrency(totalSaved)}</p></div>
        <div class="card text-center"><h3 class="text-lg font-semibold text-slate-500">Taux d'épargne</h3><p class="text-2xl font-bold" style="color: ${COLORS.CREDITS};">${realIncome > 0 ? ((totalSaved / realIncome) * 100).toFixed(1) : 0}%</p></div>
    `;
}

function renderDashboardIncomeDetails(transactions) {
    const container = document.getElementById('dashboard-income-details');
    if (!container) return;
    const incomeTransactions = transactions.filter(t => (state.config.categories.find(c => c.name === t.category) || {}).type === 'Revenus');

    if (incomeTransactions.length === 0) {
        container.innerHTML = `<p class="text-center text-slate-400">Aucun revenu pour cette sélection.</p>`;
        return;
    }

    let incomeByPayer = {};
    incomeTransactions.forEach(t => {
        if (!incomeByPayer[t.payer]) incomeByPayer[t.payer] = 0;
        incomeByPayer[t.payer] += t.amount;
    });

    container.innerHTML = `<div class="space-y-2">${Object.entries(incomeByPayer).map(([payer, amount]) => `
        <div class="flex justify-between items-center text-lg">
            <span class="font-semibold">${payer}</span>
            <span class="font-bold" style="color: ${COLORS.REVENUS};">${formatCurrency(amount)}</span>
        </div>`).join('')}</div>`;
}

function renderDashboardCharts(transactions) {
    const getCatType = (t) => (state.config.categories.find(c => c.name === t.category) || {}).type;

    // Chart 1: By Type
    const typeChartCanvas = document.getElementById('dashboard-type-chart');
    if (typeChartCanvas) {
        const outflowTypes = state.config.types.filter(t => !['Revenus', 'Virement'].includes(t));
        const dataByType = outflowTypes.map(type => transactions.filter(t => getCatType(t) === type).reduce((sum, t) => sum + t.amount, 0));
        const totalOutflows = dataByType.reduce((a, b) => a + b, 0);

        const chartData = {
            labels: outflowTypes.filter((_, i) => dataByType[i] > 0),
            datasets: [{
                data: dataByType.filter(d => d > 0),
                backgroundColor: outflowTypes.filter((_, i) => dataByType[i] > 0).map(type => getTypeColor(type))
            }]
        };

        if (charts.dashboardType) charts.dashboardType.destroy();
        charts.dashboardType = new Chart(typeChartCanvas.getContext('2d'), {
            type: 'doughnut', data: chartData,
            options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' }, tooltip: { callbacks: { label: (c) => `${c.label}: ${formatCurrency(c.raw)}` } }, datalabels: { formatter: (v) => (totalOutflows > 0 ? (v / totalOutflows * 100).toFixed(0) : 0) + '%', color: '#fff' } } }
        });
    }

    // Chart 2: By Category
    const categoryChartCanvas = document.getElementById('dashboard-category-chart');
    if (categoryChartCanvas) {
        const expenseCategories = state.config.categories.filter(c => !['Revenus', 'Virement'].includes(c.type));
        const dataByCategory = expenseCategories.map(cat => transactions.filter(t => t.category === cat.name).reduce((sum, t) => sum + t.amount, 0));

        const chartData = {
            labels: expenseCategories.filter((_, i) => dataByCategory[i] > 0).map(c => c.name),
            datasets: [{
                label: 'Montant',
                data: dataByCategory.filter(d => d > 0),
                backgroundColor: expenseCategories.filter((_, i) => dataByCategory[i] > 0).map(c => getTypeColor(c.type))
            }]
        };

        if (charts.dashboardCategory) charts.dashboardCategory.destroy();
        charts.dashboardCategory = new Chart(categoryChartCanvas.getContext('2d'), {
            type: 'bar', data: chartData,
            options: { indexAxis: 'y', responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => `${c.label}: ${formatCurrency(c.raw)}` } } } }
        });
    }
}

function renderPersonalBreakdownChart(transactions, month) {
    const chartCanvas = document.getElementById('personal-breakdown-chart');
    if (!chartCanvas) return;

    const p1Name = state.config.people[0];
    const p2Name = state.config.people[1];
    const budgetItems = state.budgets[month]?.lines || []; // Access the 'lines' array
    const { p1Share, p2Share, p1Indiv, p2Indiv, p1Savings, p2Savings } = calculatePersonalBreakdown(budgetItems, month);

    const labels = [];
    const datasets = [
        { label: 'Part des dépenses communes', data: [], backgroundColor: COLORS.CREDITS },
        { label: 'Dépenses personnelles', data: [], backgroundColor: COLORS.FRAIS_FIXES },
        { label: 'Épargne', data: [], backgroundColor: COLORS.EPARGNE },
    ];

    if (state.dashboardFilters.person === 'all' || state.dashboardFilters.person === 'p1') {
        labels.push(p1Name);
        datasets[0].data.push(roundToCent(p1Share - p1Indiv));
        datasets[1].data.push(p1Indiv);
        datasets[2].data.push(p1Savings);
    }
    if (state.dashboardFilters.person === 'all' || state.dashboardFilters.person === 'p2') {
        labels.push(p2Name);
        datasets[0].data.push(roundToCent(p2Share - p2Indiv));
        datasets[1].data.push(p2Indiv);
        datasets[2].data.push(p2Savings);
    }

    if (charts.personalBreakdown) charts.personalBreakdown.destroy();
    charts.personalBreakdown = new Chart(chartCanvas.getContext('2d'), {
        type: 'bar',
        data: { labels, datasets },
        options: { indexAxis: 'y', responsive: true, maintainAspectRatio: false, scales: { x: { stacked: true, beginAtZero: true }, y: { stacked: true } }, plugins: { tooltip: { callbacks: { label: (c) => `${c.dataset.label}: ${formatCurrency(c.raw)}` } } } }
    });
}
    function renderTransactions(month) {
    const view = document.getElementById('transactions-view');
    if (!view) return;

    view.innerHTML = `
        <div id="month-navigator-transactions"></div>
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div class="lg:col-span-1 card h-fit">
                <h3 class="text-xl font-bold mb-4">Ajouter une Transaction</h3>
                <form id="add-transaction-form" class="space-y-4">
                    <input type="date" id="trans-date" class="w-full p-2 border rounded-lg" required>
                    <input type="text" id="trans-desc" placeholder="Description" class="w-full p-2 border rounded-lg" required>
                    <input type="number" id="trans-amount" placeholder="Montant (positif)" step="0.01" class="w-full p-2 border rounded-lg" required>
                    <select id="trans-category" class="w-full p-2 border rounded-lg bg-slate-50" required></select>
                    <select id="trans-subcategory" class="w-full p-2 border rounded-lg bg-slate-50" required></select>
                    <select id="trans-payer" class="w-full p-2 border rounded-lg" required></select>
                    <select id="trans-account" class="w-full p-2 border rounded-lg" required></select>
                    <button type="submit" class="w-full bg-lime-700 text-white font-bold py-2 px-4 rounded-lg hover:bg-lime-800 transition-colors">Ajouter</button>
                </form>
            </div>
            <div class="lg:col-span-2 card">
                <h3 class="text-xl font-bold mb-4">Historique du mois</h3>
                <p class="text-sm text-slate-400 -mt-3 mb-4">Cliquez sur une ligne pour l'éditer.</p>
                <div class="overflow-x-auto max-h-[500px]">
                    <table class="w-full text-left text-sm">
                        <thead>
                            <tr class="border-b sticky top-0 bg-white">
                                <th class="p-2">Date</th>
                                <th class="p-2">Description</th>
                                <th class="p-2">Créditeur</th>
                                <th class="p-2">Débiteur</th>
                                <th class="p-2 text-right">Montant</th>
                            </tr>
                        </thead>
                        <tbody id="transactions-table-body"></tbody>
                    </table>
                </div>
            </div>
        </div>
    `;

    renderMonthNavigator('transactions', month);
    populateTransactionForm();
    renderTransactionsTable(month);
}

function populateTransactionForm(formIdPrefix = 'trans') {
    const categorySelect = document.getElementById(`${formIdPrefix}-category`);
    const subcategorySelect = document.getElementById(`${formIdPrefix}-subcategory`);
    const payerSelect = document.getElementById(`${formIdPrefix}-payer`);
    const accountSelect = document.getElementById(`${formIdPrefix}-account`);
    if (!categorySelect) return; // View not rendered

    const availableCategories = state.config.categories.filter(c => c.type !== 'Virement');
    categorySelect.innerHTML = availableCategories.map(c => `<option value="${c.name}">${c.name}</option>`).join('');

    payerSelect.innerHTML = state.config.people.map(p => `<option value="${p}">${p}</option>`).join('');
    accountSelect.innerHTML = state.config.accounts.map(a => `<option value="${a.name}">${a.name}</option>`).join('');

    const updateSubcategories = () => {
        const selectedCategory = availableCategories.find(c => c.name === categorySelect.value);
        subcategorySelect.innerHTML = selectedCategory ? selectedCategory.subcategories.map(sc => `<option value="${sc}">${sc}</option>`).join('') : '';
    };
    categorySelect.addEventListener('change', updateSubcategories);
    updateSubcategories();

    if (formIdPrefix === 'trans') {
        document.getElementById('trans-date').valueAsDate = new Date();
    }
}

function renderTransactionsTable(month) {
    const tbody = document.getElementById('transactions-table-body');
    if (!tbody) return;
    tbody.innerHTML = '';

    state.transactions
        .filter(t => getMonthYear(t.date) === month)
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .forEach(t => {
            const row = document.createElement('tr');
            const catInfo = state.config.categories.find(c => c.name === t.category) || {};
            const type = catInfo.type;

            let amountColor = `text-[${getTypeColor(type)}]`;
            let creditor = t.account;
            let debtor = `<span class="text-slate-400">Externe</span>`;

            if (type === 'Revenus') {
                creditor = `<span class="text-slate-400">Externe</span>`;
                debtor = t.account;
            } else if (type === 'Virement') {
                creditor = t.payer;
            }

            row.className = 'border-b border-slate-100 hover:bg-slate-50 transaction-row';
            row.dataset.id = t.id; // Use Firestore document ID
            row.innerHTML = `
                <td class="p-2">${new Date(t.date).toLocaleDateString('fr-FR')}</td>
                <td class="p-2">${t.description} <span class="text-slate-400 text-xs">(${t.subcategory})</span></td>
                <td class="p-2">${creditor}</td>
                <td class="p-2">${debtor}</td>
                <td class="p-2 text-right font-semibold ${amountColor}">${formatCurrency(t.amount)}</td>
            `;
            tbody.appendChild(row);
        });
}
    function renderPlanning(month) {
    const view = document.getElementById('planning-view');
    if (!view) return;

    view.innerHTML = `
        <div class="flex justify-between items-center flex-wrap gap-4">
            <div id="month-navigator-planning"></div>
            <button id="planning-lock-btn" class="flex items-center space-x-2 p-2 rounded-lg bg-slate-100 hover:bg-slate-200 transition-colors">
                <span id="planning-lock-icon"></span>
                <span id="planning-lock-text"></span>
            </button>
        </div>
        <div class="grid grid-cols-1 lg:grid-cols-5 gap-6">
            <div id="planning-container" class="lg:col-span-3 card"></div>
            <div id="planning-summary-container" class="lg:col-span-2 space-y-6">
                <div class="card"><h3 class="text-xl font-bold mb-4">Bilan Base Zéro</h3><div id="budget-remaining-container"></div></div>
                <div class="card"><h3 class="text-xl font-bold mb-4">Résumé du Budget</h3><div id="planning-summary-dashboard"></div></div>
                <div class="card"><h3 class="text-xl font-bold mb-4">Versements Initiaux Recommandés</h3><div id="initial-payments-details"></div></div>
            </div>
        </div>
    `;

    renderMonthNavigator('planning', month);

    const isLocked = state.planningLocked[month] ?? true;
    const container = document.getElementById('planning-container');
    const monthlyBudgetDoc = state.budgets[month]; // Get the monthly budget document (which contains the lines array)

    if (!monthlyBudgetDoc) { // If no budget document exists for the month
        container.innerHTML = `
            <div class="text-center p-8">
                <p class="mb-4 text-slate-600">Aucun budget défini pour ${month}.</p>
                <button id="create-empty-budget-btn" class="bg-lime-700 text-white font-bold py-2 px-4 rounded-lg hover:bg-lime-800 transition-colors">
                    Créer une nouvelle fiche de budget
                </button>
            </div>`;
        document.getElementById('planning-lock-btn').style.display = 'none'; // Hide lock button
    } else { // If a monthly budget document exists (even if lines is empty)
        if (isLocked) {
            renderLockedPlanningView(container, month);
        } else {
            renderEditablePlanningView(container, month);
        }
        document.getElementById('planning-lock-btn').style.display = ''; // Ensure lock button is visible
    }

    updatePlanningLockButton(month, isLocked);
    updateBudgetRemaining(month);
    renderInitialPayments(month);
    renderPlanningSummaryDashboard(month);
}

function renderLockedPlanningView(container, month) {
    container.innerHTML = `<h3 class="text-xl font-bold mb-4">Suivi du Budget</h3>`;
    const analysisContainer = document.createElement('div');
    analysisContainer.className = 'space-y-2';
    container.appendChild(analysisContainer);
    const budgetItems = state.budgets[month]?.lines || [];
    const monthTransactions = state.transactions.filter(t => getMonthYear(new Date(t.date)) === month);
    renderHierarchicalRemainingView(analysisContainer, budgetItems, monthTransactions);
}

function renderHierarchicalRemainingView(container, budgetItems, transactionItems) {
    if (!container) return;

    const hasBudget = budgetItems && budgetItems.length > 0;
    const hasTransactions = transactionItems && transactionItems.length > 0;

    if (!hasBudget && !hasTransactions) {
        container.innerHTML = `<p class="text-center text-slate-400">Aucune donnée à analyser.</p>`;
        return;
    }

    const data = {};
    const relevantTypes = state.config.types.filter(t => !['Revenus', 'Virement'].includes(t));

    const aggregate = (source, targetKey, isBudget) => {
        source.forEach(item => {
            const catInfo = isBudget
                ? state.config.categories.find(c => c.subcategories.includes(item.subcategory))
                : state.config.categories.find(c => c.name === item.category);

            if (catInfo && relevantTypes.includes(catInfo.type)) {
                const type = catInfo.type;
                const category = catInfo.name;
                const subcategory = item.subcategory;

                if (!data[type]) data[type] = { budgeted: 0, actual: 0, categories: {} };
                if (!data[type].categories[category]) data[type].categories[category] = { budgeted: 0, actual: 0, subcategories: {} };
                if (!data[type].categories[category].subcategories[subcategory]) data[type].categories[category].subcategories[subcategory] = { budgeted: 0, actual: 0 };

                data[type].categories[category].subcategories[subcategory][targetKey] += item.amount;
                data[type].categories[category][targetKey] += item.amount;
                data[type][targetKey] += item.amount;
            }
        });
    };

    aggregate(budgetItems, 'budgeted', true);
    aggregate(transactionItems, 'actual', false);

    let html = '';
    for (const type in data) {
        const typeData = data[type];
        const typeRemaining = typeData.budgeted - typeData.actual;
        html += `<details class="p-3 rounded-lg bg-slate-100/80 mb-2">
            <summary class="font-bold text-lg flex justify-between items-center">
                <span>${type}</span>
                <span class="text-right ${typeRemaining >= 0 ? 'text-slate-800' : 'text-red-600'}">${formatCurrency(typeRemaining)}</span>
            </summary>
            <div class="mt-2 pl-4 space-y-2">`;

        for (const category in typeData.categories) {
            const catData = typeData.categories[category];
            const remaining = catData.budgeted - catData.actual;
            const percentage = catData.budgeted > 0 ? (catData.actual / catData.budgeted) * 100 : (catData.actual > 0 ? 100 : 0);
            const progressColor = percentage > 100 ? 'bg-red-500' : (percentage > 85 ? 'bg-yellow-500' : 'bg-green-500');

            html += `
                <details class="p-2 rounded-lg bg-white/50">
                    <summary class="grid grid-cols-2 md:grid-cols-4 items-center font-semibold">
                        <span class="col-span-1">${category}</span>
                        <div class="hidden md:block col-span-1 px-2">
                            <div class="progress-bar h-2"><div class="progress-bar-inner ${progressColor}" style="width: ${Math.min(100, percentage)}%;"></div></div>
                        </div>
                        <span class="col-span-1 md:col-span-1 text-right text-sm">
                            ${formatCurrency(catData.actual)} <span class="text-slate-500">(${percentage.toFixed(0)}%)</span>
                        </span>
                        <span class="col-span-1 text-right font-bold ${remaining >= 0 ? 'text-slate-700' : 'text-red-600'}">${formatCurrency(remaining)}</span>
                    </summary>
                    <div class="mt-2 pl-4 border-l-2 border-slate-200 text-sm">
                        ${Object.entries(catData.subcategories).filter(([_, subData]) => subData.budgeted > 0 || subData.actual > 0).map(([subcat, subData]) => {
                            const subRemaining = subData.budgeted - subData.actual;
                            return `
                                <div class="grid grid-cols-2 md:grid-cols-4 items-center py-1">
                                    <span class="col-span-1 text-slate-600">${subcat}</span>
                                    <span class="hidden md:block col-span-1"></span>
                                    <span class="col-span-1 md:col-span-1 text-right text-xs">${formatCurrency(subData.actual)} / ${formatCurrency(subData.budgeted)}</span>
                                    <span class="col-span-1 text-right font-semibold ${subRemaining >= 0 ? 'text-slate-600' : 'text-red-500'}">${formatCurrency(subRemaining)}</span>
                                </div>`;
                        }).join('')}
                    </div>
                </details>`;
        }
        html += `</div></details>`;
    }
    container.innerHTML = html || `<p class="text-center text-slate-400">Aucune dépense à analyser.</p>`;
}

function updatePlanningLockButton(month, isLocked) {
    const lockBtn = document.getElementById('planning-lock-btn');
    const lockIcon = document.getElementById('planning-lock-icon');
    const lockText = document.getElementById('planning-lock-text');
    if (!lockBtn) return;

    const monthlyBudgetDoc = state.budgets[month];
    if (!monthlyBudgetDoc) {
        lockBtn.style.display = 'none';
        return;
    }

    const remaining = calculateBudgetRemaining(month).remaining;
    lockBtn.disabled = !isLocked && Math.abs(remaining) > 0.01;

    if (isLocked) {
        lockIcon.textContent = '🔓';
        lockText.textContent = 'Déverrouiller';
        lockBtn.classList.add('bg-amber-100');
    } else {
        lockIcon.textContent = '🔒';
        lockText.textContent = 'Verrouiller';
        lockBtn.classList.remove('bg-amber-100');
    }
    lockBtn.style.display = ''; // Ensure it's visible if budget exists
}

function renderEditablePlanningView(container, month) {
    const budgetItems = state.budgets[month]?.lines || [];
    container.innerHTML = '';

    state.config.types.filter(type => type !== 'Virement').forEach(type => {
        const typeColorClass = type === 'Revenus' ? `text-[${COLORS.REVENUS}]` : `text-[${getTypeColor(type)}]`;
        let typeHtml = `<div class="space-y-4"><h3 class="text-xl font-bold mb-2 ${typeColorClass}">${type}</h3>`;
        let totalTypeBudgeted = 0;

        state.config.categories.filter(c => c.type === type).forEach(cat => {
            const itemsForCategory = budgetItems.filter(item => cat.subcategories.includes(item.subcategory));
            const budgetedSubcategories = new Set(itemsForCategory.map(item => item.subcategory));
            const catTotalBudgeted = itemsForCategory.reduce((sum, item) => sum + item.amount, 0);
            totalTypeBudgeted += catTotalBudgeted;

            typeHtml += `
                <div class="mb-4">
                    <h4 class="font-semibold text-slate-600 mb-1">${cat.name}</h4>
                    <table class="w-full text-sm">
                        <thead><tr class="text-left text-slate-500"><th class="p-2 font-medium w-2/5">Description</th><th class="p-2 font-medium">Sous-catégorie</th><th class="p-2 font-medium">Répartition</th><th class="p-2 font-medium text-right">Budget</th></tr></thead>
                        <tbody>
                            ${itemsForCategory.map(item => getBudgetItemRowHtml(item, cat)).join('')}
                            ${cat.subcategories.map(sc => {
                                if (!budgetedSubcategories.has(sc)) {
                                    return `<tr class="border-b border-slate-100 text-slate-400 group">
                                        <td class="p-2 italic">Non budgétisé</td>
                                        <td class="p-2">${sc}</td>
                                        <td class="p-2" colspan="2">
                                            <button data-category="${cat.name}" data-subcategory="${sc}" class="add-unbudgeted-item-btn text-lime-700 hover:text-lime-800 text-xs font-bold opacity-0 group-hover:opacity-100 transition-opacity">+ Ajouter</button>
                                        </td>
                                    </tr>`;
                                }
                                return '';
                            }).join('')}
                        </tbody>
                        <tfoot class="font-bold bg-slate-50"><tr><td class="p-2" colspan="3"><button data-category="${cat.name}" class="add-budget-item-btn text-lime-700 hover:text-lime-800 text-xs font-bold">+ Ajouter une ligne</button></td><td class="p-2 text-right">${formatCurrency(catTotalBudgeted)}</td></tr></tfoot>
                    </table>
                </div>`;
        });

        typeHtml += `<div class="mt-4 p-3 font-bold bg-slate-100 rounded-lg flex justify-between text-base shadow-inner"><span>Total ${type}</span><span class="text-right text-slate-900">${formatCurrency(totalTypeBudgeted)}</span></div></div>`;
        container.innerHTML += typeHtml;
    });
}

function getBudgetItemRowHtml(item, category) {
    return `
        <tr class="border-b border-slate-100 group" data-id="${item.id}">
            <td class="p-2"><input type="text" class="w-full p-1 border rounded-md budget-item-desc" value="${item.description || ''}" placeholder="Description"></td>
            <td class="p-2"><select class="w-full p-1 border rounded-md bg-slate-50 budget-item-subcategory">${category.subcategories.map(sc => `<option value="${sc}" ${sc === item.subcategory ? 'selected' : ''}>${sc}</option>`).join('')}</select></td>
            <td class="p-2"><select class="w-full p-1 border rounded-md bg-slate-50 budget-item-repartition">${getRepartitionOptionsHTML(item.repartition)}</select></td>
            <td class="p-2 relative">
                <input type="number" step="0.01" class="w-full p-1 border rounded-md text-right budget-item-amount" value="${item.amount}">
                <button class="delete-budget-item absolute -right-2 top-1 text-red-400 hover:text-red-600 text-lg font-bold opacity-0 group-hover:opacity-100 transition-opacity">&times;</button>
            </td>
        </tr>`;
}

function getRepartitionOptionsHTML(selectedValue) {
    return (state.config.repartitionModes || []).map(m => `<option value="${m}" ${m === selectedValue ? 'selected' : ''}>${getRepartitionLabel(m)}</option>`).join('');
}

function getRepartitionLabel(repString) {
    if (!repString) return '';
    const p1Name = state.config.people[0] || 'P1';
    const p2Name = state.config.people[1] || 'P2';
    return repString.replace('Personne 1', p1Name).replace('Personne 2', p2Name);
}

function openEditTransactionModal(transactionId) {
    const modal = document.getElementById('edit-transaction-modal');
    if (!modal) return;
    const transaction = state.transactions.find(t => t.id === transactionId);
    if (!transaction) return;

    document.getElementById('edit-trans-id').value = transaction.id;
    document.getElementById('edit-trans-date').value = transaction.date;
    document.getElementById('edit-trans-desc').value = transaction.description;
    document.getElementById('edit-trans-amount').value = transaction.amount;

    populateTransactionForm('edit-trans');

    document.getElementById('edit-trans-category').value = transaction.category;
    document.getElementById('edit-trans-category').dispatchEvent(new Event('change'));
    document.getElementById('edit-trans-subcategory').value = transaction.subcategory;
    document.getElementById('edit-trans-payer').value = transaction.payer;
    document.getElementById('edit-trans-account').value = transaction.account;

    modal.classList.remove('hidden');
}

function closeEditTransactionModal() {
    const modal = document.getElementById('edit-transaction-modal');
    if (modal) modal.classList.add('hidden');
}

function openEditTransferModal(transferId) {
    const modal = document.getElementById('edit-transfer-modal');
    if (!modal) return;
    const transfer = state.transactions.find(t => t.id === transferId);
    if (!transfer) return;

    document.getElementById('edit-transfer-id').value = transfer.id;
    document.getElementById('edit-transfer-date').value = transfer.date;
    document.getElementById('edit-transfer-desc').value = transfer.description;
    document.getElementById('edit-transfer-amount').value = transfer.amount;

    const subcatSelect = document.getElementById('edit-transfer-subcategory');
    const fromSelect = document.getElementById('edit-transfer-from-account');
    const toSelect = document.getElementById('edit-transfer-to-account');

    const transferCategory = state.config.categories.find(c => c.type === 'Virement');
    subcatSelect.innerHTML = transferCategory.subcategories.map(sc => `<option value="${sc}" ${sc === transfer.subcategory ? 'selected' : ''}>${sc}</option>`).join('');

    const accountOptions = state.config.accounts.map(a => `<option value="${a.name}">${a.name}</option>`).join('');
    fromSelect.innerHTML = accountOptions;
    toSelect.innerHTML = accountOptions;

    fromSelect.value = transfer.payer;
    toSelect.value = transfer.account;

    modal.classList.remove('hidden');
}

function closeEditTransferModal() {
    const modal = document.getElementById('edit-transfer-modal');
    if (modal) modal.classList.add('hidden');
}

function updateBudgetRemaining(month) {
    const container = document.getElementById('budget-remaining-container');
    if (!container) return;

    const { remaining, p1Remaining, p2Remaining } = calculateBudgetRemaining(month);
    const p1Name = state.config.people[0] || 'P1';
    const p2Name = state.config.people[1] || 'P2';

    container.innerHTML = `
        <div class="p-3 bg-slate-100 rounded-lg text-center">
            <p class="text-sm text-slate-600">Reste à allouer</p>
            <p class="text-2xl font-bold ${remaining < -0.01 ? 'text-red-600' : 'text-green-600'}">${formatCurrency(remaining)}</p>
        </div>
        <div class="mt-4 space-y-2 text-sm">
             <h4 class="font-bold text-slate-700">Position nette de chacun :</h4>
             <div class="flex justify-between"><span>${p1Name}:</span><span class="font-semibold">${formatCurrency(p1Remaining)}</span></div>
             <div class="flex justify-between"><span>${p2Name}:</span><span class="font-semibold">${formatCurrency(p2Remaining)}</span></div>
        </div>
    `;
}

function renderInitialPayments(month) {
    const container = document.getElementById('initial-payments-details');
    if (!container) return;

    const { p1Contribution, p2Contribution } = calculateInitialPayments(month);

    const p1Name = state.config.people[0] || 'P1';
    const p2Name = state.config.people[1] || 'P2';

    const transfers = [];
    if (p1Contribution > 0) transfers.push({ from: `Personnel (${p1Name})`, to: 'Commun (EGAL)', amount: p1Contribution });
    if (p2Contribution > 0) transfers.push({ from: `Personnel (${p2Name})`, to: 'Commun (EGAL)', amount: p2Contribution });

    if (transfers.length === 0) {
        container.innerHTML = `<p class="text-center text-slate-400">Aucun versement commun nécessaire.</p>`;
        return;
    }

    container.innerHTML = `
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
            ${transfers.map(t => `
                <div class="p-4 bg-slate-50 rounded-lg flex-grow text-center shadow-sm border">
                    <p class="text-sm text-slate-600">Virement de</p>
                    <p class="font-bold text-2xl text-sky-700 my-1">${formatCurrency(t.amount)}</p>
                    <p class="text-sm">Du pot <strong>${t.from}</strong></p>
                    <p class="text-sm">vers le pot <strong>${t.to}</strong></p>
                </div>
            `).join('')}
        </div>
    `;
}

function renderPlanningSummaryDashboard(month) {
    const container = document.getElementById('planning-summary-dashboard');
    if (!container) return;

    const budgetItems = state.budgets[month]?.lines || [];
    if (budgetItems.length === 0) {
        container.innerHTML = `<p class="text-center text-slate-400">Aucun budget à résumer.</p>`;
        return;
    }

    let byType = {};
    state.config.types.forEach(t => byType[t] = 0);
    let byRep = { 'Personnel (Personne 1)': 0, 'Personnel (Personne 2)': 0, 'PRORATA': 0, 'EGAL': 0 };

    budgetItems.forEach(item => {
        const cat = state.config.categories.find(c => c.subcategories.includes(item.subcategory));
        if(cat) {
            byType[cat.type] += item.amount;
            if (cat.type !== 'Revenus' && byRep[item.repartition] !== undefined) {
                byRep[item.repartition] += item.amount;
            }
        }
    });

    const totalIncome = byType['Revenus'] || 0;
    const totalOutflowsByRep = Object.values(byRep).reduce((a, b) => a + b, 0);

    container.innerHTML = `
        <div class="space-y-4 text-sm">
            <div>
                <h5 class="font-bold mb-1">Par Type</h5>
                ${Object.entries(byType).filter(([_, amount]) => amount > 0).map(([type, amount]) => `
                    <div class="flex justify-between">
                        <span>${type} ${totalIncome > 0 && type !== 'Revenus' ? `<span class="text-xs text-slate-500">(${(amount / totalIncome * 100).toFixed(0)}%)</span>` : ''}</span>
                        <span class="font-semibold">${formatCurrency(amount)}</span>
                    </div>`).join('')}
            </div>
            <div>
                <h5 class="font-bold mb-1 mt-3">Répartition des Sorties</h5>
                 ${Object.entries(byRep).filter(([_, amount]) => amount > 0).map(([rep, amount]) => `
                    <div class="flex justify-between">
                        <span>
                            ${getRepartitionLabel(rep)}
                            ${totalOutflowsByRep > 0 ? `<span class="text-xs text-slate-500">(${(amount / totalOutflowsByRep * 100).toFixed(0)}%)</span>` : ''}
                        </span>
                        <span class="font-semibold">${formatCurrency(amount)}</span>
                    </div>`).join('')}
            </div>
        </div>
    `;
}
    function renderAnnual() {
    const view = document.getElementById('annual-view');
    if (!view) return;

    view.innerHTML = `
        <h2 class="text-2xl font-bold text-slate-800">Bilan Annuel</h2>
        <div id="annual-summary-cards" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"></div>
        <div class="card">
            <h3 class="text-xl font-bold mb-4">Analyse Annuelle des Dépenses</h3>
            <div id="annual-expense-analysis" class="space-y-2"></div>
        </div>
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div class="card">
                <h3 class="text-xl font-bold text-center mb-4">Flux Mensuels (Revenus vs Sorties)</h3>
                <div class="chart-container h-[400px]"><canvas id="annual-income-expenses-chart"></canvas></div>
            </div>
            <div class="card">
                <h3 class="text-xl font-bold text-center mb-4">Composition des Dépenses Annuelles</h3>
                <div class="chart-container h-[400px]"><canvas id="annual-expense-type-chart"></canvas></div>
            </div>
        </div>
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div class="lg:col-span-1 card h-fit">
                <h3 class="text-xl font-bold mb-4">Ajouter un Virement / Rattrapage</h3>
                <form id="add-transfer-form" class="space-y-4"></form>
            </div>
            <div class="lg:col-span-2 card">
                <h3 class="text-xl font-bold mb-4">Historique des Virements & Rattrapages</h3>
                <div class="overflow-x-auto max-h-[500px]">
                    <table class="w-full text-left text-sm">
                        <thead><tr class="border-b sticky top-0 bg-white"><th class="p-2">Date</th><th class="p-2">Description</th><th class="p-2">Créditeur</th><th class="p-2">Débiteur</th><th class="p-2 text-right">Montant</th></tr></thead>
                        <tbody id="transfers-table-body"></tbody>
                    </table>
                </div>
            </div>
        </div>
        <div class="card">
            <h3 class="text-xl font-bold mb-4">Rééquilibrage des Comptes Physiques</h3>
            <p class="text-sm text-slate-500 -mt-3 mb-4">Suggère les virements pour que l'épargne nette de chacun se retrouve sur son compte individuel principal.</p>
            <div id="annual-rebalancing-container"></div>
        </div>
    `;

    const allTransactions = state.transactions;
    const allBudgetItems = Object.values(state.budgets).flatMap(monthlyBudget => monthlyBudget.lines || []);

    renderAnnualSummaryCards(allTransactions);
    renderAnnualCharts(allTransactions);
    renderAnnualTransfersFormsAndTable(allTransactions);
    renderHierarchicalRemainingView(document.getElementById('annual-expense-analysis'), allBudgetItems, allTransactions);
    renderAnnualRebalancing(allBudgetItems);
}



function renderAnnualCharts(transactions) {
    const months = [...new Set(transactions.map(t => getMonthYear(t.date)))].sort((a, b) => new Date(a.split(' ')[1], getMonthIndex(a.split(' ')[0])) - new Date(b.split(' ')[1], getMonthIndex(b.split(' ')[0])));
    const getCatType = (t) => (state.config.categories.find(c => c.name === t.category) || {}).type;

    // --- Grouped Bar Chart ---
    const fluxCanvas = document.getElementById('annual-income-expenses-chart');
    if (fluxCanvas) {
        const incomeData = months.map(m => transactions.filter(t => getMonthYear(t.date) === m && getCatType(t) === 'Revenus').reduce((s, t) => s + t.amount, 0));
        const outflowData = months.map(m => transactions.filter(t => getMonthYear(t.date) === m && ['Frais Fixes', 'Dépenses Variables', 'Crédits / Dettes', 'Epargne & Investissement'].includes(getCatType(t))).reduce((s, t) => s + t.amount, 0));

        const datasets = [
            { label: 'Revenus', data: incomeData, backgroundColor: COLORS.REVENUS },
            { label: 'Sorties', data: outflowData, backgroundColor: COLORS.DEFAULT_EXPENSE },
        ];

        if (charts.annualIncomeExpenses) charts.annualIncomeExpenses.destroy();
        charts.annualIncomeExpenses = new Chart(fluxCanvas.getContext('2d'), {
            type: 'bar',
            data: { labels: months, datasets: datasets },
            options: {
                responsive: true, maintainAspectRatio: false,
                scales: { y: { beginAtZero: true, stacked: false }, x: { stacked: false } },
                plugins: { tooltip: { mode: 'index' } }
            }
        });
    }

    // --- Pie Chart ---
    const pieCanvas = document.getElementById('annual-expense-type-chart');
    if (pieCanvas) {
        const expenseTypesForPie = ['Frais Fixes', 'Dépenses Variables', 'Crédits / Dettes', 'Epargne & Investissement'];
        const labels = [], data = [], colors = [];

        expenseTypesForPie.forEach(type => {
            const total = transactions.filter(t => getCatType(t) === type).reduce((s, t) => s + t.amount, 0);
            if (total > 0) {
                labels.push(type);
                data.push(total);
                colors.push(getTypeColor(type));
            }
        });

        if (charts.annualExpenseType) charts.annualExpenseType.destroy();
        charts.annualExpenseType = new Chart(pieCanvas.getContext('2d'), {
            type: 'pie',
            data: {
                labels: labels,
                datasets: [{ data: data, backgroundColor: colors }]
            },
            options: {
                responsive: true, maintainAspectRatio: false,
                plugins: {
                    legend: { position: 'bottom' },
                    tooltip: { callbacks: { label: (c) => `${c.label}: ${formatCurrency(c.raw)}` } }
                }
            }
        });
    }
}

function renderAnnualRebalancing(budgetItems) {
    const container = document.getElementById('annual-rebalancing-container');
    if (!container) return;

    const p1Name = state.config.people[0];
    const p2Name = state.config.people[1];
    const balances = {};
    state.config.accounts.forEach(acc => { balances[acc.name] = 0; });

    // Calculate theoretical balances based on budget items
    let totalPlannedIncome = { p1: 0, p2: 0 };
    budgetItems.forEach(item => {
        const catInfo = state.config.categories.find(c => c.subcategories.includes(item.subcategory));
        if (!catInfo) return;

        if (catInfo.type === 'Revenus') {
            if (item.repartition.includes('Personne 1')) totalPlannedIncome.p1 += item.amount;
            else if (item.repartition.includes('Personne 2')) totalPlannedIncome.p2 += item.amount;
            else { totalPlannedIncome.p1 += item.amount / 2; totalPlannedIncome.p2 += item.amount / 2; }
        }
    });

    const totalIncomeOverall = totalPlannedIncome.p1 + totalPlannedIncome.p2;
    const prorataP1 = totalIncomeOverall > 0 ? totalPlannedIncome.p1 / totalIncomeOverall : 0.5;
    const prorataP2 = 1 - prorataP1;

    let totalPlannedShare = { p1: 0, p2: 0 };
    budgetItems.forEach(item => {
        const catType = (state.config.categories.find(c => c.subcategories.includes(item.subcategory)) || {}).type;
        if (['Revenus', 'Virement'].includes(catType)) return;

        const repartition = item.repartition;
        if (repartition === `Personnel (Personne 1)`) { totalPlannedShare.p1 += item.amount; }
        else if (repartition === `Personnel (Personne 2)`) { totalPlannedShare.p2 += item.amount; }
        else if (repartition === 'EGAL') { totalPlannedShare.p1 += item.amount / 2; totalPlannedShare.p2 += item.amount / 2; }
        else if (repartition === 'PRORATA') { totalPlannedShare.p1 += item.amount * prorataP1; totalPlannedShare.p2 += item.amount * prorataP2; }
    });

    const p1NetWorth = roundToCent(totalPlannedIncome.p1 - totalPlannedShare.p1);
    const p2NetWorth = roundToCent(totalPlannedIncome.p2 - totalPlannedShare.p2);

    const targetBalances = {};
    state.config.accounts.forEach(acc => { targetBalances[acc.name] = 0; });
    const p1TargetAccount = state.config.accounts.find(a => a.repartition === `Personnel (Personne 1)`)?.name;
    const p2TargetAccount = state.config.accounts.find(a => a.repartition === `Personnel (Personne 2)`)?.name;
    if (p1TargetAccount) targetBalances[p1TargetAccount] = p1NetWorth;
    if (p2TargetAccount) targetBalances[p2TargetAccount] = p2NetWorth;

    // For rebalancing, we need actual balances from transactions, not budget items.
    // This function should ideally be split or receive actual transactions.
    // For now, I will assume the existing transaction-based balance calculation is correct
    // and only adjust the target based on budget.
    const actualBalances = calculateActualAccountBalances(state.transactions); // Keep using actual transactions for actual balances

    const balanceData = state.config.accounts.map(acc => ({
        name: acc.name,
        actual: actualBalances[acc.name] || 0,
        target: targetBalances[acc.name] || 0,
        delta: (actualBalances[acc.name] || 0) - (targetBalances[acc.name] || 0)
    }));

    const deltasByRep = { 'PRORATA': 0, 'EGAL': 0, 'Personnel (Personne 1)': 0, 'Personnel (Personne 2)': 0 };
    balanceData.forEach(accData => {
        const accountConfig = state.config.accounts.find(acc => acc.name === accData.name);
        if (accountConfig && deltasByRep[accountConfig.repartition] !== undefined) {
            deltasByRep[accountConfig.repartition] += accData.delta;
        }
    });

    let sources = Object.entries(deltasByRep).filter(([_, delta]) => delta > 0.01).map(([rep, delta]) => ({ name: rep, amount: delta }));
    let sinks = Object.entries(deltasByRep).filter(([_, delta]) => delta < -0.01).map(([rep, delta]) => ({ name: rep, amount: -delta }));
    const transfers = [];

    while (sinks.length > 0 && sources.length > 0) {
        const sink = sinks[0];
        const source = sources[0];
        const amount = Math.min(sink.amount, source.amount);

        if (amount > 0.01) {
            transfers.push({ from: source.name, to: sink.name, amount: roundToCent(amount) });
        }

        sink.amount -= amount;
        source.amount -= amount;

        if (sink.amount < 0.01) sinks.shift();
        if (source.amount < 0.01) sources.shift();
    }

    return { balanceData, transfers };
}

function renderAnnualSummaryCards(transactions) {
    const container = document.getElementById('annual-summary-cards');
    if (!container) return;

    const getCatType = (t) => (state.config.categories.find(c => c.name === t.category) || {}).type;
    const totalIncome = transactions.filter(t => getCatType(t) === 'Revenus').reduce((s, t) => s + t.amount, 0);
    const totalExpenses = transactions.filter(t => ['Frais Fixes', 'Dépenses Variables', 'Crédits / Dettes'].includes(getCatType(t))).reduce((s, t) => s + t.amount, 0);
    const plannedSavings = transactions.filter(t => getCatType(t) === 'Epargne & Investissement').reduce((s, t) => s + t.amount, 0);
    const totalSaved = totalIncome - totalExpenses;
    const savingsRate = totalIncome > 0 ? (totalSaved / totalIncome) * 100 : 0;

    container.innerHTML = `
        <div class="card text-center"><h3 class="text-lg font-semibold text-slate-500">Revenus Annuels</h3><p class="text-2xl font-bold" style="color: ${COLORS.REVENUS};">${formatCurrency(totalIncome)}</p></div>
        <div class="card text-center"><h3 class="text-lg font-semibold text-slate-500">Dépenses Annuelles</h3><p class="text-2xl font-bold" style="color: ${COLORS.DEFAULT_EXPENSE};">${formatCurrency(totalExpenses)}</p></div>
        <div class="card text-center"><h3 class="text-lg font-semibold text-slate-500">Épargne Annuelle</h3><p class="text-2xl font-bold" style="color: ${COLORS.EPARGNE};">${formatCurrency(totalSaved)}</p></div>
        <div class="card text-center"><h3 class="text-lg font-semibold text-slate-500">Taux d'épargne</h3><p class="text-2xl font-bold" style="color: ${COLORS.CREDITS};">${savingsRate.toFixed(1)}%</p></div>
    `;
}

function renderAnnualTransfersFormsAndTable(transactions) {
    const form = document.getElementById('add-transfer-form');
    const tbody = document.getElementById('transfers-table-body');
    if (!form || !tbody) return;

    const transferCategory = state.config.categories.find(c => c.type === 'Virement');
    const accountOptions = state.config.accounts.map(a => `<option value="${a.name}">${a.name}</option>`).join('');
    form.innerHTML = `
        <input type="date" id="transfer-date" class="w-full p-2 border rounded-lg" required>
        <input type="number" id="transfer-amount" placeholder="Montant" step="0.01" class="w-full p-2 border rounded-lg" required>
        <select id="transfer-subcategory" class="w-full p-2 border rounded-lg bg-slate-50" required>${transferCategory ? transferCategory.subcategories.map(sc => `<option value="${sc}">${sc}</option>`).join('') : ''}</select>
        <div class="grid grid-cols-2 gap-2">
            <div><label for="transfer-from-account" class="text-sm font-semibold">Du Compte</label><select id="transfer-from-account" class="w-full p-2 border rounded-lg" required>${accountOptions}</select></div>
            <div><label for="transfer-to-account" class="text-sm font-semibold">Au Compte</label><select id="transfer-to-account" class="w-full p-2 border rounded-lg" required>${accountOptions}</select></div>
        </div>
        <input type="text" id="transfer-desc" placeholder="Description" class="w-full p-2 border rounded-lg" required>
        <button type="submit" class="w-full bg-sky-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-sky-700 transition-colors">Ajouter Virement</button>
    `;
    document.getElementById('transfer-date').valueAsDate = new Date();

    tbody.innerHTML = transactions
        .filter(t => (state.config.categories.find(c => c.name === t.category) || {}).type === 'Virement')
        .sort((a,b) => new Date(b.date) - new Date(a.date))
        .map(t => `<tr class="border-b border-slate-100 hover:bg-slate-50 transfer-row" data-id="${t.id}">
            <td class="p-2">${new Date(t.date).toLocaleDateString('fr-FR')}</td>
            <td class="p-2">${t.description}</td>
            <td class="p-2">${t.payer}</td>
            <td class="p-2">${t.account}</td>
            <td class="p-2 text-right font-semibold" style="color: ${COLORS.VIREMENT};">${formatCurrency(t.amount)}</td>
        </tr>`).join('');
}


function renderConfig() {
    const view = document.getElementById('config-view');
    if (!view) return;

    view.innerHTML = `
        <h2 class="text-2xl font-bold text-slate-800">Configuration</h2>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div class="card">
                <h3 class="text-xl font-bold mb-4">Personnes</h3>
                <div class="space-y-2">
                    <div><label for="person1-name" class="font-semibold">Personne 1:</label><input type="text" id="person1-name" class="w-full p-2 border rounded-lg mt-1" value="${state.config.people[0] || ''}"></div>
                    <div><label for="person2-name" class="font-semibold">Personne 2:</label><input type="text" id="person2-name" class="w-full p-2 border rounded-lg mt-1" value="${state.config.people[1] || ''}"></div>
                </div>
            </div>
            <div class="card">
                <h3 class="text-xl font-bold mb-4">Comptes</h3>
                <div id="config-accounts-container" class="space-y-2"></div>
                <button id="add-account-btn" class="mt-4 bg-slate-200 text-slate-800 font-bold py-2 px-4 rounded-lg hover:bg-slate-300 transition-colors text-sm">Ajouter un compte</button>
            </div>
        </div>
        <div class="card">
            <h3 class="text-xl font-bold mb-4">Catégories & Sous-catégories</h3>
            <div id="config-categories-container" class="space-y-4"></div>
            <button id="add-category-btn" class="mt-4 bg-slate-200 text-slate-800 font-bold py-2 px-4 rounded-lg hover:bg-slate-300 transition-colors text-sm">Ajouter une catégorie</button>
        </div>
        <div class="flex justify-end">
            <button id="save-config-btn" class="bg-lime-700 text-white font-bold py-2 px-6 rounded-lg hover:bg-lime-800 transition-colors">Sauvegarder la Configuration</button>
        </div>
    `;

    renderConfigAccounts();
    renderConfigCategories();
}

function renderConfigAccounts() {
    const container = document.getElementById('config-accounts-container');
    if (!container) return;
    container.innerHTML = (state.config.accounts || []).map((acc, index) => `
        <div class="flex items-center space-x-2">
            <input type="text" value="${acc.name}" data-index="${index}" class="config-account-name w-1/2 p-1 border rounded-lg">
            <select data-index="${index}" class="config-account-repartition w-1/2 p-1 border rounded-lg">${getRepartitionOptionsHTML(acc.repartition)}</select>
            <button data-index="${index}" class="delete-account-btn text-red-400 hover:text-red-600 text-lg font-bold">&times;</button>
        </div>`).join('');
}

function renderConfigCategories() {
    const container = document.getElementById('config-categories-container');
    if (!container) return;
    container.innerHTML = (state.config.categories || []).map((cat, index) => `
        <div class="p-3 border rounded-lg">
            <div class="grid grid-cols-2 gap-2 items-center">
                <input type="text" value="${cat.name}" data-index="${index}" class="config-category-name w-full p-1 border rounded-lg font-semibold">
                <select data-index="${index}" class="config-category-type w-full p-1 border rounded-lg">${state.config.types.map(t => `<option value="${t}" ${t === cat.type ? 'selected' : ''}>${t}</option>`).join('')}</select>
                <button data-index="${index}" class="delete-category-btn text-red-400 hover:text-red-600 text-lg font-bold">&times;</button>
            </div>
            <div class="mt-2 pl-2 border-l-2 border-slate-200 space-y-1" data-cat-index="${index}">
                ${cat.subcategories.map((sc, scIndex) => `
                    <div class="flex items-center justify-between">
                        <input type="text" value="${sc}" data-subcat-index="${scIndex}" class="config-subcategory-name w-full p-1 border-transparent hover:border-slate-200 rounded-lg">
                        <button data-cat-index="${index}" data-subcat-index="${scIndex}" class="delete-subcategory-btn text-red-400 hover:text-red-600 text-lg font-bold">&times;</button>
                    </div>`).join('')}
                 <input type="text" placeholder="+ Ajouter sous-catégorie" data-cat-index="${index}" class="add-subcategory-input w-full p-1 text-sm text-slate-500">
            </div>
        </div>`).join('');
}

    // =================================================================================
// V. CALCULATIONS
// =================================================================================

function getFilteredDashboardData(month) {
    const monthTransactions = state.transactions.filter(t => getMonthYear(t.date) === month);
    const budgetItems = state.budgets[month]?.lines || []; // Access the 'lines' array
    // Filtering logic will be applied here based on state.dashboardFilters
    return { filteredTransactions: monthTransactions, budgetItems };
}

function calculateBudgetRemaining(month) {
    const budgetItems = state.budgets[month]?.lines || [];
    let totalIncome = 0, totalExpenses = 0, p1PlannedIncome = 0, p2PlannedIncome = 0, p1ShareOfExpenses = 0, p2ShareOfExpenses = 0;

    budgetItems.forEach(item => {
        const amount = parseFloat(item.amount || 0);
        const category = state.config.categories.find(c => c.subcategories.includes(item.subcategory));
        if (!category || category.type === 'Virement') return;

        if (category.type === 'Revenus') {
            totalIncome += amount;
            if (item.repartition.includes('Personne 1')) p1PlannedIncome += amount;
            else if (item.repartition.includes('Personne 2')) p2PlannedIncome += amount;
            else { p1PlannedIncome += amount / 2; p2PlannedIncome += amount / 2; }
        } else {
            totalExpenses += amount;
        }
    });

    const totalPlannedIncome = p1PlannedIncome + p2PlannedIncome;
    const p1Prorata = totalPlannedIncome > 0 ? p1PlannedIncome / totalPlannedIncome : 0.5;
    const p2Prorata = 1 - p1Prorata;

    budgetItems.forEach(item => {
         const amount = parseFloat(item.amount || 0);
         const category = state.config.categories.find(c => c.subcategories.includes(item.subcategory));
         if (!category || category.type === 'Revenus' || category.type === 'Virement') return;

         if (item.repartition.includes('Personne 1')) p1ShareOfExpenses += amount;
         else if (item.repartition.includes('Personne 2')) p2ShareOfExpenses += amount;
         else if (item.repartition === 'EGAL') { p1ShareOfExpenses += amount / 2; p2ShareOfExpenses += amount / 2; }
         else if (item.repartition === 'PRORATA') { p1ShareOfExpenses += amount * p1Prorata; p2ShareOfExpenses += amount * p2Prorata; }
    });

    return {
        remaining: roundToCent(totalIncome - totalExpenses),
        p1Remaining: roundToCent(p1PlannedIncome - p1ShareOfExpenses),
        p2Remaining: roundToCent(p2PlannedIncome - p2ShareOfExpenses)
    };
}

function calculateInitialPayments(month) {
    const budgetItems = state.budgets[month]?.lines || [];
    const p1Name = state.config.people[0];
    const p2Name = state.config.people[1];

    let planned = { incomeP1: 0, incomeP2: 0 };
    let fundingNeeded = { EGAL: 0, PRORATA: 0 };

    budgetItems.forEach(item => {
        const category = state.config.categories.find(c => c.subcategories.includes(item.subcategory));
        if (!category || category.type === 'Virement') return;
        const amount = parseFloat(item.amount || 0);

        if (category.type === 'Revenus') {
             if (item.repartition === `Personnel (Personne 1)`) planned.incomeP1 += amount;
             else if (item.repartition === `Personnel (Personne 2)`) planned.incomeP2 += amount;
             else { planned.incomeP1 += amount / 2; planned.incomeP2 += amount / 2; }
        } else {
            if (item.repartition === 'EGAL') fundingNeeded.EGAL += amount;
            else if (item.repartition === 'PRORATA') fundingNeeded.PRORATA += amount;
        }
    });

    const totalPlannedIncome = planned.incomeP1 + planned.incomeP2;
    const prorataShareP1 = totalPlannedIncome > 0 ? planned.incomeP1 / totalPlannedIncome : 0.5;
    const prorataShareP2 = 1 - prorataShareP1;

    const p1Contribution = roundToCent((fundingNeeded.EGAL / 2) + (fundingNeeded.PRORATA * prorataShareP1));
    const p2Contribution = roundToCent((fundingNeeded.EGAL / 2) + (fundingNeeded.PRORATA * prorataShareP2));

    return { p1Contribution, p2Contribution };
}

function calculatePersonalBreakdown(budgetItems, month) {
    const p1Name = state.config.people[0];
    const p2Name = state.config.people[1];

    const incomeP1 = budgetItems.filter(t => t.repartition.includes('Personne 1') && (state.config.categories.find(c => c.subcategories.includes(t.subcategory)) || {}).type === 'Revenus').reduce((sum, t) => sum + t.amount, 0);
    const incomeP2 = budgetItems.filter(t => t.repartition.includes('Personne 2') && (state.config.categories.find(c => c.subcategories.includes(t.subcategory)) || {}).type === 'Revenus').reduce((sum, t) => sum + t.amount, 0);
    const totalIncome = incomeP1 + incomeP2;
    const prorataP1 = totalIncome > 0 ? incomeP1 / totalIncome : 0.5;
    const prorataP2 = 1 - prorataP1;

    let p1Share = 0, p2Share = 0, p1Indiv = 0, p2Indiv = 0;
    budgetItems.forEach(t => {
        const catType = (state.config.categories.find(c => c.subcategories.includes(t.subcategory)) || {}).type;
        if (['Revenus', 'Virement'].includes(catType)) return;

        const repartition = t.repartition;
        if (repartition === `Personnel (Personne 1)`) { p1Share += t.amount; p1Indiv += t.amount; }
        else if (repartition === `Personnel (Personne 2)`) { p2Share += t.amount; p2Indiv += t.amount; }
        else if (repartition === 'EGAL') { p1Share += t.amount / 2; p2Share += t.amount / 2; }
        else if (repartition === 'PRORATA') { p1Share += t.amount * prorataP1; p2Share += t.amount * prorataP2; }
    });

    const p1Savings = roundToCent(incomeP1 - p1Share);
    const p2Savings = roundToCent(incomeP2 - p2Share);

    return { p1Share, p2Share, p1Indiv, p2Indiv, p1Savings, p2Savings };
}

function calculateActualAccountBalances(transactions) {
    const balances = {};
    state.config.accounts.forEach(acc => { balances[acc.name] = 0; });

    transactions.forEach(t => {
        const catType = (state.config.categories.find(c => c.name === t.category) || {}).type;
        if (catType === 'Revenus') { if (balances[t.account] !== undefined) balances[t.account] += t.amount; }
        else if (catType === 'Virement') { if (balances[t.payer] !== undefined) balances[t.payer] -= t.amount; if (balances[t.account] !== undefined) balances[t.account] += t.amount; }
        else { if (balances[t.account] !== undefined) balances[t.account] -= t.amount; }
    });
    return balances;
}

function calculateRebalancing(budgetItems) {
    const p1Name = state.config.people[0];
    const p2Name = state.config.people[1];
    const balances = {};
    state.config.accounts.forEach(acc => { balances[acc.name] = 0; });

    // Calculate theoretical balances based on budget items
    let totalPlannedIncome = { p1: 0, p2: 0 };
    budgetItems.forEach(item => {
        const catInfo = state.config.categories.find(c => c.subcategories.includes(item.subcategory));
        if (!catInfo) return;

        if (catInfo.type === 'Revenus') {
            if (item.repartition.includes('Personne 1')) totalPlannedIncome.p1 += item.amount;
            else if (item.repartition.includes('Personne 2')) totalPlannedIncome.p2 += item.amount;
            else { totalPlannedIncome.p1 += item.amount / 2; totalPlannedIncome.p2 += item.amount / 2; }
        }
    });

    const totalIncomeOverall = totalPlannedIncome.p1 + totalPlannedIncome.p2;
    const prorataP1 = totalIncomeOverall > 0 ? totalPlannedIncome.p1 / totalIncomeOverall : 0.5;
    const prorataP2 = 1 - prorataP1;

    let totalPlannedShare = { p1: 0, p2: 0 };
    budgetItems.forEach(item => {
        const catType = (state.config.categories.find(c => c.subcategories.includes(item.subcategory)) || {}).type;
        if (['Revenus', 'Virement'].includes(catType)) return;

        const repartition = item.repartition;
        if (repartition === `Personnel (Personne 1)`) { totalPlannedShare.p1 += item.amount; }
        else if (repartition === `Personnel (Personne 2)`) { totalPlannedShare.p2 += item.amount; }
        else if (repartition === 'EGAL') { totalPlannedShare.p1 += item.amount / 2; totalPlannedShare.p2 += item.amount / 2; }
        else if (repartition === 'PRORATA') { totalPlannedShare.p1 += item.amount * prorataP1; totalPlannedShare.p2 += item.amount * prorataP2; }
    });

    const p1NetWorth = roundToCent(totalPlannedIncome.p1 - totalPlannedShare.p1);
    const p2NetWorth = roundToCent(totalPlannedIncome.p2 - totalPlannedShare.p2);

    const targetBalances = {};
    state.config.accounts.forEach(acc => { targetBalances[acc.name] = 0; });
    const p1TargetAccount = state.config.accounts.find(a => a.repartition === `Personnel (Personne 1)`)?.name;
    const p2TargetAccount = state.config.accounts.find(a => a.repartition === `Personnel (Personne 2)`)?.name;
    if (p1TargetAccount) targetBalances[p1TargetAccount] = p1NetWorth;
    if (p2TargetAccount) targetBalances[p2TargetAccount] = p2NetWorth;

    // For rebalancing, we need actual balances from transactions, not budget items.
    // This function should ideally be split or receive actual transactions.
    // For now, I will assume the existing transaction-based balance calculation is correct
    // and only adjust the target based on budget.
    const actualBalances = calculateActualAccountBalances(state.transactions); // Keep using actual transactions for actual balances

    const balanceData = state.config.accounts.map(acc => ({
        name: acc.name,
        actual: actualBalances[acc.name] || 0,
        target: targetBalances[acc.name] || 0,
        delta: (actualBalances[acc.name] || 0) - (targetBalances[acc.name] || 0)
    }));

    const deltasByRep = { 'PRORATA': 0, 'EGAL': 0, 'Personnel (Personne 1)': 0, 'Personnel (Personne 2)': 0 };
    balanceData.forEach(accData => {
        const accountConfig = state.config.accounts.find(acc => acc.name === accData.name);
        if (accountConfig && deltasByRep[accountConfig.repartition] !== undefined) {
            deltasByRep[accountConfig.repartition] += accData.delta;
        }
    });

    let sources = Object.entries(deltasByRep).filter(([_, delta]) => delta > 0.01).map(([rep, delta]) => ({ name: rep, amount: delta }));
    let sinks = Object.entries(deltasByRep).filter(([_, delta]) => delta < -0.01).map(([rep, delta]) => ({ name: rep, amount: -delta }));
    const transfers = [];

    while (sinks.length > 0 && sources.length > 0) {
        const sink = sinks[0];
        const source = sources[0];
        const amount = Math.min(sink.amount, source.amount);

        if (amount > 0.01) {
            transfers.push({ from: source.name, to: sink.name, amount: roundToCent(amount) });
        }

        sink.amount -= amount;
        source.amount -= amount;

        if (sink.amount < 0.01) sinks.shift();
        if (source.amount < 0.01) sources.shift();
    }

    return { balanceData, transfers };
}

// =================================================================================
// VI. EVENT LISTENERS
// =================================================================================
function setupEventListeners() {
    if (listenersAttached) return;
    listenersAttached = true;
    const appContent = document.getElementById('app-content');
    if (!appContent) return;

    // --- Main Navigation ---
    const mainNav = document.getElementById('main-nav');
    mainNav.addEventListener('click', async (e) => {
        if (e.target.matches('.nav-link')) {
            e.preventDefault();
            state.currentView = e.target.dataset.view;
            renderAll(); // Re-render all views to update content and nav
        }
    });

    // --- Event Delegation for dynamic content ---
    appContent.addEventListener('click', async (e) => {
        if (e.target.matches('#dashboard-person-filter .filter-btn')) {
            state.dashboardFilters.person = e.target.dataset.person;
            renderDashboard(state.currentMonth);
            // No need to save for filters
        }

        if (e.target.matches('.dashboard-account-checkbox')) {
            const accountName = e.target.dataset.account;
            if (e.target.checked) {
                state.dashboardFilters.accounts.push(accountName);
            } else {
                state.dashboardFilters.accounts = state.dashboardFilters.accounts.filter(acc => acc !== accountName);
            }
            renderDashboard(state.currentMonth);
            // No need to save for filters
        }

        if (e.target.closest('.transaction-row')) {
            const transactionId = parseInt(e.target.closest('.transaction-row').dataset.id);
            openEditTransactionModal(transactionId);
        }

        if (e.target.closest('.transfer-row')) {
            const transferId = parseInt(e.target.closest('.transfer-row').dataset.id);
            openEditTransferModal(transferId);
        }

        if (e.target.id === 'cancel-edit-transfer-btn') {
            closeEditTransferModal();
        }

        if (e.target.id === 'delete-transfer-btn') {
            const transferId = document.getElementById('edit-transfer-id').value;
            await planningRef.collection('transactions').doc(transferId).delete();
            closeEditTransferModal();
            loadData(firebase.auth().currentUser); // Reload data to reflect changes
        }

        if (e.target.id === 'cancel-edit-btn') {
            closeEditTransactionModal();
        }

        if (e.target.id === 'delete-transaction-btn') {
            const transactionId = document.getElementById('edit-trans-id').value;
            await planningRef.collection('transactions').doc(transactionId).delete();
            closeEditTransactionModal();
            loadData(firebase.auth().currentUser); // Reload data to reflect changes
        }

        // --- Planning View Buttons ---
        if (e.target.id === 'planning-lock-btn') {
            state.planningLocked[state.currentMonth] = !(state.planningLocked[state.currentMonth] ?? true);
            renderPlanning(state.currentMonth);
            await saveData();
        }
        if (e.target.id === 'create-empty-budget-btn') {
            await createEmptyBudgetForMonth(state.currentMonth);
        }
        if (e.target.matches('.add-budget-item-btn')) {
            const categoryName = e.target.dataset.category;
            const category = state.config.categories.find(c => c.name === categoryName);
            if (!category) return;

            const newBudgetItem = {
                description: '',
                subcategory: category.subcategories[0],
                amount: 0,
                repartition: 'EGAL',
                id: Date.now() + Math.random() // Assign a unique ID for UI manipulation
            };
            const currentMonthDocId = state.budgets[state.currentMonth]?.id; // Get the Firestore document ID
            if (!currentMonthDocId) return; // Should not happen if button is hidden

            const currentMonthDocRef = planningRef.collection('budgets').doc(currentMonthDocId);
            // Update Firestore asynchronously
            currentMonthDocRef.update({
                lines: firebase.firestore.FieldValue.arrayUnion(newBudgetItem)
            });
            // Update local state and re-render planning view immediately
            if (!state.budgets[state.currentMonth]) {
                state.budgets[state.currentMonth] = { id: currentMonthDocId, lines: [] };
            }
            state.budgets[state.currentMonth].lines.push(newBudgetItem);
            renderPlanning(state.currentMonth);
        }
        if (e.target.matches('.add-unbudgeted-item-btn')) {
            const categoryName = e.target.dataset.category;
            const subcategoryName = e.target.dataset.subcategory;
            const category = state.config.categories.find(c => c.name === categoryName);
            if (!category) return;

            const newBudgetItem = {
                description: '',
                subcategory: subcategoryName,
                amount: 0,
                repartition: 'EGAL',
                id: Date.now() + Math.random() // Assign a unique ID for UI manipulation
            };
            const currentMonthDocId = state.budgets[state.currentMonth]?.id; // Get the Firestore document ID
            if (!currentMonthDocId) return; // Should not happen if button is hidden

            const currentMonthDocRef = planningRef.collection('budgets').doc(currentMonthDocId);
            // Update Firestore asynchronously
            currentMonthDocRef.update({
                lines: firebase.firestore.FieldValue.arrayUnion(newBudgetItem)
            });
            // Update local state and re-render planning view immediately
            if (!state.budgets[state.currentMonth]) {
                state.budgets[state.currentMonth] = { id: currentMonthDocId, lines: [] };
            }
            state.budgets[state.currentMonth].lines.push(newBudgetItem);
            renderPlanning(state.currentMonth);
        }
        if (e.target.matches('.delete-budget-item')) {
            const budgetItemId = parseFloat(e.target.closest('tr').dataset.id);
            const budgetItems = state.budgets[state.currentMonth]?.lines || [];
            const updatedBudgetItems = budgetItems.filter(item => item.id !== budgetItemId);

            const currentMonthDocId = state.budgets[state.currentMonth]?.id;
            if (!currentMonthDocId) return;

            const currentMonthDocRef = planningRef.collection('budgets').doc(currentMonthDocId);
            // Update Firestore asynchronously
            currentMonthDocRef.set({ lines: updatedBudgetItems });
            // Update local state and re-render planning view immediately
            state.budgets[state.currentMonth].lines = updatedBudgetItems;
            renderPlanning(state.currentMonth);

        // --- Config View Buttons ---
        if (e.target.id === 'save-config-btn') {
            state.config.people[0] = document.getElementById('person1-name').value;
            state.config.people[1] = document.getElementById('person2-name').value;
            await planningRef.set({ config: state.config }, { merge: true });
            alert('Configuration sauvegardée !');
            loadData(firebase.auth().currentUser); // Reload data to reflect changes
        }

        if (e.target.id === 'add-account-btn') {
            state.config.accounts.push({ name: 'Nouveau Compte', repartition: 'EGAL' });
            renderConfig();
            await saveData();
        }

        if (e.target.matches('.delete-account-btn')) {
            const index = parseInt(e.target.dataset.index);
            state.config.accounts.splice(index, 1);
            renderConfig();
            await saveData();
        }

        if (e.target.id === 'add-category-btn') {
            state.config.categories.push({ type: 'Dépenses Variables', name: 'Nouvelle Catégorie', subcategories: ['Nouvelle Sous-catégorie'] });
            renderConfig();
            await saveData();
        }

        if (e.target.matches('.delete-category-btn')) {
            const index = parseInt(e.target.dataset.index);
            state.config.categories.splice(index, 1);
            renderConfig();
            await saveData();
        }

        if (e.target.matches('.delete-subcategory-btn')) {
            const catIndex = parseInt(e.target.dataset.catIndex);
            const subcatIndex = parseInt(e.target.dataset.subcatIndex);
            state.config.categories[catIndex].subcategories.splice(subcatIndex, 1);
            renderConfig();
            await saveData();
        }
    };

    appContent.addEventListener('change', async (e) => {
        if (e.target.matches('.config-account-name')) {
            const index = parseInt(e.target.dataset.index);
            state.config.accounts[index].name = e.target.value;
            await saveData();
        } else if (e.target.matches('.config-account-repartition')) {
            const index = parseInt(e.target.dataset.index);
            state.config.accounts[index].repartition = e.target.value;
            await saveData();
        } else if (e.target.matches('.config-category-name')) {
            const index = parseInt(e.target.dataset.index);
            state.config.categories[index].name = e.target.value;
            await saveData();
        } else if (e.target.matches('.config-category-type')) {
            const index = parseInt(e.target.dataset.index);
            state.config.categories[index].type = e.target.value;
            await saveData();
        } else if (e.target.matches('.config-subcategory-name')) {
            const catIndex = parseInt(e.target.closest('[data-cat-index]').dataset.catIndex);
            const subcatIndex = parseInt(e.target.dataset.subcatIndex);
            state.config.categories[catIndex].subcategories[subcatIndex] = e.target.value;
            await saveData();
        } else if (e.target.matches('.add-subcategory-input')) {
            const catIndex = parseInt(e.target.dataset.catIndex);
            const newSubcategory = e.target.value.trim();
            if (newSubcategory) {
                state.config.categories[catIndex].subcategories.push(newSubcategory);
                e.target.value = '';
                renderConfig();
                await saveData();
            }
        } else if (e.target.matches('.budget-item-desc, .budget-item-subcategory, .budget-item-repartition, .budget-item-amount')) {
            const budgetItemId = parseFloat(e.target.closest('tr').dataset.id);
            const budgetItems = state.budgets[state.currentMonth]?.lines || [];
            const itemIndex = budgetItems.findIndex(item => item.id === budgetItemId);

            if (itemIndex === -1) return;

            const updatedItem = { ...budgetItems[itemIndex] };

            if (e.target.classList.contains('budget-item-desc')) {
                updatedItem.description = e.target.value;
            } else if (e.target.classList.contains('budget-item-subcategory')) {
                updatedItem.subcategory = e.target.value;
            } else if (e.target.classList.contains('budget-item-repartition')) {
                updatedItem.repartition = e.target.value;
            } else if (e.target.classList.contains('budget-item-amount')) {
                updatedItem.amount = parseFloat(e.target.value) || 0;
            }

            const newBudgetItems = [...budgetItems];
            newBudgetItems[itemIndex] = updatedItem;

            const currentMonthDocId = state.budgets[state.currentMonth]?.id;
            if (!currentMonthDocId) return;

            const currentMonthDocRef = planningRef.collection('budgets').doc(currentMonthDocId);
            // Update Firestore asynchronously
            currentMonthDocRef.set({ lines: newBudgetItems });
            // Update local state and re-render planning view immediately
            state.budgets[state.currentMonth].lines = newBudgetItems;
            renderPlanning(state.currentMonth);
        }
    });

    appContent.addEventListener('submit', async (e) => {
        if (e.target.id === 'add-transaction-form') {
            e.preventDefault();
            const newTransaction = {
                date: document.getElementById('trans-date').value,
                description: document.getElementById('trans-desc').value,
                amount: parseFloat(document.getElementById('edit-trans-amount').value),
                category: document.getElementById('trans-category').value,
                subcategory: document.getElementById('trans-subcategory').value,
                payer: document.getElementById('trans-payer').value,
                account: document.getElementById('trans-account').value,
            };
            await planningRef.collection('transactions').add(newTransaction);
            loadData(firebase.auth().currentUser); // Reload data to get the new item with its Firestore ID
            e.target.reset();
            document.getElementById('trans-date').valueAsDate = new Date();
        }

        if (e.target.id === 'add-transfer-form') {
            e.preventDefault();
            const newTransfer = {
                date: document.getElementById('transfer-date').value,
                description: document.getElementById('transfer-desc').value,
                amount: parseFloat(document.getElementById('transfer-amount').value),
                category: 'Virement',
                subcategory: document.getElementById('transfer-subcategory').value,
                payer: document.getElementById('transfer-from-account').value,
                account: document.getElementById('transfer-to-account').value,
            };
            await planningRef.collection('transactions').add(newTransfer);
            loadData(firebase.auth().currentUser); // Reload data to get the new item with its Firestore ID
            e.target.reset();
            document.getElementById('transfer-date').valueAsDate = new Date();
        }

        if (e.target.id === 'edit-transfer-form') {
            e.preventDefault();
            const transferId = document.getElementById('edit-transfer-id').value;
            const updatedTransfer = {
                date: document.getElementById('edit-transfer-date').value,
                description: document.getElementById('edit-transfer-desc').value,
                amount: parseFloat(document.getElementById('edit-transfer-amount').value),
                subcategory: document.getElementById('edit-transfer-subcategory').value,
                payer: document.getElementById('edit-transfer-from-account').value,
                account: document.getElementById('edit-transfer-to-account').value,
            };
            await planningRef.collection('transactions').doc(transferId).update(updatedTransfer);
            closeEditTransferModal();
            loadData(firebase.auth().currentUser); // Reload data to reflect changes
        }

        if (e.target.id === 'edit-transaction-form') {
            e.preventDefault();
            const transactionId = document.getElementById('edit-trans-id').value;
            const updatedTransaction = {
                date: document.getElementById('edit-trans-date').value,
                description: document.getElementById('edit-trans-desc').value,
                amount: parseFloat(document.getElementById('edit-trans-amount').value),
                category: document.getElementById('trans-category').value,
                subcategory: document.getElementById('trans-subcategory').value,
                payer: document.getElementById('trans-payer').value,
                account: document.getElementById('trans-account').value,
            };
            await planningRef.collection('transactions').doc(transactionId).update(updatedTransaction);
            closeEditTransactionModal();
            loadData(firebase.auth().currentUser); // Reload data to reflect changes
        }
    });
}

Chart.register(ChartDataLabels);
init();
