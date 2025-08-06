const getCatType = (categoryName) => {
    if (!state.planning || !state.planning.config || !state.planning.config.categories) {
        return undefined;
    }
    return state.planning.config.categories.find(c => c.name === categoryName)?.type;
};

const getTypeColor = (type) => {
    if (type === 'Restant') return '#cbd5e1'; // slate-300
    const typeKey = {
        'Revenus': 'REVENUS',
        'Epargne & Investissement': 'EPARGNE',
        'Frais Fixes': 'FRAIS_FIXES',
        'Dépenses Variables': 'DEPENSES_VARIABLES',
        'Crédits / Dettes': 'CREDITS',
        'Virement': 'VIREMENT',
    }[type];
    return COLORS[typeKey] || COLORS.DEFAULT_EXPENSE;
};

// --- Utility Functions ---
const formatCurrency = (amount) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(amount);
const roundToCent = (value) => Math.round(value * 100) / 100;

/**
 * Checks if a category is used in any transaction or budget.
 * @param {string} categoryName - The name of the category to check.
 * @returns {boolean} True if the category is used.
 */
const isCategoryUsed = (categoryName) => {
    const category = state.planning.config.categories.find(c => c.name === categoryName);
    if (!category) return false;
    // Check both transactions and all monthly budgets
    const usedInTransactions = state.planning.transactions.some(t => t.category === categoryName);
    const usedInBudgets = Object.values(state.planning.budgets).flat().some(b => b.category === categoryName);
    return usedInTransactions || usedInBudgets;
};

/**
 * Checks if an account is used in any transaction.
 * @param {string} accountName - The name of the account to check.
 * @returns {boolean} True if the account is used.
 */
const isAccountUsed = (accountName) => {
    return state.planning.transactions.some(t => t.fromAccount === accountName || t.toAccount === accountName);
};

/**
 * Sorts an array of subcategory strings, ensuring "(Autres)" always comes last
 * while preserving the original order of all other items.
 * @param {string[]} subcategories - The array of subcategory names.
 * @returns {string[]} The sorted array.
 */
const sortSubcategories = (subcategories) => {
    // Create a copy to avoid modifying the original array from the state
    const sorted = [...subcategories];
    const autresIndex = sorted.indexOf('(Autres)');

    // If '(Autres)' exists and is not already at the end, move it.
    if (autresIndex > -1 && autresIndex < sorted.length - 1) {
        const [autresItem] = sorted.splice(autresIndex, 1); // Remove it
        sorted.push(autresItem); // Add it to the end
    }

    return sorted;
};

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
    const months = [];
    const year = state.planning.year || new Date().getFullYear();
    for (let i = 0; i < 12; i++) {
        const date = new Date(year, i, 1);
        months.push(getMonthYear(date));
    }
    return months;
};

const getMonthIndex = (monthName) => {
    const months = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
    return months.indexOf(monthName.split(' ')[0].toLowerCase());
};

