const getTypeColor = (type) => {
    const typeKey = type.toUpperCase().replace(/ & /g, '_').replace(/ \/ /g, '_').replace(/ /g, '_');
    return COLORS[typeKey] || COLORS.DEFAULT_EXPENSE;
};

// --- Utility Functions ---
const formatCurrency = (amount) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(amount);
const getMonthYear = (date) => date.toLocaleString('fr-FR', { month: 'long', year: 'numeric' }).replace(/^\w/, c => c.toUpperCase());
const roundToCent = (value) => Math.round(value * 100) / 100;

const showModal = (text, actions) => {
    const modal = document.getElementById('generic-modal');
    if (!modal) return;
    document.getElementById('generic-modal-text').textContent = text;
    const actionsContainer = document.getElementById('generic-modal-actions');
    actionsContainer.innerHTML = '';
    actions.forEach(action => {
        const button = document.createElement('button');
        button.textContent = action.text;
        button.className = action.class;
        button.onclick = () => {
            modal.classList.add('hidden');
            if(action.callback) action.callback();
        };
        actionsContainer.appendChild(button);
    });
    modal.classList.remove('hidden');
};

const generateMonthList = () => {
    const months = new Set();
    const now = new Date(2025, 6, 1); // July 2025 for consistency
    for (let i = -12; i <= 12; i++) {
        const date = new Date(now.getFullYear(), now.getMonth() + i, 1);
        months.add(getMonthYear(date));
    }
    Object.keys(state.budgets).forEach(m => months.add(m));

    return Array.from(months).sort((a, b) => {
        const dateA = new Date(a.split(' ')[1], getMonthIndex(a.split(' ')[0]));
        const dateB = new Date(b.split(' ')[1], getMonthIndex(b.split(' ')[0]));
        return dateA - dateB;
    });
};

const getMonthIndex = (monthName) => {
    const months = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
    return months.indexOf(monthName.toLowerCase());
};

// --- Main Rendering Logic ---
const renderAll = () => {
    const month = state.currentMonth;
    renderMonthNavigators(month);
    renderDashboard(month);
    renderTransactions(month);
    renderPlanning(month);
    renderAnnual();
    renderConfig();
    renderSpecs();
    renderDocs();
    updateActiveNav();
};

const updateActiveNav = () => {
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.toggle('active', link.dataset.view === state.currentView);
    });
    document.querySelectorAll('.view').forEach(view => {
        view.classList.toggle('hidden', view.id !== `${state.currentView}-view`);
    });
};

const renderMonthNavigators = (currentMonth) => {
    const monthList = generateMonthList();
    const currentIndex = monthList.indexOf(currentMonth);

    const createNavigatorHTML = (idPrefix) => `
        <button id="${idPrefix}-prev-month-btn" class="month-nav-btn" ${currentIndex === 0 ? 'disabled' : ''}>‹</button>
        <h2 class="text-2xl font-bold text-slate-800 text-center">${currentMonth}</h2>
        <button id="${idPrefix}-next-month-btn" class="month-nav-btn" ${currentIndex === monthList.length - 1 ? 'disabled' : ''}>›</button>
    `;

    const navDashboard = document.getElementById('month-navigator-dashboard');
    const navTransactions = document.getElementById('month-navigator-transactions');
    const navPlanning = document.getElementById('month-navigator-planning');

    if (navDashboard) navDashboard.innerHTML = createNavigatorHTML('dashboard');
    if (navTransactions) navTransactions.innerHTML = createNavigatorHTML('transactions');
    if (navPlanning) navPlanning.innerHTML = createNavigatorHTML('planning');

    const changeMonth = (direction) => {
        const newIndex = currentIndex + direction;
        if (newIndex >= 0 && newIndex < monthList.length) {
            state.currentMonth = monthList[newIndex];
            renderAll();
        }
    };

    if (navDashboard) {
        document.getElementById('dashboard-prev-month-btn').onclick = () => changeMonth(-1);
        document.getElementById('dashboard-next-month-btn').onclick = () => changeMonth(1);
    }
    if (navTransactions) {
        document.getElementById('transactions-prev-month-btn').onclick = () => changeMonth(-1);
        document.getElementById('transactions-next-month-btn').onclick = () => changeMonth(1);
    }
    if (navPlanning) {
        document.getElementById('planning-prev-month-btn').onclick = () => changeMonth(-1);
        document.getElementById('planning-next-month-btn').onclick = () => changeMonth(1);
    }
};

// #region Dashboard
const renderDashboard = (month) => {
    renderDashboardFilters();
    const { filteredTransactions, budgetItems } = getFilteredDashboardData(month);

    renderDashboardSummaryCards(filteredTransactions);
    renderHierarchicalRemainingView(document.getElementById('dashboard-remaining-budget'), budgetItems, filteredTransactions);
    renderDashboardIncomeDetails(filteredTransactions);
    renderDashboardCharts(filteredTransactions);
    renderPersonalBreakdownChart(filteredTransactions, month);
};

const getFilteredDashboardData = (month) => {
    const monthTransactions = state.transactions.filter(t => getMonthYear(new Date(t.date)) === month);
    const budgetItems = state.budgets[month] || [];
    const { person, accounts } = state.dashboardFilters;

    const accountFiltered = accounts.length > 0
        ? monthTransactions.filter(t => accounts.includes(t.account) || (t.payer && accounts.includes(t.payer)))
        : monthTransactions;

    if (person === 'all') {
        return { filteredTransactions: accountFiltered, budgetItems };
    }

    const personName = person === 'p1' ? state.config.people[0] : state.config.people[1];

    const incomeP1 = monthTransactions.filter(t => t.payer === state.config.people[0] && state.config.categories.find(c => c.name === t.category)?.type === 'Revenus').reduce((sum, t) => sum + t.amount, 0);
    const incomeP2 = monthTransactions.filter(t => t.payer === state.config.people[1] && state.config.categories.find(c => c.name === t.category)?.type === 'Revenus').reduce((sum, t) => sum + t.amount, 0);
    const totalIncome = incomeP1 + incomeP2;

    const prorataP1 = totalIncome > 0 ? incomeP1 / totalIncome : 0.5;
    const prorataP2 = totalIncome > 0 ? incomeP2 / totalIncome : 0.5;
    const personProrata = person === 'p1' ? prorataP1 : prorataP2;

    const personFiltered = accountFiltered.flatMap(t => {
        const catInfo = state.config.categories.find(c => c.name === t.category);
        if (!catInfo) return [];

        if (catInfo.type === 'Revenus') {
            return t.payer === personName ? [t] : [];
        }

        if (catInfo.type === 'Virement') {
            const fromAccountIsPersonal = state.config.accounts.find(a => a.name === t.payer)?.repartition.includes(person === 'p1' ? 'Personne 1' : 'Personne 2');
            const toAccountIsPersonal = state.config.accounts.find(a => a.name === t.account)?.repartition.includes(person === 'p1' ? 'Personne 1' : 'Personne 2');
            if (fromAccountIsPersonal || toAccountIsPersonal) {
                return [t];
            }
            return [];
        }

        const account = state.config.accounts.find(a => a.name === t.account);
        if (!account) return [];

        const rep = account.repartition;
        if (rep.includes('Personne 1') && person === 'p1') return [t];
        if (rep.includes('Personne 2') && person === 'p2') return [t];
        if (rep.includes('Personnel') && !rep.includes(person === 'p1' ? 'Personne 1' : 'Personne 2')) return [];

        let share = 0;
        if (rep === 'EGAL') share = 0.5;
        if (rep === 'PRORATA') share = personProrata;

        if (share > 0) {
            return [{ ...t, amount: roundToCent(t.amount * share), originalAmount: t.amount }];
        }
        return [];
    });

    return { filteredTransactions: personFiltered, budgetItems };
};


