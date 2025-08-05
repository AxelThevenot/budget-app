/**
 * @file This file centralizes the global state of the application.
 * It serves as the "single source of truth" for all data handled by the application.
 */

// --- State & Configuration ---

let state = {
    planning: {
        name: '',
        description: '',
        year: new Date().getFullYear(),
        members: [],
        config: {
            people: [],
            accounts: [],
            repartitionModes: [],
            types: [],
            categories: []
        },
        transactions: [],
        budgets: {}
    },
    user: {
        email: null,
        role: 'Viewer' // Default role
    },
    currentView: 'dashboard',
    currentMonth: getMonthYear(new Date()),
    dashboardPeriod: 'monthly',
    transactionsViewPeriod: 'monthly',
    planningLocked: {},
    dashboardFilters: {
        person: 'all',
        account: 'all',
        text: '',
        category: 'all',
        repartition: 'all',
    },
    transactionFilters: {
        text: '',
        person: 'all',
        account: 'all',
        category: 'all',
        repartition: 'all',
    },
    dashboardChartState: {
        selectedType: null,
        selectedCategory: null,
    },
};

let charts = {
    personalBreakdown: null,
    interactiveSpend: null,
    totalBalance: null,
    accountEvolution: null,
};

const COLORS = {
    REVENUS: '#4d7c0f',
    EPARGNE: '#2563eb',
    FRAIS_FIXES: '#dc2626',
    DEPENSES_VARIABLES: '#f59e0b',
    CREDITS: '#999999',
    VIREMENT: '#0284c7',
    DEFAULT_EXPENSE: '#f97316',
};

function getMonthYear(date) {
    return date.toLocaleString('fr-FR', { month: 'long', year: 'numeric' }).replace(/^\w/, c => c.toUpperCase());
}