// --- Main Rendering Logic ---
const renderAll = () => {
    // NEW: Add a guard clause to wait for data before rendering
    if (!state.planning || !state.planning.config || !state.planning.config.categories) {
        document.getElementById('app-content').innerHTML = '<p class="text-center">Chargement des données du planning...</p>';
        return;
    }

    // Update header
    const headerTitle = document.querySelector('header h1');
    if (headerTitle) headerTitle.textContent = state.planning.name;
    const headerDesc = document.querySelector('header p');
    if (headerDesc) headerDesc.textContent = state.planning.description;

    const month = state.currentMonth;
    renderMonthNavigators(month);
    renderDashboard();
    renderTransactions();
    renderPlanning(month);
    renderAccountsView();
    renderConfig();
    updateActiveNav();

    // Handle read-only mode for viewers
    if (state.user.role === 'Viewer') {
        document.querySelectorAll('input, select, button:not(.nav-link):not(.period-btn):not([id*="filter-reset"]):not(#chart-reset-btn)').forEach(el => {
            el.disabled = true;
        });
        document.querySelectorAll('.delete-budget-item, #show-add-transaction-modal-btn, #show-add-transfer-modal-btn').forEach(el => {
            el.style.display = 'none';
        });
    }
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
const renderDashboard = () => {
    const isAnnual = state.dashboardPeriod === 'annual';
    document.getElementById('month-navigator-dashboard').style.visibility = isAnnual ? 'hidden' : 'visible';

    renderDashboardFilters();

    const {
        totalIncome,
        totalExpenses,
        totalSavings,
        totalPlannedSavings,
        remainder,
        hierarchicalData,
        personalBreakdownData,
        drilldown,
    } = getDashboardData(isAnnual, state.currentMonth, state.dashboardFilters);

    renderDashboardSummaryCards(totalIncome, totalExpenses, totalSavings, totalPlannedSavings, remainder);
    renderHierarchicalBudgetView(document.getElementById('expense-analysis-container'), hierarchicalData);

    renderInteractiveSpendChart(drilldown);
    renderPersonalBreakdownChart(personalBreakdownData);
};

const renderDashboardFilters = () => {
    const personSelect = document.getElementById('dash-filter-person');
    const accountSelect = document.getElementById('dash-filter-account');
    const categorySelect = document.getElementById('dash-filter-category');
    const repartitionSelect = document.getElementById('dash-filter-repartition');
    const textInput = document.getElementById('dash-filter-text');

    if (!personSelect || !accountSelect || !categorySelect || !repartitionSelect || !textInput) return;

    const { person, account, category, repartition, text } = state.dashboardFilters;

    textInput.value = text;

    personSelect.innerHTML = `<option value="all">Toutes les personnes</option>${state.planning.config.people.map(p => `<option value="${p}" ${p === person ? 'selected' : ''}>${p}</option>`).join('')}`;
    accountSelect.innerHTML = `<option value="all">Tous les comptes</option>${state.planning.config.accounts.map(a => `<option value="${a.name}" ${a.name === account ? 'selected' : ''}>${a.name}</option>`).join('')}`;
    categorySelect.innerHTML = `<option value="all">Toutes les catégories</option>${state.planning.config.categories.map(c => `<option value="${c.name}" ${c.name === category ? 'selected' : ''}>${c.name}</option>`).join('')}`;
    repartitionSelect.innerHTML = `<option value="all">Toutes les répartitions</option>${state.planning.config.repartitionModes.map(r => `<option value="${r}" ${r === repartition ? 'selected' : ''}>${getRepartitionLabel(r)}</option>`).join('')}`;

    personSelect.value = person;
    accountSelect.value = account;
    categorySelect.value = category;
    repartitionSelect.value = repartition;
};

const renderDashboardSummaryCards = (totalIncome, totalExpenses, totalSavings, totalPlannedSavings, remainder) => {
    const container = document.getElementById('dashboard-summary-cards');
    if (!container) return;

    const savingsRate = totalIncome > 0 ? (totalSavings / totalIncome) * 100 : 0;
    const plannedRate = totalIncome > 0 ? (totalPlannedSavings / totalIncome) * 100 : 0;
    const remainderRate = totalIncome > 0 ? (remainder / totalIncome) * 100 : 0;

    container.innerHTML = `
        <div class="card text-center">
            <h3 class="text-lg font-semibold text-slate-500">Revenus</h3>
            <p class="text-2xl font-bold" style="color: ${COLORS.REVENUS};">${formatCurrency(totalIncome)}</p>
        </div>
        <div class="card text-center">
            <h3 class="text-lg font-semibold text-slate-500">Dépenses</h3>
            <p class="text-2xl font-bold" style="color: ${COLORS.DEFAULT_EXPENSE};">${formatCurrency(totalExpenses)}</p>
        </div>
        <div class="card text-center">
            <h3 class="text-lg font-semibold text-slate-500">Épargne Nette</h3>
            <p class="text-2xl font-bold" style="color: ${COLORS.EPARGNE};">${formatCurrency(totalSavings)}</p>
            <p class="text-xs text-slate-500 mt-1">
                Placements: ${formatCurrency(totalPlannedSavings)} | Restant: ${formatCurrency(remainder)}
            </p>
        </div>
        <div class="card text-center">
            <h3 class="text-lg font-semibold text-slate-500">Taux d'épargne</h3>
            <p class="text-2xl font-bold" style="color: ${COLORS.CREDITS};">${savingsRate.toFixed(1)}%</p>
            <p class="text-xs text-slate-500 mt-1">
                Placements: ${plannedRate.toFixed(1)}% | Restant: ${remainderRate.toFixed(1)}%
            </p>
        </div>
    `;
};

const renderHierarchicalBudgetView = (container, data) => {
    if (!container) return;
    container.innerHTML = '';

    const header = `
        <div class="grid grid-cols-10 gap-2 text-xs font-bold text-slate-500 uppercase pb-2 border-b mb-2">
            <div class="col-span-4">Poste</div>
            <div class="col-span-2 text-right">Réel / Budget</div>
            <div class="col-span-2">Progression</div>
            <div class="col-span-2 text-right">Restant</div>
        </div>
    `;
    container.innerHTML = header;

    const getProgressColor = (percentage) => {
        if (percentage > 110) return 'bg-red-500';
        if (percentage > 100) return 'bg-orange-500';
        if (percentage > 90) return 'bg-yellow-500';
        return 'bg-green-500';
    };

    for (const type in data) {
        const typeData = data[type];
        const typeRemaining = typeData.budgeted - typeData.actual;
        const typePercentage = typeData.budgeted > 0 ? (typeData.actual / typeData.budgeted) * 100 : (typeData.actual > 0 ? 100 : 0);
        const progressColor = getProgressColor(typePercentage);

        let typeHtml = `<details class="border-b border-slate-100 py-2" open>
            <summary class="grid grid-cols-10 gap-2 items-center font-bold text-slate-800">
                <span class="col-span-4">${type}</span>
                <span class="col-span-2 text-right text-xs">${formatCurrency(typeData.actual)}<span class="text-slate-400"> / ${formatCurrency(typeData.budgeted)}</span></span>
                <div class="col-span-2">
                    <div class="progress-bar h-2"><div class="progress-bar-inner ${progressColor}" style="width: ${Math.min(100, typePercentage)}%;"></div></div>
                </div>
                <span class="col-span-2 text-right ${typeRemaining >= 0 ? 'text-slate-600' : 'text-red-600'}">${formatCurrency(typeRemaining)}</span>
            </summary>
            <div class="pl-4 mt-2 space-y-1">`;

        for (const category in typeData.categories) {
            const catData = typeData.categories[category];
            const remaining = catData.budgeted - catData.actual;
            const percentage = catData.budgeted > 0 ? (catData.actual / catData.budgeted) * 100 : (catData.actual > 0 ? 100 : 0);
            const catProgressColor = getProgressColor(percentage);

            typeHtml += `<details class="py-1">
                <summary class="grid grid-cols-10 gap-2 items-center text-sm font-semibold">
                    <span class="col-span-4">${category}</span>
                    <span class="col-span-2 text-right text-xs">${formatCurrency(catData.actual)}<span class="text-slate-400"> / ${formatCurrency(catData.budgeted)}</span></span>
                    <div class="col-span-2">
                        <div class="progress-bar h-2"><div class="progress-bar-inner ${catProgressColor}" style="width: ${Math.min(100, percentage)}%;"></div></div>
                    </div>
                    <span class="col-span-2 text-right text-sm ${remaining >= 0 ? 'text-slate-500' : 'text-red-500'}">${formatCurrency(remaining)}</span>
                </summary>
                <div class="pl-6 mt-1 text-xs text-slate-600">
                    ${sortSubcategories(Object.keys(catData.subcategories)).map(subcat => {
                        const subData = catData.subcategories[subcat];
                        const subRemaining = subData.budgeted - subData.actual;
                        return `<div class="grid grid-cols-10 gap-2 items-center py-1">
                            <span class="col-span-4">${subcat}</span>
                            <span class="col-span-2 text-right">${formatCurrency(subData.actual)}<span class="text-slate-400"> / ${formatCurrency(subData.budgeted)}</span></span>
                            <span class="col-span-2"></span>
                            <span class="col-span-2 text-right ${subRemaining >= 0 ? '' : 'text-red-400'}">${formatCurrency(subRemaining)}</span>
                        </div>`;
                    }).join('')}
                </div>
            </details>`;
        }
        typeHtml += `</div></details>`;
        container.innerHTML += typeHtml;
    }
};


const renderIncomeAnalysisView = (container, data) => {
    if (!container) return;
    container.innerHTML = '';

    const p1Name = state.config.people[0];
    const p2Name = state.config.people[1];

    const header = `
        <div class="grid grid-cols-10 gap-2 text-xs font-bold text-slate-500 uppercase pb-2 border-b mb-2">
            <div class="col-span-4">Source</div>
            <div class="col-span-2 text-right">${p1Name}</div>
            <div class="col-span-2 text-right">${p2Name}</div>
            <div class="col-span-2 text-right">Total</div>
        </div>
    `;
    container.innerHTML = header;

    if (Object.keys(data).length === 0) {
        container.innerHTML += `<p class="text-slate-500 text-center py-4">Aucun revenu enregistré pour cette période.</p>`;
        return;
    }

    for (const category in data) {
        const catData = data[category];
        let categoryHtml = `<details class="border-b border-slate-100 py-2" open>
            <summary class="grid grid-cols-10 gap-2 items-center font-bold text-slate-800">
                <span class="col-span-4">${category}</span>
                <span class="col-span-2 text-right"></span>
                <span class="col-span-2 text-right"></span>
                <span class="col-span-2 text-right">${formatCurrency(catData.total)}</span>
            </summary>
            <div class="pl-4 mt-2 space-y-1 text-sm">`;

        for (const subcategory in catData.subcategories) {
            const subData = catData.subcategories[subcategory];
            categoryHtml += `
                <div class="grid grid-cols-10 gap-2 items-center text-slate-600">
                    <span class="col-span-4 pl-2">${subcategory}</span>
                    <span class="col-span-2 text-right text-xs">${formatCurrency(subData.p1)} (${subData.p1_prorata.toFixed(1)}%)</span>
                    <span class="col-span-2 text-right text-xs">${formatCurrency(subData.p2)} (${subData.p2_prorata.toFixed(1)}%)</span>
                    <span class="col-span-2 text-right font-semibold">${formatCurrency(subData.total)}</span>
                </div>
            `;
        }
        categoryHtml += `</div></details>`;
        container.innerHTML += categoryHtml;
    }
};

const renderPersonalBreakdownChart = (chartData) => {
    const canvas = document.getElementById('personal-breakdown-chart');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    if (charts.personalBreakdown) charts.personalBreakdown.destroy();

    charts.personalBreakdown = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: chartData.labels,
            datasets: chartData.datasets
        },
        options: {
            indexAxis: 'y',
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                x: { stacked: true, grid: { display: false }, ticks: { display: false } },
                y: { stacked: true, grid: { display: false } }
            },
            plugins: {
                legend: { position: 'bottom' },
                tooltip: {
                    callbacks: {
                        label: (context) => `${context.dataset.label}: ${formatCurrency(context.raw)}`
                    }
                },
                datalabels: {
                    formatter: (value) => value > 100 ? formatCurrency(value) : '',
                    color: '#fff',
                    font: { weight: 'bold' }
                }
            }
        }
    });
};