const renderDashboardFilters = () => {
    const personContainer = document.getElementById('dashboard-person-filter');
    const accountContainer = document.getElementById('dashboard-account-filter');
    if (!personContainer || !accountContainer) return;

    const p1Name = state.config.people[0];
    const p2Name = state.config.people[1];
    personContainer.innerHTML = `
        <button data-person="all" class="filter-btn ${state.dashboardFilters.person === 'all' ? 'active' : ''}">Tous</button>
        <button data-person="p1" class="filter-btn ${state.dashboardFilters.person === 'p1' ? 'active' : ''}">${p1Name}</button>
        <button data-person="p2" class="filter-btn ${state.dashboardFilters.person === 'p2' ? 'active' : ''}">${p2Name}</button>
    `;

    accountContainer.innerHTML = state.config.accounts.map(acc => `
        <label class="flex items-center space-x-2 cursor-pointer">
            <input type="checkbox" data-account="${acc.name}" class="dashboard-account-checkbox rounded" ${state.dashboardFilters.accounts.includes(acc.name) ? 'checked' : ''}>
            <span>${acc.name}</span>
        </label>
    `).join('');
};

const renderDashboardSummaryCards = (transactions) => {
    const container = document.getElementById('dashboard-summary-cards');
    if (!container) return;

    const getCatType = (t) => state.config.categories.find(c => c.name === t.category)?.type;

    const realIncome = transactions.filter(t => getCatType(t) === 'Revenus').reduce((sum, t) => sum + t.amount, 0);
    const realExpenses = transactions.filter(t => ['Frais Fixes', 'Dépenses Variables', 'Crédits / Dettes'].includes(getCatType(t))).reduce((sum, t) => sum + t.amount, 0);
    const realSavings = transactions.filter(t => getCatType(t) === 'Epargne & Investissement').reduce((sum, t) => sum + t.amount, 0);

    const totalOutflows = realExpenses + realSavings;
    const remainder = realIncome - totalOutflows;
    const totalSaved = realSavings + remainder;

    container.innerHTML = `
        <div class="card text-center">
            <h3 class="text-lg font-semibold text-slate-500">Revenus</h3>
            <p class="text-2xl font-bold" style="color: ${COLORS.REVENUS};">${formatCurrency(realIncome)}</p>
        </div>
        <div class="card text-center">
            <h3 class="text-lg font-semibold text-slate-500">Dépenses</h3>
            <p class="text-2xl font-bold" style="color: ${COLORS.DEFAULT_EXPENSE};">${formatCurrency(realExpenses)}</p>
        </div>
        <div class="card text-center">
            <h3 class="text-lg font-semibold text-slate-500">Épargne Totale</h3>
            <p class="text-2xl font-bold" style="color: ${COLORS.EPARGNE};">${formatCurrency(totalSaved)}</p>
        </div>
         <div class="card text-center">
            <h3 class="text-lg font-semibold text-slate-500">Taux d'épargne</h3>
            <p class="text-2xl font-bold" style="color: ${COLORS.CREDITS};">${realIncome > 0 ? ((totalSaved / realIncome) * 100).toFixed(1) : 0}%</p>
        </div>
    `;
};

const renderDashboardIncomeDetails = (transactions) => {
    const container = document.getElementById('dashboard-income-details');
    if (!container) return;
    const incomeTransactions = transactions.filter(t => state.config.categories.find(c => c.name === t.category)?.type === 'Revenus');

    if (incomeTransactions.length === 0) {
        container.innerHTML = `<p class="text-center text-slate-400">Aucun revenu pour cette sélection.</p>`;
        return;
    }

    let incomeByPayer = {};
    incomeTransactions.forEach(t => {
        if (!incomeByPayer[t.payer]) {
            incomeByPayer[t.payer] = 0;
        }
        incomeByPayer[t.payer] += t.amount;
    });

    container.innerHTML = `
        <div class="space-y-2">
            ${Object.entries(incomeByPayer).map(([payer, amount]) => `
                <div class="flex justify-between items-center text-lg">
                    <span class="font-semibold">${payer}</span>
                    <span class="font-bold" style="color: ${COLORS.REVENUS};">${formatCurrency(amount)}</span>
                </div>
            `).join('')}
        </div>
    `;
};

