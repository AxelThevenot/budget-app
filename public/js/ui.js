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
    renderDashboard();
    renderTransactions(month);
    renderPlanning(month);
    renderAccountsView();
    renderConfig();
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
const renderDashboard = () => {
    const isAnnual = state.dashboardPeriod === 'annual';
    document.getElementById('month-navigator-dashboard').style.visibility = isAnnual ? 'hidden' : 'visible';

    renderDashboardFilters();

    const { filteredTransactions, budgetItems } = getFilteredDashboardData();

    renderDashboardSummaryCards(filteredTransactions);
    renderHierarchicalRemainingView(document.getElementById('expense-analysis-container'), budgetItems, filteredTransactions);
    renderUnifiedDashboardCharts(filteredTransactions, budgetItems);
};

const getFilteredDashboardData = () => {
    const isAnnual = state.dashboardPeriod === 'annual';
    const transactions = isAnnual ? state.transactions : state.transactions.filter(t => getMonthYear(new Date(t.date)) === state.currentMonth);
    const budgetItems = isAnnual ? Object.values(state.budgets).flat() : state.budgets[state.currentMonth] || [];

    const { person, accounts } = state.dashboardFilters;

    const accountFiltered = accounts.length > 0
        ? transactions.filter(t => accounts.includes(t.fromAccount) || accounts.includes(t.toAccount))
        : transactions;

    if (person === 'all') {
        return { filteredTransactions: accountFiltered, budgetItems };
    }

    const personName = person === 'p1' ? state.config.people[0] : state.config.people[1];

    const incomeP1 = transactions.filter(t => t.author === state.config.people[0] && state.config.categories.find(c => c.name === t.category)?.type === 'Revenus').reduce((sum, t) => sum + t.amount, 0);
    const incomeP2 = transactions.filter(t => t.author === state.config.people[1] && state.config.categories.find(c => c.name === t.category)?.type === 'Revenus').reduce((sum, t) => sum + t.amount, 0);
    const totalIncome = incomeP1 + incomeP2;

    const prorataP1 = totalIncome > 0 ? incomeP1 / totalIncome : 0.5;
    const prorataP2 = totalIncome > 0 ? incomeP2 / totalIncome : 0.5;
    const personProrata = person === 'p1' ? prorataP1 : prorataP2;

    const personFiltered = accountFiltered.flatMap(t => {
        const catInfo = state.config.categories.find(c => c.name === t.category);
        if (!catInfo) {
            return []
        };

        if (catInfo.type === 'Revenus') {
            return t.author === personName ? [t] : [];
        }

        if (catInfo.type === 'Virement') {
            const fromAccountIsPersonal = state.config.accounts.find(a => a.name === t.fromAccount)?.repartition.includes(person === 'p1' ? 'Personne 1' : 'Personne 2');
            const toAccountIsPersonal = state.config.accounts.find(a => a.name === t.toAccount)?.repartition.includes(person === 'p1' ? 'Personne 1' : 'Personne 2');
            if (fromAccountIsPersonal || toAccountIsPersonal) {
                return [t];
            }
            return [];
        }

        const rep = t.repartition;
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

    const totalIncome = transactions.filter(t => getCatType(t) === 'Revenus').reduce((s, t) => s + t.amount, 0);
    const totalExpenses = transactions.filter(t => ['Frais Fixes', 'Dépenses Variables', 'Crédits / Dettes'].includes(getCatType(t))).reduce((s, t) => s + t.amount, 0);
    const plannedSavings = transactions.filter(t => getCatType(t) === 'Epargne & Investissement').reduce((s, t) => s + t.amount, 0);

    const remainder = totalIncome - totalExpenses - plannedSavings;
    const totalSaved = plannedSavings + remainder;
    const savingsRate = totalIncome > 0 ? (totalSaved / totalIncome) * 100 : 0;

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
            <h3 class="text-lg font-semibold text-slate-500">Épargne Totale</h3>
            <p class="text-2xl font-bold" style="color: ${COLORS.EPARGNE};">${formatCurrency(totalSaved)}</p>
            <p class="text-xs text-slate-400 mt-1">${formatCurrency(plannedSavings)} placés + ${formatCurrency(remainder)} restants</p>
        </div>
        <div class="card text-center">
            <h3 class="text-lg font-semibold text-slate-500">Taux d'épargne</h3>
            <p class="text-2xl font-bold" style="color: ${COLORS.CREDITS};">${savingsRate.toFixed(1)}%</p>
        </div>
    `;
};

const renderDashboardIncomeDetails = (container, transactions) => {
    if (!container) return;
    const incomeTransactions = transactions.filter(t => state.config.categories.find(c => c.name === t.category)?.type === 'Revenus');

    if (incomeTransactions.length === 0) {
        container.innerHTML = `<p class="text-center text-slate-400">Aucun revenu pour cette sélection.</p>`;
        return;
    }

    let incomeByAuthor = {};
    incomeTransactions.forEach(t => {
        if (!incomeByAuthor[t.author]) {
            incomeByAuthor[t.author] = 0;
        }
        incomeByAuthor[t.author] += t.amount;
    });

    container.innerHTML = `
        <div class="space-y-2">
            ${Object.entries(incomeByAuthor).map(([author, amount]) => `
                <div class="flex justify-between items-center text-lg">
                    <span class="font-semibold">${author}</span>
                    <span class="font-bold" style="color: ${COLORS.REVENUS};">${formatCurrency(amount)}</span>
                </div>
            `).join('')}
        </div>
    `;
};

// #endregion

// #region Transactions
const renderTransactions = (month) => {
    const tbody = document.getElementById('transactions-table-body');
    if (!tbody) return;
    tbody.innerHTML = '';

    // Get all transactions for the month, including transfers
    state.transactions
        .filter(t => getMonthYear(new Date(t.date)) === month)
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .forEach(t => {
            const row = document.createElement('tr');
            const catInfo = state.config.categories.find(c => c.name === t.category);
            const type = catInfo ? catInfo.type : 'Virement'; // Default to Virement if not found

            // New Coloring Rule: Only color Revenues and Virements
            let amountColor = 'text-slate-800';
            if (type === 'Revenus') {
                amountColor = `text-[${COLORS.REVENUS}]`;
            } else if (type === 'Virement') { // Corrected from 'Virements Internes'
                amountColor = `text-[${COLORS.VIREMENT}]`;
            }

            // New "Flux" Column Logic
            const fromAccountHTML = t.fromAccount === 'Externe' ? `<span class="text-slate-500">${t.fromAccount}</span>` : `<strong>${t.fromAccount}</strong>`;
            const toAccountHTML = t.toAccount === 'Externe' ? `<span class="text-slate-500">${t.toAccount}</span>` : `<strong>${t.toAccount}</strong>`;
            const fluxHTML = `${fromAccountHTML} <span class="text-sky-600 font-sans">→</span> ${toAccountHTML}`;

            // New "Imputation" Column Logic
            const repartitionTag = t.category !== 'Virements Internes' 
                ? `<span class="ml-2 px-2 py-1 text-xs font-semibold rounded-full bg-slate-200 text-slate-700">${getRepartitionLabel(t.repartition)}</span>`
                : '';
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
// #endregion

// #region Planning
const renderPlanning = (month) => {
    const container = document.getElementById('planning-container');
    if (!container) return;

    const budgetItems = state.budgets[month];
    const isLocked = state.planningLocked[month] ?? true;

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
    }

    state.config.types.filter(type => type !== 'Virement').forEach(type => {
        const typeColorClass = `text-lime-700`;

        let allCategoriesHtmlForType = '';
        let totalTypeBudgeted = 0;
        let hasContentForType = false;

        const categoriesForType = state.config.categories.filter(c => c.type === type);
        if (categoriesForType.length === 0) return;

        categoriesForType.forEach(cat => {
            const itemsForCategory = budgetItems.filter(item => cat.subcategories.includes(item.subcategory));
            const budgetedSubcategories = new Set(itemsForCategory.map(item => item.subcategory));
            const catTotalBudgeted = itemsForCategory.reduce((sum, item) => sum + item.amount, 0);

            if (itemsForCategory.length > 0 || !isLocked) {
                 hasContentForType = true;
                 totalTypeBudgeted += catTotalBudgeted;

                let categoryTableHtml = `<div class="mb-4">
                    <h4 class="font-semibold text-lime-700 mb-1">${cat.name}</h4>
                    <table class="w-full text-sm">
                        ${!isLocked ? `<thead><tr class="text-left text-slate-500">
                            <th class="p-2 font-medium w-2/5">Description</th><th class="p-2 font-medium">Sous-catégorie</th>
                            <th class="p-2 font-medium">Répartition</th><th class="p-2 font-medium text-right">Budget</th>
                        </tr></thead>` : ''}
                        <tbody>`;

                itemsForCategory.forEach(item => {
                    const isRevenue = type === 'Revenus';
                    categoryTableHtml += `<tr class="border-b border-slate-100 group" data-id="${item.id}">
                        <td class="p-2"><input type="text" class="w-full p-1 border rounded-md budget-item-desc" value="${item.description}" placeholder="Description (optionnel)" ${isLocked ? 'disabled' : ''}></td>
                        <td class="p-2"><select class="w-full p-1 border rounded-md bg-slate-50 budget-item-subcategory" ${isLocked ? 'disabled' : ''}>${cat.subcategories.map(sc => `<option value="${sc}" ${sc === item.subcategory ? 'selected' : ''}>${sc}</option>`).join('')}</select></td>
                        <td class="p-2"><select class="w-full p-1 border rounded-md bg-slate-50 budget-item-repartition" ${isLocked ? 'disabled' : ''}>${getRepartitionOptionsHTML(item.repartition, isRevenue)}</select></td>
                        <td class="p-2 relative">
                            <input type="number" step="0.01" class="w-full p-1 border rounded-md text-right budget-item-amount" value="${item.amount}" ${isLocked ? 'disabled' : ''}>
                            ${isLocked ? '' : '<button class="delete-budget-item absolute -right-2 top-1 text-red-400 hover:text-red-600 text-lg font-bold opacity-0 group-hover:opacity-100 transition-opacity">&times;</button>'}
                        </td></tr>`;
                });

                if (!isLocked) {
                    cat.subcategories.forEach(sc => {
                        if (!budgetedSubcategories.has(sc)) {
                            categoryTableHtml += `<tr class="add-unbudgeted-item cursor-pointer hover:bg-lime-50/50" data-category="${cat.name}" data-subcategory="${sc}">
                                                    <td class="p-2" colspan="4">
                                                        <span class="unbudgeted-text">Non budgétisé:</span>
                                                        <span class="category-name-text ml-2">${sc}</span>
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
        return `Personnel (${state.config.people[0]})`;
    }
    if (repString === 'Personnel P2') {
        return `Personnel (${state.config.people[1]})`;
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
    const budgetItems = state.budgets[month] || [];
    const p1Name = state.config.people[0];
    const p2Name = state.config.people[1];

    let totalIncome = 0;
    let totalExpenses = 0;
    let p1PlannedIncome = 0;
    let p2PlannedIncome = 0;
    let p1ShareOfExpenses = 0;
    let p2ShareOfExpenses = 0;

    // First pass: calculate total planned income for each person to determine prorata
    budgetItems.forEach(item => {
        const amount = parseFloat(item.amount || 0);
        const category = state.config.categories.find(c => c.subcategories.includes(item.subcategory));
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
         const category = state.config.categories.find(c => c.subcategories.includes(item.subcategory));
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
    const budgetItems = state.budgets[month] || [];

    let p1PlannedIncome = 0;
    let p2PlannedIncome = 0;
    let fundingNeeded = { EGAL: 0, PRORATA: 0 };

    // First pass: Calculate prorata based on planned income
    budgetItems.forEach(item => {
        const category = state.config.categories.find(c => c.subcategories.includes(item.subcategory));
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
        const category = state.config.categories.find(c => c.subcategories.includes(item.subcategory));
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

// #region Accounts
const renderAccountsView = () => {
    // This view now renders both the transfers table and the rebalancing part.
    renderTransfersTable();
    renderAnnualRebalancing(state.transactions);
};

const renderTransfersTable = () => {
    const tbody = document.getElementById('transfers-table-body');
    if (!tbody) return;
    tbody.innerHTML = '';

    // Get all transfer transactions
    state.transactions
        .filter(t => {
            const catInfo = state.config.categories.find(c => c.name === t.category);
            return catInfo && catInfo.type === 'Virement';
        })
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

    const accountOptions = state.config.accounts.map(a => `<option value="${a.name}">${a.name}</option>`).join('');
    fromSelect.innerHTML = accountOptions;
    toSelect.innerHTML = accountOptions;

    authorSelect.innerHTML = state.config.people.map(p => `<option value="${p}">${p}</option>`).join('');
};

const calculateActualAccountBalances = (transactions) => {
    const balances = {};
    state.config.accounts.forEach(acc => { balances[acc.name] = 0; });

    transactions.forEach(t => {
        if (balances[t.fromAccount] !== undefined) balances[t.fromAccount] -= t.amount;
        if (balances[t.toAccount] !== undefined) balances[t.toAccount] += t.amount;
    });
    return balances;
};

const renderAnnualRebalancing = (transactions) => {
    const container = document.getElementById('annual-rebalancing-container');
    if (!container) return;
    const p1Name = state.config.people[0];
    const p2Name = state.config.people[1];

    // Step 1: Calculate theoretical net worth for each person
    let totalRealIncome = { p1: 0, p2: 0 };
    transactions.filter(t => state.config.categories.find(c => c.name === t.category)?.type === 'Revenus').forEach(t => {
        if (t.author === p1Name) totalRealIncome.p1 += t.amount;
        if (t.author === p2Name) totalRealIncome.p2 += t.amount;
    });

    const totalIncomeOverall = totalRealIncome.p1 + totalRealIncome.p2;
    const prorataP1 = totalIncomeOverall > 0 ? totalRealIncome.p1 / totalIncomeOverall : 0.5;
    const prorataP2 = 1 - prorataP1;

    let totalRealShare = { p1: 0, p2: 0 };
    transactions.filter(t => !['Revenus', 'Virement'].includes(state.config.categories.find(c => c.name === t.category)?.type)).forEach(t => {
        const rep = t.repartition;
        const amount = t.amount;
        if (rep === `Personnel (${p1Name})`) totalRealShare.p1 += amount;
        else if (rep === `Personnel (${p2Name})`) totalRealShare.p2 += amount;
        else if (rep === 'EGAL') { totalRealShare.p1 += amount / 2; totalRealShare.p2 += amount / 2; }
        else if (rep === 'PRORATA') { totalRealShare.p1 += amount * prorataP1; totalRealShare.p2 += amount * prorataP2; }
    });

    const netWorth = { p1: roundToCent(totalRealIncome.p1 - totalRealShare.p1), p2: roundToCent(totalRealIncome.p2 - totalRealShare.p2) };

    // Step 2 & 3: Define pot targets and calculate actual pot balances
    const potTarget = {
        [`Personnel (${p1Name})`]: netWorth.p1,
        [`Personnel (${p2Name})`]: netWorth.p2,
        'EGAL': 0,
        'PRORATA': 0
    };

    const actualAccountBalances = calculateActualAccountBalances(transactions);
    const potActual = { [`Personnel (${p1Name})`]: 0, [`Personnel (${p2Name})`]: 0, 'EGAL': 0, 'PRORATA': 0 };

    state.config.accounts.forEach(acc => {
        const balance = actualAccountBalances[acc.name] || 0;
        if (potActual[acc.repartition] !== undefined) {
            potActual[acc.repartition] += balance;
        }
    });

    // Step 4: Calculate deltas for each pot
    const potDeltas = {};
    Object.keys(potActual).forEach(potName => {
        potDeltas[potName] = roundToCent(potActual[potName] - (potTarget[potName] || 0));
    });

    // Step 5: Generate rebalancing transfers
    let sources = Object.entries(potDeltas).filter(([_, delta]) => delta > 0.01).map(([name, amount]) => ({ name, amount }));
    let sinks = Object.entries(potDeltas).filter(([_, delta]) => delta < -0.01).map(([name, amount]) => ({ name, amount: -amount }));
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

    // Rendering logic
    let html = `
        <div class="overflow-x-auto">
            <table class="w-full text-sm text-left">
                <thead class="text-xs text-slate-500 uppercase bg-slate-50">
                    <tr>
                        <th class="p-2 font-semibold">Pot de Répartition</th>
                        <th class="p-2 font-semibold text-right">Solde Réel Agrégé</th>
                        <th class="p-2 font-semibold text-right">Solde Cible</th>
                        <th class="p-2 font-semibold text-right">Différence</th>
                    </tr>
                </thead>
                <tbody>
                    ${Object.keys(potActual).map(potName => `
                        <tr class="border-b border-slate-100">
                            <td class="p-2 font-bold">${getRepartitionLabel(potName)}</td>
                            <td class="p-2 text-right">${formatCurrency(potActual[potName])}</td>
                            <td class="p-2 text-right">${formatCurrency(potTarget[potName])}</td>
                            <td class="p-2 text-right font-bold ${potDeltas[potName] >= 0 ? 'text-green-600' : 'text-red-600'}">${formatCurrency(potDeltas[potName])}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
        <div class="mt-6">
            <h4 class="font-bold text-slate-700">Virements de rééquilibrage recommandés :</h4>
            ${transfers.length === 0 ? '<p class="text-slate-500 mt-2">Aucun virement nécessaire, les pots sont bien équilibrés.</p>'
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
                <button data-account-name="${acc.name}" class="delete-account-btn text-red-400 hover:text-red-600 text-lg font-bold">&times;</button>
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
                    <div class="flex items-center">
                        <input type="text" value="${cat.name}" data-index="${index}" class="config-category-name p-1 border rounded-lg font-semibold w-full">
                        <button data-category-name="${cat.name}" class="delete-category-btn text-red-400 hover:text-red-600 text-lg font-bold ml-2">&times;</button>
                    </div>
                    <select data-index="${index}" class="config-category-type p-1 border rounded-lg">
                        ${state.config.types.map(t => `<option value="${t}" ${t === cat.type ? 'selected' : ''}>${t}</option>`).join('')}
                    </select>
                </div>
                <div class="mt-2 pl-2 border-l-2 border-slate-200 space-y-1" data-cat-index="${index}">
                    ${cat.subcategories.map((sc, scIndex) => {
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
    // Now includes all categories
    categorySelect.innerHTML = state.config.categories.map(c => `<option value="${c.name}" ${c.name === currentCategory ? 'selected' : ''}>${c.name}</option>`).join('');

    const accountOptions = state.config.accounts.map(a => `<option value="${a.name}">${a.name}</option>`).join('');
    fromAccountSelect.innerHTML = accountOptions;
    toAccountSelect.innerHTML = accountOptions;

    authorSelect.innerHTML = state.config.people.map(p => `<option value="${p}">${p}</option>`).join('');

    const updateSubcategoriesAndFields = () => {
        const selectedCategoryName = categorySelect.value;
        const category = state.config.categories.find(c => c.name === selectedCategoryName);
        subcategorySelect.innerHTML = category ? category.subcategories.map(sc => `<option value="${sc}">${sc}</option>`).join('') : '';

        if (category) {
            const isRevenue = category.type === 'Revenus';
            const isTransfer = category.type === 'Virements Internes';

            // Handle field visibility and state
            fromAccountSelect.disabled = isRevenue;
            toAccountSelect.disabled = !isRevenue && !isTransfer;
            authorContainer.style.display = isTransfer ? 'none' : 'block';
            repartitionContainer.style.display = isTransfer ? 'none' : 'block';

            // Set account options based on type
            if (isRevenue) {
                fromAccountSelect.innerHTML = `<option>Externe</option>`;
                fromAccountSelect.value = 'Externe';
                toAccountSelect.innerHTML = accountOptions;
            } else if (isTransfer) {
                fromAccountSelect.innerHTML = accountOptions;
                toAccountSelect.innerHTML = accountOptions;
            } else { // Standard expense
                toAccountSelect.innerHTML = `<option>Externe</option>`;
                toAccountSelect.value = 'Externe';
                fromAccountSelect.innerHTML = accountOptions;
            }
            
            // Pre-fill repartition based on selected fromAccount for expenses
            if (!isRevenue && !isTransfer) {
                const fromAccountName = fromAccountSelect.value;
                const fromAccountConfig = state.config.accounts.find(a => a.name === fromAccountName);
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
        const account = state.config.accounts.find(a => a.name === selectedAccountName);
        const category = state.config.categories.find(c => c.name === categorySelect.value);
        if (account && category && category.type !== 'Revenus' && category.type !== 'Virements Internes') {
            repartitionSelect.value = account.repartition;
        }
    };

    categorySelect.addEventListener('change', updateSubcategoriesAndFields);
    fromAccountSelect.addEventListener('change', handleFromAccountChange);
    
    updateSubcategoriesAndFields();
};

const openEditTransactionModal = (transactionId) => {
    const modal = document.getElementById('edit-transaction-modal');
    if (!modal) return;
    const transaction = state.transactions.find(t => t.id === transactionId);
    if (!transaction) return;

    // Populate original form
    document.getElementById('edit-trans-id').value = transaction.id;
    document.getElementById('edit-trans-date').value = transaction.date;
    document.getElementById('edit-trans-desc').value = transaction.description;
    document.getElementById('edit-trans-amount').value = transaction.amount;
    populateFormDropdowns('edit-trans');
    document.getElementById('edit-trans-category').value = transaction.category;
    document.getElementById('edit-trans-category').dispatchEvent(new Event('change'));
    document.getElementById('edit-trans-subcategory').value = transaction.subcategory;
    document.getElementById('edit-trans-from-account').value = transaction.fromAccount;
    document.getElementById('edit-trans-to-account').value = transaction.toAccount;
    document.getElementById('edit-trans-author').value = transaction.author;
    document.getElementById('edit-trans-repartition').value = transaction.repartition;

    // Populate alternative form
    document.getElementById('edit-trans-id-alt').value = transaction.id;
    document.getElementById('edit-trans-date-alt').value = transaction.date;
    document.getElementById('edit-trans-desc-alt').value = transaction.description;
    document.getElementById('edit-trans-amount-alt').value = transaction.amount;
    populateFormDropdowns('edit-trans-alt');
    document.getElementById('edit-trans-category-alt').value = transaction.category;
    document.getElementById('edit-trans-category-alt').dispatchEvent(new Event('change'));
    document.getElementById('edit-trans-subcategory-alt').value = transaction.subcategory;
    document.getElementById('edit-trans-from-account-alt').value = transaction.fromAccount;
    document.getElementById('edit-trans-to-account-alt').value = transaction.toAccount;
    document.getElementById('edit-trans-author-alt').value = transaction.author;
    document.getElementById('edit-trans-repartition-alt').value = transaction.repartition;


    modal.classList.remove('hidden');
};

const closeEditTransactionModal = () => {
    const modal = document.getElementById('edit-transaction-modal');
    if (modal) modal.classList.add('hidden');
};
// #endregion


// --- Chart Rendering ---
const destroyAllCharts = () => {
    Object.values(charts).forEach(chart => {
        if (chart) chart.destroy();
    });
};

const renderAnnualCharts = (transactions) => {
    // This function is intentionally left empty as per user request.
};

const renderDashboardCharts = (transactions) => {
    // This function is intentionally left empty as per user request.
};

const renderUnifiedDashboardCharts = (transactions, budgetItems) => {
    destroyAllCharts();
    const isAnnual = state.dashboardPeriod === 'annual';

    // Chart Slot 1: Income Details (Monthly) vs. Annual Income Breakdown (Annual)
    const title1 = document.getElementById('chart-title-1');
    const slot1 = document.getElementById('chart-slot-1');
    slot1.innerHTML = ''; // Clear previous content
    if (isAnnual) {
        title1.textContent = 'Répartition des Revenus Annuels';
        const canvas = document.createElement('canvas');
        slot1.appendChild(canvas);
        // renderAnnualIncomeBreakdownChart(canvas.getContext('2d'), transactions);
    } else {
        title1.textContent = 'Détail des Revenus';
        renderDashboardIncomeDetails(slot1, transactions); // This function now appends to the provided slot
    }

    // Chart Slot 2: Outflows by Type
    const title2 = document.getElementById('chart-title-2');
    title2.textContent = isAnnual ? 'Composition des Dépenses Annuelles' : 'Répartition des Sorties par Type';
    // renderOutflowByTypeChart(document.getElementById('chart-canvas-2').getContext('2d'), transactions);


    // Chart Slot 3: Category Breakdown (Monthly) vs. Monthly Flows (Annual)
    const title3 = document.getElementById('chart-title-3');
    const canvas3 = document.getElementById('chart-canvas-3');
    if (isAnnual) {
        title3.textContent = 'Flux Mensuels (Revenus vs Sorties)';
        // renderMonthlyFlowsChart(canvas3.getContext('2d'), transactions);
    } else {
        title3.textContent = 'Dépenses par Catégorie';
        // renderCategorySpendChart(canvas3.getContext('2d'), transactions);
    }

    // Chart Slot 4: Personal Breakdown
    const title4 = document.getElementById('chart-title-4');
    title4.textContent = 'Bilan par Personne';
    // renderPersonalBreakdownChart(document.getElementById('chart-canvas-4').getContext('2d'), transactions, budgetItems);
};
// #endregion