const renderInteractiveSpendChart = (drilldownData) => {
    const canvas = document.getElementById('interactive-spend-chart');
    const titleEl = document.getElementById('interactive-chart-title');
    const breadcrumbEl = document.getElementById('interactive-chart-breadcrumb');
    const resetButton = document.getElementById('chart-reset-btn');
    if (!canvas || !titleEl || !breadcrumbEl || !resetButton) return;
    const ctx = canvas.getContext('2d');

    if (charts.interactiveSpend) charts.interactiveSpend.destroy();

    const { selectedType, selectedCategory } = state.dashboardChartState;
    let chartType, data, labels, options, onClickHandler;

    resetButton.classList.toggle('hidden', !selectedType);
    breadcrumbEl.innerHTML = '';

    if (selectedCategory) {
        titleEl.textContent = `Détail de "${selectedCategory}"`;
        breadcrumbEl.innerHTML = `<a href="#" data-level="type">${selectedType}</a> &gt; ${selectedCategory}`;
        data = drilldownData.subcategorySpendData;
        labels = Object.keys(data);
        chartType = 'bar';
        options = {
            indexAxis: 'y',
            plugins: {
                legend: { display: false },
                datalabels: { anchor: 'end', align: 'end', formatter: (v) => formatCurrency(v), font: { weight: 'bold' } }
            }
        };
        onClickHandler = null;

    } else if (selectedType) {
        titleEl.textContent = `Dépenses par Catégorie`;
        breadcrumbEl.innerHTML = `${selectedType}`;
        data = drilldownData.categorySpendData;
        labels = Object.keys(data);
        chartType = 'doughnut';
        options = {
            plugins: {
                legend: { display: false },
                datalabels: { formatter: (v, ctx) => {
                    let sum = ctx.chart.data.datasets[0].data.reduce((a, b) => a + b, 0);
                    return sum > 0 ? `${(v * 100 / sum).toFixed(0)}%` : '';
                }, color: '#fff', font: { weight: 'bold' } }
            }
        };
        onClickHandler = (event, elements) => {
            if (elements.length > 0) {
                state.dashboardChartState.selectedCategory = labels[elements[0].index];
                renderDashboard();
            }
        };

    } else {
        titleEl.textContent = 'Allocation des Revenus';
        data = drilldownData.typeSpendData;
        labels = Object.keys(data);
        chartType = 'doughnut';
        options = {
            plugins: {
                legend: { position: 'bottom' },
                datalabels: { formatter: (v, ctx) => {
                    let sum = ctx.chart.data.datasets[0].data.reduce((a, b) => a + b, 0);
                    return sum > 0 ? `${(v * 100 / sum).toFixed(0)}%` : '';
                }, color: '#fff', font: { weight: 'bold' } }
            }
        };
        onClickHandler = (event, elements) => {
            if (elements.length > 0) {
                const clickedLabel = labels[elements[0].index];
                if (clickedLabel !== 'Restant') {
                    state.dashboardChartState.selectedType = clickedLabel;
                    renderDashboard();
                }
            }
        };
    }

    const chartData = {
        labels: labels,
        datasets: [{
            data: Object.values(data),
            backgroundColor: labels.map(label => getTypeColor(label)),
            borderColor: '#ffffff',
            borderWidth: 2,
        }]
    };

    charts.interactiveSpend = new Chart(ctx, {
        type: chartType,
        data: chartData,
        options: {
            responsive: true,
            maintainAspectRatio: false,
            onClick: onClickHandler,
            plugins: {
                tooltip: { callbacks: { label: (c) => `${c.label}: ${formatCurrency(c.raw)}` } },
                ...options.plugins
            },
            ...options
        }
    });
};
// #endregion

// #region Transactions
const renderTransactions = () => {
    const tbody = document.getElementById('transactions-table-body');
    if (!tbody) return;

    const isAnnual = state.transactionsViewPeriod === 'annual';
    document.getElementById('month-navigator-transactions').style.visibility = isAnnual ? 'hidden' : 'visible';

    populateTransactionFilterDropdowns();

    let transactions = state.planning.transactions;
    if (!isAnnual) {
        transactions = transactions.filter(t => getMonthYear(new Date(t.date)) === state.currentMonth);
    }

    const filters = state.transactionFilters;
    if (filters.text) transactions = transactions.filter(t => t.description.toLowerCase().includes(filters.text.toLowerCase()));
    if (filters.person !== 'all') transactions = transactions.filter(t => t.author === filters.person);
    if (filters.account !== 'all') transactions = transactions.filter(t => t.fromAccount === filters.account || t.toAccount === filters.account);
    if (filters.category !== 'all') transactions = transactions.filter(t => t.category === filters.category);
    if (filters.repartition !== 'all') transactions = transactions.filter(t => t.repartition === filters.repartition);

    tbody.innerHTML = '';
    transactions
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .forEach(t => {
            const row = document.createElement('tr');
            const catInfo = state.planning.config.categories.find(c => c.name === t.category);
            const type = catInfo ? catInfo.type : 'Virement';

            let amountColor = 'text-slate-800';
            if (type === 'Revenus') amountColor = `text-[${COLORS.REVENUS}]`;
            else if (type === 'Virement') amountColor = `text-[${COLORS.VIREMENT}]`;

            const fromAccountHTML = t.fromAccount === 'Externe' ? `<span class="text-slate-500">${t.fromAccount}</span>` : `<strong>${t.fromAccount}</strong>`;
            const toAccountHTML = t.toAccount === 'Externe' ? `<span class="text-slate-500">${t.toAccount}</span>` : `<strong>${t.toAccount}</strong>`;
            const fluxHTML = `${fromAccountHTML} <span class="text-sky-600 font-sans">→</span> ${toAccountHTML}`;

            const repartitionTag = t.category !== 'Virements Internes' ? `<span class="ml-2 px-2 py-1 text-xs font-semibold rounded-full bg-slate-200 text-slate-700">${getRepartitionLabel(t.repartition)}</span>` : '';
            const imputationHTML = t.author !== 'N/A' ? `Par <strong>${t.author}</strong>${repartitionTag}` : `<span class="text-slate-500">-</span>`;

            row.className = 'border-b border-slate-100 hover:bg-slate-50 transaction-row cursor-pointer';
            row.dataset.id = t.id;
            row.innerHTML = `
                <td class="p-3 text-sm text-slate-500">${new Date(t.date).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })}</td>
                <td class="p-3">
                    <div>${t.description}</div>
                    <div class="text-xs text-slate-500">${t.category} (${t.subcategory})</div>
                </td>
                <td class="p-3 text-sm">${fluxHTML}</td>
                <td class="p-3 text-sm">${imputationHTML}</td>
                <td class="p-3 text-right font-semibold ${amountColor}">${formatCurrency(t.amount)}</td>
            `;
            tbody.appendChild(row);
        });
};

const populateTransactionFilterDropdowns = () => {
    const personSelect = document.getElementById('trans-filter-person');
    const accountSelect = document.getElementById('trans-filter-account');
    const categorySelect = document.getElementById('trans-filter-category');
    const repartitionSelect = document.getElementById('trans-filter-repartition');

    if (!personSelect || !accountSelect || !categorySelect || !repartitionSelect) return;

    const { person, account, category, repartition } = state.transactionFilters;

    personSelect.innerHTML = `<option value="all">Toutes les personnes</option>${state.planning.config.people.map(p => `<option value="${p}" ${p === person ? 'selected' : ''}>${p}</option>`).join('')}`;
    accountSelect.innerHTML = `<option value="all">Tous les comptes</option>${state.planning.config.accounts.map(a => `<option value="${a.name}" ${a.name === account ? 'selected' : ''}>${a.name}</option>`).join('')}`;
    categorySelect.innerHTML = `<option value="all">Toutes les catégories</option>${state.planning.config.categories.map(c => `<option value="${c.name}" ${c.name === category ? 'selected' : ''}>${c.name}</option>`).join('')}`;
    repartitionSelect.innerHTML = `<option value="all">Toutes les répartitions</option>${state.planning.config.repartitionModes.map(r => `<option value="${r}" ${r === repartition ? 'selected' : ''}>${getRepartitionLabel(r)}</option>`).join('')}`;

    personSelect.value = person;
    accountSelect.value = account;
    categorySelect.value = category;
    repartitionSelect.value = repartition;
};
// #endregion
// #region Planning
const renderPlanning = (month) => {
    const container = document.getElementById('planning-container');
    if (!container) return;

    const budgetItems = state.planning.budgets[month];
    const isLocked = state.planning.planningLocked[month] ?? true;

    const lockBtnContainer = document.getElementById('planning-lock-btn-container');
    if (lockBtnContainer) {
        lockBtnContainer.classList.toggle('hidden', budgetItems === undefined);
    }

    renderEditablePlanningView(container, budgetItems, isLocked);

    const lockBtn = document.getElementById('planning-lock-btn');
    const lockIcon = document.getElementById('planning-lock-icon');
    const lockText = document.getElementById('planning-lock-text');
    if (lockBtn && lockIcon && lockText) {
        if (isLocked) {
            lockIcon.textContent = '🔓';
            lockText.textContent = 'Déverrouiller';
            lockBtn.classList.add('bg-amber-100');
        } else {
            lockIcon.textContent = '🔒';
            lockText.textContent = 'Verrouiller';
            lockBtn.classList.remove('bg-amber-100');
        }
    }

    updateBudgetRemaining(month);
    renderInitialPayments(month);
    renderPlanningSummaryDashboard(month);
};