const renderPersonalBreakdownChart = (transactions, month) => {
    const chartCanvas = document.getElementById('personal-breakdown-chart');
    if (!chartCanvas) return;

    const p1Name = state.config.people[0];
    const p2Name = state.config.people[1];

    const monthTransactions = state.transactions.filter(t => getMonthYear(new Date(t.date)) === month);
    const incomeP1_month = monthTransactions.filter(t => t.payer === p1Name && state.config.categories.find(c => c.name === t.category)?.type === 'Revenus').reduce((sum, t) => sum + t.amount, 0);
    const incomeP2_month = monthTransactions.filter(t => t.payer === p2Name && state.config.categories.find(c => c.name === t.category)?.type === 'Revenus').reduce((sum, t) => sum + t.amount, 0);
    const totalIncome_month = incomeP1_month + incomeP2_month;

    const prorataP1 = totalIncome_month > 0 ? incomeP1_month / totalIncome_month : 0.5;
    const prorataP2 = totalIncome_month > 0 ? incomeP2_month / totalIncome_month : 0.5;

    const incomeP1_filtered = transactions.filter(t => t.payer === p1Name && state.config.categories.find(c => c.name === t.category)?.type === 'Revenus').reduce((sum, t) => sum + t.amount, 0);
    const incomeP2_filtered = transactions.filter(t => t.payer === p2Name && state.config.categories.find(c => c.name === t.category)?.type === 'Revenus').reduce((sum, t) => sum + t.amount, 0);

    const getRep = (trans) => {
        const account = state.config.accounts.find(a => a.name === trans.account);
        if (!account) return 'EGAL';
        return account.repartition;
    };

    const getCatType = (trans) => state.config.categories.find(c => c.name === trans.category)?.type;

    const expensesProrata = transactions.filter(t => getRep(t) === 'PRORATA' && !['Revenus', 'Virement'].includes(getCatType(t))).reduce((sum, t) => sum + t.amount, 0);
    const expensesEgal = transactions.filter(t => getRep(t) === 'EGAL' && !['Revenus', 'Virement'].includes(getCatType(t))).reduce((sum, t) => sum + t.amount, 0);
    const expensesIndivP1 = transactions.filter(t => getRep(t) === `Personnel (Personne 1)` && !['Revenus', 'Virement'].includes(getCatType(t))).reduce((sum, t) => sum + t.amount, 0);
    const expensesIndivP2 = transactions.filter(t => getRep(t) === `Personnel (Personne 2)` && !['Revenus', 'Virement'].includes(getCatType(t))).reduce((sum, t) => sum + t.amount, 0);

    const shareP1 = roundToCent((expensesEgal / 2) + (expensesProrata * prorataP1) + expensesIndivP1);
    const shareP2 = roundToCent((expensesEgal / 2) + (expensesProrata * prorataP2) + expensesIndivP2);

    const savingsP1 = roundToCent(incomeP1_filtered - shareP1);
    const savingsP2 = roundToCent(incomeP2_filtered - shareP2);

    const labels = [];
    const datasets = [
        { label: 'Part des dépenses communes', data: [], backgroundColor: COLORS.CREDITS },
        { label: 'Dépenses personnelles', data: [], backgroundColor: COLORS.FRAIS_FIXES },
        { label: 'Épargne', data: [], backgroundColor: COLORS.EPARGNE },
    ];

    if (state.dashboardFilters.person === 'all' || state.dashboardFilters.person === 'p1') {
        labels.push(p1Name);
        datasets[0].data.push(roundToCent(shareP1 - expensesIndivP1));
        datasets[1].data.push(expensesIndivP1);
        datasets[2].data.push(savingsP1);
    }
    if (state.dashboardFilters.person === 'all' || state.dashboardFilters.person === 'p2') {
        labels.push(p2Name);
        datasets[0].data.push(roundToCent(shareP2 - expensesIndivP2));
        datasets[1].data.push(expensesIndivP2);
        datasets[2].data.push(savingsP2);
    }

    const ctx = chartCanvas.getContext('2d');
    if (charts.personalBreakdown) charts.personalBreakdown.destroy();
    charts.personalBreakdown = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: datasets
        },
        options: {
            indexAxis: 'y', responsive: true, maintainAspectRatio: false,
            scales: { x: { stacked: true, beginAtZero: true }, y: { stacked: true } },
            plugins: { tooltip: { callbacks: { label: (context) => `${context.dataset.label}: ${formatCurrency(context.raw)}` } } }
        }
    });
};

const renderDashboardCharts = (transactions) => {
    // Chart 1: By Type
    const typeChartCanvas = document.getElementById('dashboard-type-chart');
    if (!typeChartCanvas) return;

    const outflowTypes = state.config.types.filter(t => !['Revenus', 'Virement'].includes(t));
    const dataByType = outflowTypes.map(type =>
        transactions.filter(t => state.config.categories.find(c => c.name === t.category)?.type === type)
                    .reduce((sum, t) => sum + t.amount, 0)
    );

    const totalOutflows = dataByType.reduce((a, b) => a + b, 0);
    const typeLabels = [], typeData = [], typeColors = [];
    dataByType.forEach((d, i) => { if (d > 0) {
        const typeName = outflowTypes[i];
        typeLabels.push(typeName);
        typeData.push(d);
        typeColors.push(getTypeColor(typeName));
    }});

    if (charts.dashboardType) charts.dashboardType.destroy();
    charts.dashboardType = new Chart(typeChartCanvas.getContext('2d'), {
        type: 'doughnut',
        data: {
            labels: typeLabels,
            datasets: [{ data: typeData, backgroundColor: typeColors }]
        },
        options: {
            responsive: true, maintainAspectRatio: false,
            plugins: {
                legend: { position: 'bottom' },
                tooltip: { callbacks: { label: (c) => `${c.label}: ${formatCurrency(c.raw)}` } },
                datalabels: {
                    formatter: (value, ctx) => {
                        const percentage = totalOutflows > 0 ? (value / totalOutflows * 100).toFixed(0) : 0;
                        return percentage > 5 ? `${percentage}%` : '';
                    },
                    color: '#fff',
                }
            }
        }
    });

    // Chart 2: By Category
    const categoryChartCanvas = document.getElementById('dashboard-category-chart');
    if (!categoryChartCanvas) return;

    const expenseCategories = state.config.categories.filter(c => !['Revenus', 'Virement'].includes(c.type));
    const dataByCategory = expenseCategories.map(cat =>
        transactions.filter(t => t.category === cat.name).reduce((sum, t) => sum + t.amount, 0)
    );

    const catLabels = [], catData = [];
    dataByCategory.forEach((d, i) => { if (d > 0) { catLabels.push(expenseCategories[i].name); catData.push(d); } });

    if (charts.dashboardCategory) charts.dashboardCategory.destroy();
    charts.dashboardCategory = new Chart(categoryChartCanvas.getContext('2d'), {
        type: 'bar',
        data: {
            labels: catLabels,
            datasets: [{ label: 'Montant', data: catData, backgroundColor: COLORS.REVENUS }]
        },
        options: {
            indexAxis: 'y', responsive: true, maintainAspectRatio: false,
            plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => `${c.label}: ${formatCurrency(c.raw)}` } } }
        }
    });
};
// #endregion