const renderEditablePlanningView = (container, budgetItems, isLocked) => {
    container.innerHTML = '';
    const month = state.currentMonth;

    if (budgetItems === undefined) {
        container.innerHTML = `
            <div class="text-center p-8">
                <p class="mb-4">Aucun budget défini pour ce mois.</p>
                <button id="create-empty-budget-btn" class="bg-lime-700 text-white font-bold py-2 px-4 rounded-lg hover:bg-lime-800 transition-colors">
                    Commencer la planification
                </button>
            </div>
        `;
        return;
    }

    if (budgetItems.length === 0 && !isLocked) {
         container.innerHTML += `
            <div class="text-center p-8 bg-slate-50 rounded-lg">
                <p class="mb-4">Le budget de ce mois est vide. Ajoutez des lignes ou copiez le mois précédent.</p>
                <button id="prefill-budget-btn" class="bg-sky-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-sky-700 transition-colors ml-4">
                    Copier le mois précédent
                </button>
            </div>
        `;
    } else if (budgetItems.length === 0 && isLocked) {
        container.innerHTML = `
            <div class="text-center p-8">
                <p class="mb-4">Aucun budget défini pour ce mois. Déverrouillez pour commencer à planifier.</p>
            </div>
        `;
        return;
    }

    state.planning.config.types.filter(type => type !== 'Virement').forEach(type => {
        const typeColorClass = `text-lime-700`;

        let allCategoriesHtmlForType = '';
        let totalTypeBudgeted = 0;
        let hasContentForType = false;

        const categoriesForType = state.planning.config.categories.filter(c => c.type === type);
        if (categoriesForType.length === 0) return;

        categoriesForType.forEach(cat => {
            const itemsForCategory = budgetItems.filter(item => item.category === cat.name);
            const catTotalBudgeted = itemsForCategory.reduce((sum, item) => sum + item.amount, 0);

            // Determine if there's anything to show for this category
            if (itemsForCategory.length > 0 || !isLocked) {
                hasContentForType = true;

                let categoryTableHtml = `<div class="mb-4">
                    <h4 class="font-semibold text-lime-700 mb-1">${cat.name}</h4>
                    <table class="w-full text-sm">
                        ${!isLocked ? `<thead><tr class="text-left text-slate-500">
                            <th class="p-2 font-medium w-2/5">Description</th><th class="p-2 font-medium">Sous-catégorie</th>
                            <th class="p-2 font-medium">Répartition</th><th class="p-2 font-medium text-right">Budget</th>
                        </tr></thead>` : ''}
                        <tbody>`;

                // New, robust rendering logic with correct sorting
                const sortedSubcategories = sortSubcategories(cat.subcategories);

                // 1. Render all budgeted items first
                sortedSubcategories.forEach(sc => {
                    const budgetedItemsForSubcat = itemsForCategory.filter(item => item.subcategory === sc);
                    if (budgetedItemsForSubcat.length > 0) {
                        budgetedItemsForSubcat.forEach(item => {
                            const isRevenue = type === 'Revenus';
                            categoryTableHtml += `<tr class="border-b border-slate-100 group" data-id="${item.id}">
                                <td class="p-2"><input type="text" class="w-full p-1 border rounded-md budget-item-desc" value="${item.description}" placeholder="Description (optionnel)" ${isLocked ? 'disabled' : ''}></td>
                                <td class="p-2"><select class="w-full p-1 border rounded-md bg-slate-50 budget-item-subcategory" ${isLocked ? 'disabled' : ''}>${sortedSubcategories.map(s => `<option value="${s}" ${s === sc ? 'selected' : ''}>${s}</option>`).join('')}</select></td>
                                <td class="p-2"><select class="w-full p-1 border rounded-md bg-slate-50 budget-item-repartition" ${isLocked ? 'disabled' : ''}>${getRepartitionOptionsHTML(item.repartition, isRevenue)}</select></td>
                                <td class="p-2 relative">
                                    <input type="number" step="0.01" class="w-full p-1 border rounded-md text-right budget-item-amount" value="${item.amount}" ${isLocked ? 'disabled' : ''}>
                                    ${isLocked ? '' : '<button class="delete-budget-item absolute -right-2 top-1 text-red-400 hover:text-red-600 text-lg font-bold opacity-0 group-hover:opacity-100 transition-opacity">&times;</button>'}
                                </td></tr>`;
                        });
                    }
                });

                // 2. Render all unbudgeted items last (if not locked)
                if (!isLocked) {
                    sortedSubcategories.forEach(sc => {
                        const budgetedItemsForSubcat = itemsForCategory.filter(item => item.subcategory === sc);
                        if (budgetedItemsForSubcat.length === 0) {
                            categoryTableHtml += `<tr class="add-unbudgeted-item cursor-pointer hover:bg-lime-50/50" data-category="${cat.name}" data-subcategory="${sc}">
                                                    <td class="p-2" colspan="4">
                                                        <span class="unbudgeted-text text-slate-500">Non budgétisé:</span>
                                                        <span class="category-name-text ml-2 font-bold">${sc}</span>
                                                        <span class="text-lime-600 font-bold float-right">+</span>
                                                    </td>
                                                  </tr>`;
                        }
                    });
                }

                categoryTableHtml += `</tbody><tfoot class="font-bold bg-slate-50"><tr>
                    <td class="p-2" colspan="3">${isLocked ? '' : `<button data-category="${cat.name}" class="add-budget-item-btn text-lime-700 hover:text-lime-800 text-xs font-bold">+ Ajouter une ligne</button>`}</td>
                    <td class="p-2 text-right">${formatCurrency(catTotalBudgeted)}</td>
                </tr></tfoot></table></div>`;
                allCategoriesHtmlForType += categoryTableHtml;
            }
        });

        if (hasContentForType) {
            let headerHtml = `<h3 class="text-xl font-bold mb-2 ${typeColorClass}">${type}</h3>`;
            let footerHtml = `<div class="mt-4 p-3 font-bold bg-slate-100 rounded-lg flex justify-between text-base shadow-inner">
                                <span>Total ${type}</span>
                                <span class="text-right text-slate-900">${formatCurrency(totalTypeBudgeted)}</span>
                              </div>`;
            container.innerHTML += `<div class="planning-section-container">${headerHtml}${allCategoriesHtmlForType}${footerHtml}</div>`;
        }
    });
};

const getRepartitionLabel = (repString) => {
    if (!repString) return '';
    if (repString === 'Personnel P1') {
        return `Personnel (${state.planning.config.people[0]})`;
    }
    if (repString === 'Personnel P2') {
        return `Personnel (${state.planning.config.people[1]})`;
    }
    return repString; // For 'PRORATA', 'EGAL'
};

const getRepartitionOptionsHTML = (selectedValue, isRevenue = false) => {
    // The internal values are always 'Personnel P1', 'Personnel P2', etc.
    const internalModes = ['PRORATA', 'EGAL', 'Personnel P1', 'Personnel P2'];
    let modesToUse = isRevenue ? internalModes.filter(m => m !== 'PRORATA') : internalModes;

    return modesToUse.map(mode => {
        // The displayed text is translated by getRepartitionLabel
        return `<option value="${mode}" ${mode === selectedValue ? 'selected' : ''}>${getRepartitionLabel(mode)}</option>`;
    }).join('');
};