// #region Transactions
const renderTransactions = (month) => {
    const tbody = document.getElementById('transactions-table-body');
    if (!tbody) return;
    tbody.innerHTML = '';
    state.transactions
        .filter(t => getMonthYear(new Date(t.date)) === month)
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .forEach(t => {
            const row = document.createElement('tr');
            const catInfo = state.config.categories.find(c => c.name === t.category);
            const type = catInfo ? catInfo.type : '';

            let amountColor = 'text-slate-700';
            let creditor = `<span class="text-slate-400">Externe</span>`;
            let debtor = `<span class="text-slate-400">Externe</span>`;

            if (type === 'Revenus') {
                amountColor = `text-[${COLORS.REVENUS}]`;
                debtor = t.account;
            } else if (type === 'Virement') {
                amountColor = `text-[${COLORS.VIREMENT}]`;
                creditor = t.payer;
                debtor = t.account;
            } else { // Expense
                amountColor = `text-[${getTypeColor(type)}]`;
                creditor = t.account;
            }

            row.className = 'border-b border-slate-100 hover:bg-slate-50 transaction-row';
            row.dataset.id = t.id;
            row.innerHTML = `
                <td class="p-2">${new Date(t.date).toLocaleDateString('fr-FR')}</td>
                <td class="p-2">${t.description} <span class="text-slate-400 text-xs">(${t.subcategory})</span></td>
                <td class="p-2">${creditor}</td>
                <td class="p-2">${debtor}</td>
                <td class="p-2 text-right font-semibold ${amountColor}">${formatCurrency(t.amount)}</td>
            `;
            tbody.appendChild(row);
        });
};
// #endregion

// #region Planning
const renderPlanning = (month) => {
    const container = document.getElementById('planning-container');
    if (!container) return;

    const budgetItems = state.budgets[month] || [];
    const monthTransactions = state.transactions.filter(t => getMonthYear(new Date(t.date)) === month);
    const isLocked = state.planningLocked[month] ?? true; // Default to locked

    if (isLocked) {
        container.innerHTML = `<h3 class="text-xl font-bold mb-4">Suivi du Budget</h3>`;
        const analysisContainer = document.createElement('div');
        analysisContainer.className = 'space-y-2';
        container.appendChild(analysisContainer);
        renderHierarchicalRemainingView(analysisContainer, budgetItems, monthTransactions);
    } else {
        renderEditablePlanningView(container, budgetItems);
    }

    const lockBtn = document.getElementById('planning-lock-btn');
    const lockIcon = document.getElementById('planning-lock-icon');
    const lockText = document.getElementById('planning-lock-text');
    if (isLocked) {
        lockIcon.textContent = '🔓';
        lockText.textContent = 'Déverrouiller';
        lockBtn.classList.add('bg-amber-100');
    } else {
        lockIcon.textContent = '🔒';
        lockText.textContent = 'Verrouiller';
        lockBtn.classList.remove('bg-amber-100');
    }

    updateBudgetRemaining(month);
    renderInitialPayments(month);
    renderPlanningSummaryDashboard(month);
};

const renderEditablePlanningView = (container, budgetItems) => {
    container.innerHTML = '';
    state.config.types.filter(type => type !== 'Virement').forEach(type => {
        const typeColorClass = type === 'Revenus' ? `text-[${COLORS.REVENUS}]` : `text-[${getTypeColor(type)}]`;

        let allCategoriesHtmlForType = '';
        let totalTypeBudgeted = 0;
        let hasContentForType = false;

        state.config.categories.filter(c => c.type === type).forEach(cat => {
            const itemsForCategory = budgetItems.filter(item => cat.subcategories.includes(item.subcategory));
            let categoryTableHtml = '';
            hasContentForType = true;
            const budgetedSubcategories = new Set(itemsForCategory.map(item => item.subcategory));
            const catTotalBudgeted = itemsForCategory.reduce((sum, item) => sum + item.amount, 0);
            totalTypeBudgeted += catTotalBudgeted;

            categoryTableHtml += `<div class="mb-4">
                <h4 class="font-semibold text-slate-600 mb-1">${cat.name}</h4>
                <table class="w-full text-sm">
                    <thead><tr class="text-left text-slate-500">
                        <th class="p-2 font-medium w-2/5">Description</th><th class="p-2 font-medium">Sous-catégorie</th>
                        <th class="p-2 font-medium">Répartition</th><th class="p-2 font-medium text-right">Budget</th>
                    </tr></thead><tbody>`;

            itemsForCategory.forEach(item => {
                categoryTableHtml += `<tr class="border-b border-slate-100 group" data-id="${item.id}">
                    <td class="p-2"><input type="text" class="w-full p-1 border rounded-md budget-item-desc" value="${item.description}" placeholder="Description (optionnel)"></td>
                    <td class="p-2"><select class="w-full p-1 border rounded-md bg-slate-50 budget-item-subcategory">${cat.subcategories.map(sc => `<option value="${sc}" ${sc === item.subcategory ? 'selected' : ''}>${sc}</option>`).join('')}</select></td>
                    <td class="p-2"><select class="w-full p-1 border rounded-md bg-slate-50 budget-item-repartition">${getRepartitionOptionsHTML(item.repartition)}</select></td>
                    <td class="p-2 relative">
                        <input type="number" step="0.01" class="w-full p-1 border rounded-md text-right budget-item-amount" value="${item.amount}">
                        <button class="delete-budget-item absolute -right-2 top-1 text-red-400 hover:text-red-600 text-lg font-bold opacity-0 group-hover:opacity-100 transition-opacity">&times;</button>
                    </td></tr>`;
            });

            cat.subcategories.forEach(sc => {
                if (!budgetedSubcategories.has(sc)) {
                    categoryTableHtml += `<tr class="border-b border-slate-100 text-slate-400"><td class="p-2 italic">Non budgétisé</td><td class="p-2">${sc}</td><td class="p-2" colspan="2"></td></tr>`;
                }
            });
            categoryTableHtml += `</tbody><tfoot class="font-bold bg-slate-50"><tr>
                <td class="p-2" colspan="3"><button data-category="${cat.name}" class="add-budget-item-btn text-lime-700 hover:text-lime-800 text-xs font-bold">+ Ajouter une ligne</button></td>
                <td class="p-2 text-right">${formatCurrency(catTotalBudgeted)}</td>
            </tr></tfoot></table></div>`;
            allCategoriesHtmlForType += categoryTableHtml;
        });

        if (hasContentForType) {
            let headerHtml = `<h3 class="text-xl font-bold mb-2 ${typeColorClass}">${type}</h3>`;
            let footerHtml = `<div class="mt-4 p-3 font-bold bg-slate-100 rounded-lg flex justify-between text-base shadow-inner">
                                <span>Total ${type}</span>
                                <span class="text-right text-slate-900">${formatCurrency(totalTypeBudgeted)}</span>
                              </div>`;
            container.innerHTML += `<div class="space-y-4">${headerHtml}${allCategoriesHtmlForType}${footerHtml}</div>`;
        }
    });
    if (budgetItems.length === 0) {
         container.innerHTML = `
            <div class="text-center p-8">
                <p class="mb-4">Aucun budget défini pour ce mois.</p>
                <button id="prefill-budget-btn" class="bg-lime-700 text-white font-bold py-2 px-4 rounded-lg hover:bg-lime-800 transition-colors">
                    Commencer la planification
                </button>
            </div>
        `;
    }
};