const updateBudgetRemaining = (month) => {
    const container = document.getElementById('budget-remaining-container');
    if (!container) return;
    const budgetItems = state.planning.budgets[month] || [];
    const p1Name = state.planning.config.people[0];
    const p2Name = state.planning.config.people[1];

    let totalIncome = 0;
    let totalExpenses = 0;
    let p1PlannedIncome = 0;
    let p2PlannedIncome = 0;
    let p1ShareOfExpenses = 0;
    let p2ShareOfExpenses = 0;

    // First pass: calculate total planned income for each person to determine prorata
    budgetItems.forEach(item => {
        const amount = parseFloat(item.amount || 0);
        const category = state.planning.config.categories.find(c => c.subcategories.includes(item.subcategory));
        if (!category || category.type !== 'Revenus') return;

        totalIncome += amount;
        if (item.repartition === 'Personnel P1') {
            p1PlannedIncome += amount;
        } else if (item.repartition === 'Personnel P2') {
            p2PlannedIncome += amount;
        } else if (item.repartition === 'EGAL') {
            p1PlannedIncome += amount / 2;
            p2PlannedIncome += amount / 2;
        }
    });

    const totalPlannedIncome = p1PlannedIncome + p2PlannedIncome;
    const p1Prorata = totalPlannedIncome > 0 ? p1PlannedIncome / totalPlannedIncome : 0.5;
    const p2Prorata = totalPlannedIncome > 0 ? p2PlannedIncome / totalPlannedIncome : 0.5;

    // Second pass: calculate total expenses and each person's share
    budgetItems.forEach(item => {
         const amount = parseFloat(item.amount || 0);
         const category = state.planning.config.categories.find(c => c.subcategories.includes(item.subcategory));
         if (!category || category.type === 'Revenus' || category.type === 'Virement') return;

         totalExpenses += amount;

         if (item.repartition === 'Personnel P1') {
             p1ShareOfExpenses += amount;
         } else if (item.repartition === 'Personnel P2') {
             p2ShareOfExpenses += amount;
         } else if (item.repartition === 'EGAL') {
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
    const budgetItems = state.planning.budgets[month] || [];

    let p1PlannedIncome = 0;
    let p2PlannedIncome = 0;
    let fundingNeeded = { EGAL: 0, PRORATA: 0 };

    // First pass: Calculate prorata based on planned income
    budgetItems.forEach(item => {
        const category = state.planning.config.categories.find(c => c.subcategories.includes(item.subcategory));
        if (category && category.type === 'Revenus') {
            const amount = parseFloat(item.amount || 0);
            if (item.repartition === 'Personnel P1') p1PlannedIncome += amount;
            else if (item.repartition === 'Personnel P2') p2PlannedIncome += amount;
            else if (item.repartition === 'EGAL') {
                p1PlannedIncome += amount / 2;
                p2PlannedIncome += amount / 2;
            }
        }
    });

    const totalPlannedIncome = p1PlannedIncome + p2PlannedIncome;
    const prorataShareP1 = totalPlannedIncome > 0 ? p1PlannedIncome / totalPlannedIncome : 0.5;
    const prorataShareP2 = 1 - prorataShareP1;

    // Second pass: Determine funding needed for common pots
    budgetItems.forEach(item => {
        const category = state.planning.config.categories.find(c => c.subcategories.includes(item.subcategory));
        if (!category || category.type === 'Revenus' || category.type === 'Virement') return;
        const amount = parseFloat(item.amount || 0);

        if (item.repartition === 'EGAL') fundingNeeded.EGAL += amount;
        else if (item.repartition === 'PRORATA') fundingNeeded.PRORATA += amount;
    });

    const p1ContributionEgal = roundToCent(fundingNeeded.EGAL / 2);
    const p2ContributionEgal = roundToCent(fundingNeeded.EGAL / 2);
    const p1ContributionProrata = roundToCent(fundingNeeded.PRORATA * prorataShareP1);
    const p2ContributionProrata = roundToCent(fundingNeeded.PRORATA * prorataShareP2);

    const transfers = [];
    if (p1ContributionEgal > 0) transfers.push({ from: getRepartitionLabel('Personnel P1'), to: 'EGAL', amount: p1ContributionEgal });
    if (p2ContributionEgal > 0) transfers.push({ from: getRepartitionLabel('Personnel P2'), to: 'EGAL', amount: p2ContributionEgal });
    if (p1ContributionProrata > 0) transfers.push({ from: getRepartitionLabel('Personnel P1'), to: 'PRORATA', amount: p1ContributionProrata });
    if (p2ContributionProrata > 0) transfers.push({ from: getRepartitionLabel('Personnel P2'), to: 'PRORATA', amount: p2ContributionProrata });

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
    const budgetItems = state.planning.budgets[month] || [];
    if (budgetItems.length === 0) {
        container.innerHTML = `<p class="text-center text-slate-400">Aucun budget à résumer.</p>`;
        return;
    }

    let byType = {};
    state.planning.config.types.forEach(t => byType[t] = 0);
    let byPot = { 'PRORATA': 0, 'EGAL': 0, 'Individuel': 0 };

    budgetItems.forEach(item => {
        const cat = state.planning.config.categories.find(c => c.name === item.category);
        if(cat) {
            byType[cat.type] += item.amount;
            if (cat.type !== 'Revenus' && cat.type !== 'Virement') {
                if (item.repartition === 'Personnel P1' || item.repartition === 'Personnel P2') {
                    byPot['Individuel'] += item.amount;
                } else if (byPot[item.repartition] !== undefined) {
                    byPot[item.repartition] += item.amount;
                }
            }
        }
    });

    const totalIncome = byType['Revenus'] || 0;
    const totalOutflowsByPot = Object.values(byPot).reduce((a, b) => a + b, 0);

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
                <h5 class="font-bold mb-1 mt-3">Répartition des Sorties (par Pot)</h5>
                 ${Object.entries(byPot).filter(([_, amount]) => amount > 0).map(([pot, amount]) => `
                    <div class="flex justify-between">
                        <span>
                            ${pot}
                            ${totalOutflowsByPot > 0 ? `<span class="text-xs text-slate-500">(${(amount / totalOutflowsByPot * 100).toFixed(0)}%)</span>` : ''}
                        </span>
                        <span class="font-semibold">${formatCurrency(amount)}</span>
                    </div>
                `).join('')}
            </div>
        </div>
    `;
};
// #endregion
// #region Accounts
const renderAccountsView = () => {
    renderAccountBalances(state.planning.transactions);
    renderTransfersTable();
    renderAnnualCatchup(state.planning.transactions);

    const accountChartData = getAccountsChartData();
    renderTotalBalanceChart(accountChartData.labels, accountChartData.totalBalance, accountChartData.monthlyFlows);
    renderAccountEvolutionChart(accountChartData.labels, accountChartData.accountEvolution);
};

const renderTransfersTable = () => {
    const tbody = document.getElementById('transfers-table-body');
    if (!tbody) return;
    tbody.innerHTML = '';

    state.planning.transactions
        .filter(t => getCatType(t.category) === 'Virement')
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .forEach(t => {
            const row = document.createElement('tr');
            const amountColor = `text-[${COLORS.VIREMENT}]`;
            const fromAccountHTML = `<strong>${t.fromAccount}</strong>`;
            const toAccountHTML = `<strong>${t.toAccount}</strong>`;
            const fluxHTML = `${fromAccountHTML} <span class="text-sky-600 font-sans">→</span> ${toAccountHTML}`;
            const imputationHTML = `Par <strong>${t.author}</strong>`;

            row.className = 'border-b border-slate-100 hover:bg-slate-50 transaction-row cursor-pointer';
            row.dataset.id = t.id;
            row.innerHTML = `
                <td class="p-3 text-sm text-slate-500">${new Date(t.date).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })}</td>
                <td class="p-3">
                    <div>${t.description}</div>
                    <div class="text-xs text-slate-500">${t.category} (${t.subcategory})</div>
                </td>
                <td class="p-3 text-sm">${fluxHTML}</td>
                <td class="p-3 text-sm">${imputationHTML}</td>
                <td class="p-3 text-right font-semibold ${amountColor}">${formatCurrency(t.amount)}</td>
            `;
            tbody.appendChild(row);
        });
};

const populateTransferForm = () => {
    const fromSelect = document.getElementById('transfer-from-account');
    const toSelect = document.getElementById('transfer-to-account');
    const authorSelect = document.getElementById('transfer-author');

    if (!fromSelect || !toSelect || !authorSelect) return;

    const accountOptions = state.planning.config.accounts.map(a => `<option value="${a.name}">${a.name}</option>`).join('');
    fromSelect.innerHTML = accountOptions;
    toSelect.innerHTML = accountOptions;
    authorSelect.innerHTML = state.planning.config.people.map(p => `<option value="${p}">${p}</option>`).join('');
};

const calculateActualAccountBalances = (transactions) => {
    const balances = {};
    state.planning.config.accounts.forEach(acc => { balances[acc.name] = 0; });
    transactions.forEach(t => {
        // Décrémenter le compte de départ s'il n'est pas "Externe"
        if (t.fromAccount !== 'Externe' && balances[t.fromAccount] !== undefined) {
            balances[t.fromAccount] -= t.amount;
        }
        // Incrémenter le compte d'arrivée s'il n'est pas "Externe"
        if (t.toAccount !== 'Externe' && balances[t.toAccount] !== undefined) {
            balances[t.toAccount] += t.amount;
        }
    });
    return balances;
};

const renderAccountBalances = (transactions) => {
    const container = document.getElementById('account-balances-container');
    if (!container) return;
    const balances = calculateActualAccountBalances(transactions);
    container.innerHTML = `
        <h3 class="text-xl font-bold text-slate-800 mb-4">Soldes des Comptes</h3>
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            ${state.planning.config.accounts.map(acc => `
                <div class="card">
                    <div class="flex justify-between items-center">
                        <span class="font-semibold">${acc.name}</span>
                        <span class="px-2 py-1 text-xs font-semibold rounded-full bg-slate-200 text-slate-700">${getRepartitionLabel(acc.repartition)}</span>
                    </div>
                    <p class="text-2xl font-bold text-right mt-2 ${balances[acc.name] >= 0 ? 'text-slate-800' : 'text-red-600'}">
                        ${formatCurrency(balances[acc.name])}
                    </p>
                </div>
            `).join('')}
        </div>
    `;
};

const renderAnnualCatchup = (transactions) => {
    const container = document.getElementById('annual-rebalancing-container');
    if (!container) return;
    const p1Name = state.planning.config.people[0];
    const p2Name = state.planning.config.people[1];

    // --- Data Calculation (identical to original) ---
    const potInitialTarget = { 'Personnel P1': 0, 'Personnel P2': 0, 'EGAL': 0, 'PRORATA': 0 };
    const rebalancingTransactions = transactions.filter(t => t.subcategory === '(Rééquilibrage)');
    rebalancingTransactions.forEach(t => {
        const account = state.planning.config.accounts.find(a => a.name === t.toAccount);
        if(account) potInitialTarget[account.repartition] += t.amount;
    });

    const operationalTransactions = transactions.filter(t => t.subcategory !== '(Rééquilibrage)');
    let totalRealIncome = { p1: 0, p2: 0 };
    operationalTransactions.filter(t => getCatType(t.category) === 'Revenus').forEach(t => {
        if (t.author === p1Name) totalRealIncome.p1 += t.amount;
        if (t.author === p2Name) totalRealIncome.p2 += t.amount;
    });

    const totalIncomeOverall = totalRealIncome.p1 + totalRealIncome.p2;
    const prorataP1 = totalIncomeOverall > 0 ? totalRealIncome.p1 / totalIncomeOverall : 0.5;

    let totalRealShare = { p1: 0, p2: 0 };
    operationalTransactions.filter(t => !['Revenus', 'Virement'].includes(getCatType(t.category))).forEach(t => {
        const rep = t.repartition;
        const amount = t.amount;
        if (rep === 'Personnel P1') totalRealShare.p1 += amount;
        else if (rep === 'Personnel P2') totalRealShare.p2 += amount;
        else if (rep === 'EGAL') { totalRealShare.p1 += amount / 2; totalRealShare.p2 += amount / 2; }
        else if (rep === 'PRORATA') { totalRealShare.p1 += amount * prorataP1; totalRealShare.p2 += amount * (1 - prorataP1); }
    });

    const netWorth = {
        p1: roundToCent(totalRealIncome.p1 - totalRealShare.p1),
        p2: roundToCent(totalRealIncome.p2 - totalRealShare.p2)
    };

    const potFinalTarget = { ...potInitialTarget };
    potFinalTarget['Personnel P1'] += netWorth.p1;
    potFinalTarget['Personnel P2'] += netWorth.p2;

    const actualAccountBalances = calculateActualAccountBalances(transactions);
    const potActual = { 'Personnel P1': 0, 'Personnel P2': 0, 'EGAL': 0, 'PRORATA': 0 };
    state.planning.config.accounts.forEach(acc => {
        const balance = actualAccountBalances[acc.name] || 0;
        if (potActual[acc.repartition] !== undefined) potActual[acc.repartition] += balance;
    });

    const potDeltas = {};
    Object.keys(potActual).forEach(potName => {
        potDeltas[potName] = roundToCent(potActual[potName] - (potFinalTarget[potName] || 0));
    });

    // --- Account-level Calculation ---
    const accountDetails = {};
    state.planning.config.accounts.forEach(acc => {
        const potName = acc.repartition;
        if (!accountDetails[potName]) {
            accountDetails[potName] = [];
        }
        const actual = actualAccountBalances[acc.name] || 0;
        // For individual accounts, the target is simply its actual balance unless it's a personal pot.
        // The "target" for common pots is 0, their delta is what needs to be settled.
        // The "target" for personal pots is their share of the net worth.
        let target = actual - potDeltas[potName] * (actual / potActual[potName]);
        if (potName !== 'Personnel P1' && potName !== 'Personnel P2') {
             // A simpler view for common accounts: their target is their initial balance, the rest is flow.
             const initialBalance = rebalancingTransactions.find(t => t.toAccount === acc.name)?.amount || 0;
             target = initialBalance;
        } else {
            // For personal accounts, distribute the pot's target based on the account's proportion of the pot's actual balance
            const potActualBalance = potActual[potName];
            const potTargetBalance = potFinalTarget[potName];
            target = (potActualBalance !== 0) ? (actual / potActualBalance) * potTargetBalance : 0;
        }


        accountDetails[potName].push({
            name: acc.name,
            actual: actual,
            target: target,
            delta: actual - target
        });
    });


    // --- Rendering ---
    let html = `
        <div class="overflow-x-auto">
            <table class="w-full text-sm text-left">
                <thead class="text-xs text-slate-500 uppercase bg-slate-50">
                    <tr>
                        <th class="p-2 font-semibold">Pot de Répartition</th>
                        <th class="p-2 font-semibold text-right">Solde Réel Agrégé</th>
                        <th class="p-2 font-semibold text-right">Solde Cible Théorique</th>
                        <th class="p-2 font-semibold text-right">Différence</th>
                    </tr>
                </thead>
                <tbody>`;

    Object.keys(potActual).forEach(potName => {
        const potHasDetails = accountDetails[potName] && accountDetails[potName].length > 0;
        const finalTarget = potFinalTarget[potName];
        const initialTarget = potInitialTarget[potName] || 0;
        const rebalancingHtml = initialTarget !== 0
            ? `<div class="text-xs text-slate-500 font-normal">dont rééquilibrage: ${formatCurrency(initialTarget)}</div>`
            : '';

        html += `
            <tr class="border-b border-slate-200">
                <td class="p-2 font-bold">
                    <details>
                        <summary class="cursor-pointer">${getRepartitionLabel(potName)}</summary>
                        ${potHasDetails ? `
                        <div class="pl-4 mt-2">
                            <table class="w-full text-xs">
                                <thead class="text-slate-400">
                                    <tr>
                                        <th class="pb-1 font-medium text-left">Compte</th>
                                        <th class="pb-1 font-medium text-right">Réel</th>
                                        <th class="pb-1 font-medium text-right">Cible</th>
                                        <th class="pb-1 font-medium text-right">Écart</th>
                                    </tr>
                                </thead>
                                <tbody>
                                ${accountDetails[potName].map(acc => `
                                    <tr class="border-t border-slate-100">
                                        <td class="py-1">${acc.name}</td>
                                        <td class="py-1 text-right">${formatCurrency(acc.actual)}</td>
                                        <td class="py-1 text-right text-slate-500">${formatCurrency(acc.target)}</td>
                                        <td class="py-1 text-right font-medium ${acc.delta >= 0 ? 'text-green-500' : 'text-red-500'}">${formatCurrency(acc.delta)}</td>
                                    </tr>
                                `).join('')}
                                </tbody>
                            </table>
                        </div>
                        ` : ''}
                    </details>
                </td>
                <td class="p-2 text-right">${formatCurrency(potActual[potName])}</td>
                <td class="p-2 text-right">${formatCurrency(finalTarget)}${rebalancingHtml}</td>
                <td class="p-2 text-right font-bold ${potDeltas[potName] >= 0 ? 'text-green-600' : 'text-red-600'}">${formatCurrency(potDeltas[potName])}</td>
            </tr>
        `;
    });

    html += `</tbody></table></div>`;

    // --- Recommended Transfers (identical to original) ---
    let sources = Object.entries(potDeltas).filter(([_, delta]) => delta > 0.01).map(([name, amount]) => ({ name, amount }));
    let sinks = Object.entries(potDeltas).filter(([_, delta]) => delta < -0.01).map(([name, amount]) => ({ name, amount: -amount }));
    const transfers = [];
    while (sinks.length > 0 && sources.length > 0) {
        const sink = sinks[0];
        const source = sources[0];
        const amount = Math.min(sink.amount, source.amount);
        if (amount > 0.01) transfers.push({ from: source.name, to: sink.name, amount: roundToCent(amount) });
        sink.amount -= amount;
        source.amount -= amount;
        if (sink.amount < 0.01) sinks.shift();
        if (source.amount < 0.01) sources.shift();
    }

    html += `
        <div class="mt-6">
            <h4 class="font-bold text-slate-700">Virements de rattrapage recommandés :</h4>
            ${transfers.length === 0 ? '<p class="text-slate-500 mt-2">Aucun virement nécessaire.</p>'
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

const renderTotalBalanceChart = (labels, totalBalance, monthlyFlows) => {
    const canvas = document.getElementById('total-balance-chart');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (charts.totalBalance) charts.totalBalance.destroy();
    charts.totalBalance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [
                { type: 'line', label: 'Solde Total', data: totalBalance, borderColor: '#0284c7', backgroundColor: 'transparent', yAxisID: 'y' },
                { label: 'Revenus', data: monthlyFlows.income, backgroundColor: COLORS.REVENUS, yAxisID: 'y1' },
                { label: 'Sorties', data: monthlyFlows.outflows, backgroundColor: COLORS.DEFAULT_EXPENSE, yAxisID: 'y1' }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: { type: 'linear', display: true, position: 'left', title: { display: true, text: 'Solde Total' } },
                y1: { type: 'linear', display: true, position: 'right', grid: { drawOnChartArea: false }, title: { display: true, text: 'Flux Mensuels' } }
            },
            plugins: { legend: { position: 'bottom' }, tooltip: { mode: 'index', intersect: false } }
        }
    });
};

const renderAccountEvolutionChart = (labels, accountEvolution) => {
    const canvas = document.getElementById('account-evolution-chart');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (charts.accountEvolution) charts.accountEvolution.destroy();
    const accountColors = ['#0284c7', '#f59e0b', '#4d7c0f', '#dc2626', '#9333ea'];
    charts.accountEvolution = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: Object.keys(accountEvolution).map((accountName, index) => ({
                label: accountName,
                data: accountEvolution[accountName],
                borderColor: accountColors[index % accountColors.length],
                fill: false,
            }))
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: { y: { title: { display: true, text: 'Solde du Compte' } } },
            plugins: { legend: { position: 'bottom' }, tooltip: { mode: 'index', intersect: false } }
        }
    });
};
// #endregion


// #region Config
const renderConfig = () => {
    const p1Input = document.getElementById('person1-name');
    const p2Input = document.getElementById('person2-name');
    if (p1Input) p1Input.value = state.planning.config.people[0];
    if (p2Input) p2Input.value = state.planning.config.people[1];

    const accountsContainer = document.getElementById('config-accounts-container');
    if (accountsContainer) {
        accountsContainer.innerHTML = '';
        state.planning.config.accounts.forEach((acc, index) => {
            const isUsed = isAccountUsed(acc.name);
            const div = document.createElement('div');
            div.className = 'flex items-center space-x-2';
            div.innerHTML = `
                <input type="text" value="${acc.name}" data-index="${index}" class="config-account-name w-1/2 p-1 border rounded-lg">
                <select data-index="${index}" class="config-account-repartition w-1/2 p-1 border rounded-lg" ${isUsed ? 'disabled' : ''}>
                    ${getRepartitionOptionsHTML(acc.repartition)}
                </select>
                <button data-account-name="${acc.name}" class="delete-account-btn text-red-400 hover:text-red-600 text-lg font-bold">&times;</button>
            `;
            accountsContainer.appendChild(div);
        });
    }

    const categoriesContainer = document.getElementById('config-categories-container');
    if (categoriesContainer) {
        categoriesContainer.innerHTML = '';
        state.planning.config.categories.forEach((cat, index) => {
            const isUsed = isCategoryUsed(cat.name);
            const div = document.createElement('div');
            div.className = 'p-3 border rounded-lg';
            div.innerHTML = `
                <div class="grid grid-cols-2 gap-2 items-center">
                    <div class="flex items-center">
                        <input type="text" value="${cat.name}" data-index="${index}" class="config-category-name p-1 border rounded-lg font-semibold w-full">
                        <button data-category-name="${cat.name}" class="delete-category-btn text-red-400 hover:text-red-600 text-lg font-bold ml-2">&times;</button>
                    </div>
                    <select data-index="${index}" class="config-category-type p-1 border rounded-lg" ${isUsed ? 'disabled' : ''}>
                        ${state.planning.config.types.map(t => `<option value="${t}" ${t === cat.type ? 'selected' : ''}>${t}</option>`).join('')}
                    </select>
                </div>
                <div class="mt-2 pl-2 border-l-2 border-slate-200 space-y-1" data-cat-index="${index}">
                    ${sortSubcategories(cat.subcategories).map((sc, scIndex) => {
                        const isAutres = sc === '(Autres)';
                        return `
                        <div class="flex items-center justify-between">
                            <input type="text" value="${sc}" data-subcat-index="${scIndex}" class="config-subcategory-name p-1 border-transparent hover:border-slate-200 rounded-lg w-full" ${isAutres ? 'disabled' : ''}>
                            <button class="delete-subcategory-btn text-red-400 hover:text-red-600 text-lg font-bold" ${isAutres ? 'disabled' : ''}>&times;</button>
                        </div>
                    `}).join('')}
                     <input type="text" placeholder="+ Ajouter sous-catégorie" data-cat-index="${index}" class="add-subcategory-input w-full p-1 text-sm text-slate-500">
                </div>
            `;
            categoriesContainer.appendChild(div);
        });
    }
};
// #endregion
// #region Modals & Forms
const populateFormDropdowns = (formIdPrefix) => {
    const categorySelect = document.getElementById(`${formIdPrefix}-category`);
    const subcategorySelect = document.getElementById(`${formIdPrefix}-subcategory`);
    const fromAccountSelect = document.getElementById(`${formIdPrefix}-from-account`);
    const toAccountSelect = document.getElementById(`${formIdPrefix}-to-account`);
    const authorSelect = document.getElementById(`${formIdPrefix}-author`);
    const repartitionSelect = document.getElementById(`${formIdPrefix}-repartition`);
    const authorContainer = document.getElementById(`${formIdPrefix}-author-container`);
    const repartitionContainer = document.getElementById(`${formIdPrefix}-repartition-container`);

    if (!categorySelect) return;

    const currentCategory = categorySelect.value;
    const availableCategories = state.planning.config.categories.filter(c => c.type !== 'Virement');
    categorySelect.innerHTML = availableCategories.map(c => `<option value="${c.name}" ${c.name === currentCategory ? 'selected' : ''}>${c.name}</option>`).join('');

    const accountOptions = state.planning.config.accounts.map(a => `<option value="${a.name}">${a.name}</option>`).join('');
    fromAccountSelect.innerHTML = accountOptions;
    toAccountSelect.innerHTML = accountOptions;
    authorSelect.innerHTML = state.planning.config.people.map(p => `<option value="${p}">${p}</option>`).join('');

    const updateSubcategoriesAndFields = () => {
        const selectedCategoryName = categorySelect.value;
        const category = state.planning.config.categories.find(c => c.name === selectedCategoryName);
        subcategorySelect.innerHTML = category ? sortSubcategories(category.subcategories).map(sc => `<option value="${sc}">${sc}</option>`).join('') : '';
        if (category) {
            const isRevenue = category.type === 'Revenus';
            fromAccountSelect.disabled = isRevenue;
            toAccountSelect.disabled = !isRevenue;
            authorContainer.style.display = 'block';
            repartitionContainer.style.display = 'block';
            if (isRevenue) {
                fromAccountSelect.innerHTML = `<option>Externe</option>`;
                fromAccountSelect.value = 'Externe';
                toAccountSelect.innerHTML = accountOptions;
            } else {
                toAccountSelect.innerHTML = `<option>Externe</option>`;
                toAccountSelect.value = 'Externe';
                fromAccountSelect.innerHTML = accountOptions;
            }
            if (!isRevenue) {
                const fromAccountName = fromAccountSelect.value;
                const fromAccountConfig = state.planning.config.accounts.find(a => a.name === fromAccountName);
                if (fromAccountConfig) {
                    repartitionSelect.innerHTML = getRepartitionOptionsHTML(fromAccountConfig.repartition);
                }
            } else {
                 repartitionSelect.innerHTML = getRepartitionOptionsHTML(repartitionSelect.value, isRevenue);
            }
        }
    };

    const handleFromAccountChange = () => {
        const selectedAccountName = fromAccountSelect.value;
        const account = state.planning.config.accounts.find(a => a.name === selectedAccountName);
        const category = state.planning.config.categories.find(c => c.name === categorySelect.value);
        if (account && category && category.type !== 'Revenus') {
            repartitionSelect.value = account.repartition;
        }
    };

    categorySelect.addEventListener('change', updateSubcategoriesAndFields);
    fromAccountSelect.addEventListener('change', handleFromAccountChange);
    updateSubcategoriesAndFields();
};