const getRepartitionLabel = (repString) => {
    if (!repString) return '';
    const p1Name = state.config.people[0];
    const p2Name = state.config.people[1];
    return repString.replace('Personne 1', p1Name).replace('Personne 2', p2Name);
};

const getRepartitionOptionsHTML = (selectedValue) => {
    return state.config.repartitionModes.map(m => {
        return `<option value="${m}" ${m === selectedValue ? 'selected' : ''}>${getRepartitionLabel(m)}</option>`;
    }).join('');
};

const updateBudgetRemaining = (month) => {
    const container = document.getElementById('budget-remaining-container');
    if (!container) return;
    const budgetItems = state.budgets[month] || [];

    let totalIncome = 0;
    let totalExpenses = 0;
    let p1PlannedIncome = 0;
    let p2PlannedIncome = 0;
    let p1ShareOfExpenses = 0;
    let p2ShareOfExpenses = 0;

    budgetItems.forEach(item => {
        const amount = parseFloat(item.amount || 0);
        const category = state.config.categories.find(c => c.subcategories.includes(item.subcategory));
        if (!category || category.type === 'Virement') return;

        if (category.type === 'Revenus') {
            totalIncome += amount;
            if (item.repartition === `Personnel (Personne 1)`) p1PlannedIncome += amount;
            else if (item.repartition === `Personnel (Personne 2)`) p2PlannedIncome += amount;
            else {
                p1PlannedIncome += amount / 2;
                p2PlannedIncome += amount / 2;
            }
        } else {
            totalExpenses += amount;
        }
    });

    const totalPlannedIncome = p1PlannedIncome + p2PlannedIncome;
    const p1Prorata = totalPlannedIncome > 0 ? p1PlannedIncome / totalPlannedIncome : 0.5;
    const p2Prorata = totalPlannedIncome > 0 ? p2PlannedIncome / totalPlannedIncome : 0.5;

    budgetItems.forEach(item => {
         const amount = parseFloat(item.amount || 0);
         const category = state.config.categories.find(c => c.subcategories.includes(item.subcategory));
         if (!category || category.type === 'Revenus' || category.type === 'Virement') return;

         if (item.repartition === `Personnel (Personne 1)`) p1ShareOfExpenses += amount;
         else if (item.repartition === `Personnel (Personne 2)`) p2ShareOfExpenses += amount;
         else if (item.repartition === 'EGAL') {
             p1ShareOfExpenses += amount / 2;
             p2ShareOfExpenses += amount / 2;
         } else if (item.repartition === 'PRORATA') {
             p1ShareOfExpenses += amount * p1Prorata;
             p2ShareOfExpenses += amount * p2Prorata;
         }
    });

    const remaining = roundToCent(totalIncome - totalExpenses);
    const p1Remaining = roundToCent(p1PlannedIncome - p1ShareOfExpenses);
    const p2Remaining = roundToCent(p2PlannedIncome - p2ShareOfExpenses);

    const p1Name = state.config.people[0];
    const p2Name = state.config.people[1];

    container.innerHTML = `
        <div class="p-3 bg-slate-100 rounded-lg text-center">
            <p class="text-sm text-slate-600">Reste à allouer</p>
            <p class="text-2xl font-bold ${remaining < -0.01 ? 'text-red-600' : 'text-green-600'}">${formatCurrency(remaining)}</p>
        </div>
        <div class="mt-4 space-y-2 text-sm">
             <h4 class="font-bold text-slate-700">Position nette de chacun :</h4>
             <div class="flex justify-between">
                 <span>${p1Name}:</span>
                 <span class="font-semibold">${formatCurrency(p1Remaining)}</span>
             </div>
             <div class="flex justify-between">
                 <span>${p2Name}:</span>
                 <span class="font-semibold">${formatCurrency(p2Remaining)}</span>
             </div>
        </div>
    `;
};

const renderInitialPayments = (month) => {
    const container = document.getElementById('initial-payments-details');
    if (!container) return;
    const budgetItems = state.budgets[month] || [];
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
    const prorataShareP2 = totalPlannedIncome > 0 ? planned.incomeP2 / totalPlannedIncome : 0.5;

    const p1ContributionEgal = roundToCent(fundingNeeded.EGAL / 2);
    const p2ContributionEgal = roundToCent(fundingNeeded.EGAL / 2);
    const p1ContributionProrata = roundToCent(fundingNeeded.PRORATA * prorataShareP1);
    const p2ContributionProrata = roundToCent(fundingNeeded.PRORATA * prorataShareP2);

    const transfers = [];
    if (p1ContributionEgal > 0) transfers.push({ from: `Personnel (${p1Name})`, to: 'EGAL', amount: p1ContributionEgal });
    if (p2ContributionEgal > 0) transfers.push({ from: `Personnel (${p2Name})`, to: 'EGAL', amount: p2ContributionEgal });
    if (p1ContributionProrata > 0) transfers.push({ from: `Personnel (${p1Name})`, to: 'PRORATA', amount: p1ContributionProrata });
    if (p2ContributionProrata > 0) transfers.push({ from: `Personnel (${p2Name})`, to: 'PRORATA', amount: p2ContributionProrata });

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
};