const openTransactionModal = (transactionId) => {
    const modal = document.getElementById('edit-transaction-modal');
    if (!modal) return;
    const form = document.getElementById('edit-transaction-form');
    form.reset();
    const transaction = transactionId ? state.planning.transactions.find(t => t.id === transactionId) : null;
    document.querySelector('#edit-transaction-modal h2').textContent = transaction ? 'Éditer la Transaction' : 'Ajouter une Opération';
    document.getElementById('delete-transaction-btn').style.display = transaction ? 'block' : 'none';
    document.getElementById('edit-trans-id').value = transaction ? transaction.id : '';
    populateFormDropdowns('edit-trans');
    if (transaction) {
        document.getElementById('edit-trans-date').value = transaction.date;
        document.getElementById('edit-trans-desc').value = transaction.description;
        document.getElementById('edit-trans-amount').value = transaction.amount;
        document.getElementById('edit-trans-category').value = transaction.category;
        document.getElementById('edit-trans-category').dispatchEvent(new Event('change'));
        document.getElementById('edit-trans-subcategory').value = transaction.subcategory;
        document.getElementById('edit-trans-from-account').value = transaction.fromAccount;
        document.getElementById('edit-trans-to-account').value = transaction.toAccount;
        document.getElementById('edit-trans-author').value = transaction.author;
        document.getElementById('edit-trans-repartition').value = transaction.repartition;
    } else {
        document.getElementById('edit-trans-date').valueAsDate = new Date();
        document.getElementById('edit-trans-category').dispatchEvent(new Event('change'));
    }
    modal.classList.remove('hidden');
};

const closeEditTransactionModal = () => {
    const modal = document.getElementById('edit-transaction-modal');
    if (modal) modal.classList.add('hidden');
};

const openTransferModal = (transferId) => {
    const modal = document.getElementById('edit-transfer-modal');
    if (!modal) return;
    const form = document.getElementById('edit-transfer-form');
    form.reset();
    const transfer = transferId ? state.planning.transactions.find(t => t.id === transferId) : null;
    document.querySelector('#edit-transfer-modal h2').textContent = transfer ? 'Éditer le Virement' : 'Ajouter un Virement';
    document.getElementById('delete-transfer-btn').style.display = transfer ? 'block' : 'none';
    document.getElementById('edit-transfer-id').value = transfer ? transfer.id : '';

    const fromSelect = document.getElementById('edit-transfer-from-account');
    const toSelect = document.getElementById('edit-transfer-to-account');
    const authorSelect = document.getElementById('edit-transfer-author');
    const categorySelect = document.getElementById('edit-transfer-category');
    const subcategorySelect = document.getElementById('edit-transfer-subcategory');

    const accountOptions = state.planning.config.accounts.map(a => `<option value="${a.name}">${a.name}</option>`).join('');
    fromSelect.innerHTML = accountOptions;
    toSelect.innerHTML = accountOptions;
    authorSelect.innerHTML = state.planning.config.people.map(p => `<option value="${p}">${p}</option>`).join('');

    const transferCategories = state.planning.config.categories.filter(c => c.type === 'Virement');
    categorySelect.innerHTML = transferCategories.map(c => `<option value="${c.name}">${c.name}</option>`).join('');

    const updateSubcategories = () => {
        const cat = transferCategories.find(c => c.name === categorySelect.value);
        subcategorySelect.innerHTML = cat ? cat.subcategories.map(sc => `<option value="${sc}">${sc}</option>`).join('') : '';
        handleSubcategoryChange();
    };
    const handleSubcategoryChange = () => {
        if (subcategorySelect.value === '(Rééquilibrage)') {
            fromSelect.innerHTML = `<option value="Externe">Externe</option>`;
            fromSelect.value = 'Externe';
            fromSelect.disabled = true;
        } else {
            fromSelect.innerHTML = accountOptions;
            fromSelect.disabled = false;
        }
    };

    categorySelect.addEventListener('change', updateSubcategories);
    subcategorySelect.addEventListener('change', handleSubcategoryChange);

    if (transfer) {
        document.getElementById('edit-transfer-date').value = transfer.date;
        document.getElementById('edit-transfer-desc').value = transfer.description;
        document.getElementById('edit-transfer-amount').value = transfer.amount;
        fromSelect.value = transfer.fromAccount;
        toSelect.value = transfer.toAccount;
        authorSelect.value = transfer.author;
        categorySelect.value = transfer.category;
        updateSubcategories();
        subcategorySelect.value = transfer.subcategory;
        handleSubcategoryChange();
    } else {
        document.getElementById('edit-transfer-date').valueAsDate = new Date();
        updateSubcategories();
    }
    modal.classList.remove('hidden');
};

const closeEditTransferModal = () => {
    const modal = document.getElementById('edit-transfer-modal');
    if (modal) modal.classList.add('hidden');
};

document.getElementById('close-edit-transaction-modal-btn')?.addEventListener('click', closeEditTransactionModal);
document.getElementById('close-edit-transfer-modal-btn')?.addEventListener('click', closeEditTransferModal);

// #endregion