const renderPlanningSummaryDashboard = (month) => {
    const container = document.getElementById('planning-summary-dashboard');
    if (!container) return;
    const budgetItems = state.budgets[month] || [];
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
            if (cat.type !== 'Revenus') {
                if (byRep[item.repartition] !== undefined) {
                    byRep[item.repartition] += item.amount;
                }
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
                    </div>
                `).join('')}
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
                    </div>
                `).join('')}
            </div>
        </div>
    `;
};
// #endregion

// #region Annual
const renderAnnual = () => {
    const allTransactions = state.transactions;
    const allBudgetItems = Object.values(state.budgets).flat();

    renderAnnualSummaryCards(allTransactions);
    renderAnnualCharts(allTransactions);
    renderAnnualTransfersTable(allTransactions);
    renderHierarchicalRemainingView(document.getElementById('annual-expense-analysis'), allBudgetItems, allTransactions);
    renderAnnualRebalancing(allTransactions);
};

const renderAnnualSummaryCards = (transactions) => {
    const container = document.getElementById('annual-summary-cards');
    if (!container) return;

    const getCatType = (t) => state.config.categories.find(c => c.name === t.category)?.type;

    const totalIncome = transactions.filter(t => getCatType(t) === 'Revenus').reduce((s, t) => s + t.amount, 0);
    const totalExpenses = transactions.filter(t => ['Frais Fixes', 'Dépenses Variables', 'Crédits / Dettes'].includes(getCatType(t))).reduce((s, t) => s + t.amount, 0);
    const plannedSavings = transactions.filter(t => getCatType(t) === 'Epargne & Investissement').reduce((s, t) => s + t.amount, 0);

    const remainder = totalIncome - totalExpenses - plannedSavings;
    const totalSaved = plannedSavings + remainder;
    const savingsRate = totalIncome > 0 ? (totalSaved / totalIncome) * 100 : 0;

    container.innerHTML = `
        <div class="card text-center">
            <h3 class="text-lg font-semibold text-slate-500">Revenus Annuels</h3>
            <p class="text-2xl font-bold" style="color: ${COLORS.REVENUS};">${formatCurrency(totalIncome)}</p>
        </div>
        <div class="card text-center">
            <h3 class="text-lg font-semibold text-slate-500">Dépenses Annuelles</h3>
            <p class="text-2xl font-bold" style="color: ${COLORS.DEFAULT_EXPENSE};">${formatCurrency(totalExpenses)}</p>
        </div>
        <div class="card text-center">
            <h3 class="text-lg font-semibold text-slate-500">Épargne Annuelle</h3>
            <p class="text-2xl font-bold" style="color: ${COLORS.EPARGNE};">${formatCurrency(totalSaved)}</p>
            <p class="text-xs text-slate-400 mt-1">
                ${formatCurrency(plannedSavings)} placés + ${formatCurrency(remainder)} restants
            </p>
        </div>
        <div class="card text-center">
            <h3 class="text-lg font-semibold text-slate-500">Taux d'épargne</h3>
            <p class="text-2xl font-bold" style="color: ${COLORS.CREDITS};">${savingsRate.toFixed(1)}%</p>
        </div>
    `;
};

const renderAnnualCharts = (transactions) => {
    const months = [...new Set(transactions.map(t => getMonthYear(new Date(t.date))))].sort((a, b) => new Date(a.split(' ')[1], getMonthIndex(a.split(' ')[0])) - new Date(b.split(' ')[1], getMonthIndex(b.split(' ')[0])));
    const getCatType = (t) => state.config.categories.find(c => c.name === t.category)?.type;

    // --- Grouped Bar Chart ---
    const fluxCanvas = document.getElementById('annual-income-expenses-chart');
    if (fluxCanvas) {
        const incomeData = months.map(m => transactions.filter(t => getMonthYear(new Date(t.date)) === m && getCatType(t) === 'Revenus').reduce((s, t) => s + t.amount, 0));
        const outflowData = months.map(m => transactions.filter(t => getMonthYear(new Date(t.date)) === m && ['Frais Fixes', 'Dépenses Variables', 'Crédits / Dettes', 'Epargne & Investissement'].includes(getCatType(t))).reduce((s, t) => s + t.amount, 0));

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
                scales: { y: { beginAtZero: true }, x: {} },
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
};

const renderAnnualTransfersTable = (transactions) => {
    const transfersTbody = document.getElementById('transfers-table-body');
    if (!transfersTbody) return;
    transfersTbody.innerHTML = '';
    transactions
        .filter(t => state.config.categories.find(c => c.name === t.category)?.type === 'Virement')
        .sort((a,b) => new Date(b.date) - new Date(a.date))
        .forEach(t => {
            const row = document.createElement('tr');
            row.className = 'border-b border-slate-100 hover:bg-slate-50 transfer-row';
            row.dataset.id = t.id;
            row.innerHTML = `
                <td class="p-2">${new Date(t.date).toLocaleDateString('fr-FR')}</td>
                <td class="p-2">${t.description} <span class="text-slate-400 text-xs">(${t.subcategory})</span></td>
                <td class="p-2">${t.payer}</td>
                <td class="p-2">${t.account}</td>
                <td class="p-2 text-right font-semibold" style="color: ${COLORS.VIREMENT};">${formatCurrency(t.amount)}</td>
            `;
            transfersTbody.appendChild(row);
    });
};

const calculateActualAccountBalances = (transactions) => {
    const balances = {};
    state.config.accounts.forEach(acc => { balances[acc.name] = 0; });

    transactions.forEach(t => {
        const catInfo = state.config.categories.find(c => c.name === t.category);
        if (!catInfo) return;

        if (catInfo.type === 'Revenus') {
            if (balances[t.account] !== undefined) balances[t.account] += t.amount;
        } else if (catInfo.type === 'Virement') {
            if (balances[t.payer] !== undefined) balances[t.payer] -= t.amount;
            if (balances[t.account] !== undefined) balances[t.account] += t.amount;
        } else { // Expense
            if (balances[t.account] !== undefined) balances[t.account] -= t.amount;
        }
    });
    return balances;
};

const renderAnnualRebalancing = (transactions) => {
    const container = document.getElementById('annual-rebalancing-container');
    if (!container) return;
    const p1Name = state.config.people[0];
    const p2Name = state.config.people[1];

    const actualBalances = calculateActualAccountBalances(transactions);

    let totalRealIncome = { p1: 0, p2: 0 };
    transactions.filter(t => state.config.categories.find(c => c.name === t.category)?.type === 'Revenus').forEach(t => {
        if (t.payer === p1Name) totalRealIncome.p1 += t.amount;
        if (t.payer === p2Name) totalRealIncome.p2 += t.amount;
    });

    const totalIncomeOverall = totalRealIncome.p1 + totalRealIncome.p2;
    const prorataP1 = totalIncomeOverall > 0 ? totalRealIncome.p1 / totalIncomeOverall : 0.5;
    const prorataP2 = 1 - prorataP1;

    let totalRealShare = { p1: 0, p2: 0 };
    transactions.filter(t => !['Revenus', 'Virement'].includes(state.config.categories.find(c => c.name === t.category)?.type)).forEach(t => {
        const account = state.config.accounts.find(a => a.name === t.account);
        const rep = account ? account.repartition : 'EGAL';

        if (rep === `Personnel (Personne 1)`) totalRealShare.p1 += t.amount;
        else if (rep === `Personnel (Personne 2)`) totalRealShare.p2 += t.amount;
        else if (rep === 'EGAL') { totalRealShare.p1 += t.amount / 2; totalRealShare.p2 += t.amount / 2; }
        else if (rep === 'PRORATA') { totalRealShare.p1 += t.amount * prorataP1; totalRealShare.p2 += t.amount * prorataP2; }
    });

    const netWorth = { p1: roundToCent(totalRealIncome.p1 - totalRealShare.p1), p2: roundToCent(totalRealIncome.p2 - totalRealShare.p2) };

    const targetBalances = {};
    state.config.accounts.forEach(acc => { targetBalances[acc.name] = 0; });

    const p1TargetAccount = state.config.accounts.find(a => a.repartition === `Personnel (Personne 1)`)?.name;
    const p2TargetAccount = state.config.accounts.find(a => a.repartition === `Personnel (Personne 2)`)?.name;

    if (p1TargetAccount) targetBalances[p1TargetAccount] = netWorth.p1;
    if (p2TargetAccount) targetBalances[p2TargetAccount] = netWorth.p2;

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

    let html = `
        <div class="overflow-x-auto">
            <table class="w-full text-sm text-left">
                <thead>
                    <tr class="border-b">
                        <th class="p-2 font-semibold">Compte</th>
                        <th class="p-2 font-semibold text-right">Solde Réel</th>
                        <th class="p-2 font-semibold text-right">Solde Cible</th>
                        <th class="p-2 font-semibold text-right">Différence</th>
                    </tr>
                </thead>
                <tbody>
                    ${balanceData.map(d => `
                        <tr class="border-b border-slate-100">
                            <td class="p-2">${d.name}</td>
                            <td class="p-2 text-right">${formatCurrency(d.actual)}</td>
                            <td class="p-2 text-right">${formatCurrency(d.target)}</td>
                            <td class="p-2 text-right font-bold ${d.delta >= 0 ? 'text-green-600' : 'text-red-600'}">${formatCurrency(d.delta)}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
        <div class="mt-6">
            <h4 class="font-bold text-slate-700">Virements de rééquilibrage recommandés :</h4>
            ${transfers.length === 0 ? '<p class="text-slate-500 mt-2">Aucun virement nécessaire, les comptes sont bien équilibrés.</p>'
            : `<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
                ${transfers.map(t => `
                    <div class="p-4 bg-slate-50 rounded-lg flex-grow text-center shadow-sm border">
                        <p class="text-sm text-slate-600">Virement de</p>
                        <p class="font-bold text-2xl text-sky-700 my-1">${formatCurrency(t.amount)}</p>
                        <p class="text-sm">Du pot <strong>${getRepartitionLabel(t.from)}</strong></p>
                        <p class="text-sm">vers le pot <strong>${getRepartitionLabel(t.to)}</strong></p>
                    </div>
                `).join('')}
                </div>`
            }
        </div>
    `;
    container.innerHTML = html;
};
// #endregion

// #region Reusable Hierarchical View
const renderHierarchicalRemainingView = (container, budgetItems, transactionItems) => {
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
};
// #endregion

// #region Config, Docs, Specs
const renderConfig = () => {
    const p1Input = document.getElementById('person1-name');
    const p2Input = document.getElementById('person2-name');
    if (p1Input) p1Input.value = state.config.people[0];
    if (p2Input) p2Input.value = state.config.people[1];

    const accountsContainer = document.getElementById('config-accounts-container');
    if (accountsContainer) {
        accountsContainer.innerHTML = '';
        state.config.accounts.forEach((acc, index) => {
            const div = document.createElement('div');
            div.className = 'flex items-center space-x-2';
            div.innerHTML = `
                <input type="text" value="${acc.name}" data-index="${index}" class="config-account-name w-1/2 p-1 border rounded-lg">
                <select data-index="${index}" class="config-account-repartition w-1/2 p-1 border rounded-lg">
                    ${getRepartitionOptionsHTML(acc.repartition)}
                </select>
            `;
            accountsContainer.appendChild(div);
        });
    }

    const categoriesContainer = document.getElementById('config-categories-container');
    if (categoriesContainer) {
        categoriesContainer.innerHTML = '';
        state.config.categories.forEach((cat, index) => {
            const div = document.createElement('div');
            div.className = 'p-3 border rounded-lg';
            div.innerHTML = `
                <div class="grid grid-cols-2 gap-2 items-center">
                    <input type="text" value="${cat.name}" data-index="${index}" class="config-category-name p-1 border rounded-lg font-semibold">
                    <select data-index="${index}" class="config-category-type p-1 border rounded-lg">
                        ${state.config.types.map(t => `<option value="${t}" ${t === cat.type ? 'selected' : ''}>${t}</option>`).join('')}
                    </select>
                </div>
                <div class="mt-2 pl-2 border-l-2 border-slate-200 space-y-1" data-cat-index="${index}">
                    ${cat.subcategories.map((sc, scIndex) => `
                        <div class="flex items-center justify-between">
                            <input type="text" value="${sc}" data-subcat-index="${scIndex}" class="config-subcategory-name p-1 border-transparent hover:border-slate-200 rounded-lg w-full">
                            <button class="delete-subcategory-btn text-red-400 hover:text-red-600 text-lg font-bold">&times;</button>
                        </div>
                    `).join('')}
                     <input type="text" placeholder="+ Ajouter sous-catégorie" data-cat-index="${index}" class="add-subcategory-input w-full p-1 text-sm text-slate-500">
                </div>
            `;
            categoriesContainer.appendChild(div);
        });
    }
};

const renderSpecs = () => {
    const container = document.getElementById('specs-view');
    if (!container) return;
    container.innerHTML = `
        <article>
            <h3><strong>📋 CONTRAT DE SPÉCIFICATIONS FONCTIONNELLES</strong></h3>
            <p><strong>Version:</strong> 4.0 | <strong>Date:</strong> ${new Date().toLocaleDateString('fr-FR')}</p>
            <p>Le présent document constitue le Cahier des Charges pour le développement et la maintenance de l'application "Tableau de Bord Budgétaire".</p>

            <h4><strong>Article 1 : Spécifications Fonctionnelles Clés</strong></h4>
            <ol>
                <li><strong>Planification par Défaut :</strong> La vue de planification (<code>planning-view</code>) doit être en mode "verrouillé" par défaut pour tout nouveau mois consulté. L'utilisateur doit activement cliquer sur "Déverrouiller" pour passer en mode édition.</li>
                <li><strong>Vue Unifiée du "Restant" :</strong> Les modules suivants doivent utiliser un composant d'affichage identique, hiérarchique et dépliable, centré sur la valeur "Restant" (Budget - Réel) :
                    <ul>
                        <li>Tableau de Bord : <code>#dashboard-remaining-budget</code></li>
                        <li>Planification (mode verrouillé) : <code>#planning-container</code></li>
                        <li>Bilan Annuel : <code>#annual-expense-analysis</code></li>
                    </ul>
                </li>
            </ol>

            <h4><strong>Article 2 : Règles de Visualisation des Données</strong></h4>
            <ol>
                <li><strong>Graphique Annuel des Flux :</strong> Le graphique <code>#annual-income-expenses-chart</code> doit être de type "barres groupées", affichant pour chaque mois une barre "Revenus" et une barre "Sorties" (dépenses + épargne). Il ne doit plus être un graphique de type "stacked" ou avec une ligne.</li>
                <li><strong>Palette de Couleurs Sémantique :</strong> La palette de couleurs définie doit être appliquée de manière cohérente sur tous les graphiques, notamment les diagrammes circulaires et les barres de flux.
                    <ul>
                        <li><strong>Revenus :</strong> Vert (<code>#16a34a</code>).</li>
                        <li><strong>Épargne & Investissement :</strong> Bleu (<code>#2563eb</code>).</li>
                        <li><strong>Frais Fixes :</strong> Rouge (<code>#dc2626</code>).</li>
                        <li><strong>Dépenses Variables :</strong> Orange (<code>#f97316</code>).</li>
                        <li><strong>Crédits / Dettes :</strong> Jaune/Ambre (<code>#f59e0b</code>).</li>
                    </ul>
                </li>
            </ol>
        </article>
    `;
};

const renderDocs = () => {
    const container = document.getElementById('docs-view');
    if (!container) return;
    container.innerHTML = `
        <article>
            <h3><strong>📖 Guide d'Utilisation de votre Tableau de Bord Budgétaire</strong></h3>
            <p>Bienvenue ! Cet outil est conçu pour vous aider à maîtriser vos finances grâce à la méthode du <strong>budget base zéro</strong>.</p>

            <h4><strong>🚀 Le Cycle Mensuel en 5 Étapes</strong></h4>
            <ol>
                <li><strong>Étape 1 : Configurez (Une seule fois)</strong>
                    <p>Allez dans <strong>⚙️ Configuration</strong> pour définir vos noms, comptes, et catégories de dépenses.</p>
                </li>
                <li><strong>Étape 2 : Planifiez votre Mois</strong>
                    <p>Dans <strong>🗓️ Planification</strong>, cliquez sur "Déverrouiller" pour passer en mode édition. Allouez chaque euro de vos revenus prévus jusqu'à ce que le "Reste à allouer" soit à <strong>0,00 €</strong>. N'oubliez pas de "Verrouiller" à nouveau pour sauvegarder et passer en mode suivi.</p>
                </li>
                <li><strong>Étape 3 : Renseignez vos Opérations</strong>
                     <p>Au fil du mois, enregistrez chaque dépense et revenu dans <strong>✍️ Transactions</strong> et chaque virement entre vos comptes dans <strong>📈 Bilan Annuel</strong>.</p>
                </li>
                <li><strong>Étape 4 : Suivez et Analysez</strong>
                    <p>Le <strong>📊 Tableau de Bord</strong> et la vue <strong>🗓️ Planification</strong> (en mode verrouillé) sont maintenant vos meilleurs alliés. Ils vous montrent en temps réel ce qu'il vous reste à dépenser pour chaque poste, avec un code couleur simple : vert si vous êtes dans le budget, rouge si vous avez dépassé.</p>
                </li>
                <li><strong>Étape 5 : Rééquilibrez les Comptes</strong>
                    <p>En fin de période, le module <strong>"Rééquilibrage"</strong> dans le bilan annuel vous indique les virements à effectuer pour que l'épargne de chacun se retrouve sur son compte personnel.</p>
                </li>
            </ol>
        </article>
    `;
};
// #endregion

// #region Modals & Forms
const populateFormDropdowns = (formIdPrefix) => {
    const categorySelect = document.getElementById(`${formIdPrefix}-category`);
    const subcategorySelect = document.getElementById(`${formIdPrefix}-subcategory`);
    const payerSelect = document.getElementById(`${formIdPrefix}-payer`);
    const accountSelect = document.getElementById(`${formIdPrefix}-account`);
    if (!categorySelect || !subcategorySelect || !payerSelect || !accountSelect) return;

    const currentCategory = categorySelect.value;
    const availableCategories = state.config.categories.filter(c => c.type !== 'Virement');
    categorySelect.innerHTML = availableCategories.map(c => `<option value="${c.name}" ${c.name === currentCategory ? 'selected' : ''}>${c.name}</option>`).join('');

    payerSelect.innerHTML = state.config.people.map(p => `<option value="${p}">${p}</option>`).join('');
    accountSelect.innerHTML = state.config.accounts.map(a => `<option value="${a.name}">${a.name}</option>`).join('');

    const updateSubcategories = () => {
        const selectedCategoryName = categorySelect.value;
        const category = state.config.categories.find(c => c.name === selectedCategoryName);
        subcategorySelect.innerHTML = category ? category.subcategories.map(sc => `<option value="${sc}">${sc}</option>`).join('') : '';
    };
    categorySelect.addEventListener('change', updateSubcategories);
    updateSubcategories();
};

const openEditTransactionModal = (transactionId) => {
    const modal = document.getElementById('edit-transaction-modal');
    if (!modal) return;
    const transaction = state.transactions.find(t => t.id === transactionId);
    if (!transaction) return;

    document.getElementById('edit-trans-id').value = transaction.id;
    document.getElementById('edit-trans-date').value = transaction.date;
    document.getElementById('edit-trans-desc').value = transaction.description;
    document.getElementById('edit-trans-amount').value = transaction.amount;

    populateFormDropdowns('edit-trans');

    document.getElementById('edit-trans-category').value = transaction.category;
    document.getElementById('edit-trans-category').dispatchEvent(new Event('change'));
    document.getElementById('edit-trans-subcategory').value = transaction.subcategory;
    document.getElementById('edit-trans-payer').value = transaction.payer;
    document.getElementById('edit-trans-account').value = transaction.account;

    modal.classList.remove('hidden');
};

const closeEditTransactionModal = () => {
    const modal = document.getElementById('edit-transaction-modal');
    if (modal) modal.classList.add('hidden');
};

const openEditTransferModal = (transferId) => {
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
};

const closeEditTransferModal = () => {
    const modal = document.getElementById('edit-transfer-modal');
    if (modal) modal.classList.add('hidden');
};
// #endregion
