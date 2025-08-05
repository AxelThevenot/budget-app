/**
 * @file Ce fichier centralise l'état global de l'application et la configuration initiale.
 * Il sert de "source de vérité unique" pour toutes les données manipulées par l'application.
 */

// --- State & Configuration ---

/**
 * @type {object} state - L'objet principal contenant l'état dynamique de l'application.
 * @property {string} currentView - La vue actuellement affichée à l'utilisateur (ex: 'dashboard', 'transactions').
 * @property {string} currentMonth - Le mois sélectionné pour l'affichage des données (ex: "Juillet 2025").
 * @property {string} dashboardPeriod - La période de temps sélectionnée pour le tableau de bord ('monthly' ou 'annual').
 * @property {string} transactionsViewPeriod - La période de temps sélectionnée pour la vue des transactions.
 * @property {object} planningLocked - Un objet qui suit l'état de verrouillage pour chaque mois. (ex: {"Juillet 2025": true}).
 * @property {object} dashboardFilters - Les filtres actuellement appliqués sur le tableau de bord.
 * @property {object} transactionFilters - Les filtres actuellement appliqués sur la vue des transactions.
 * @property {object} dashboardChartState - L'état du graphique interactif du tableau de bord (pour le drilldown).
 * @property {object} config - La configuration de base de l'application (utilisateurs, comptes, catégories).
 * @property {Array<object>} transactions - La liste de toutes les transactions enregistrées.
 * @property {object} budgets - Un objet contenant les budgets pour chaque mois.
 */
let state = {
    currentView: 'dashboard',
    currentMonth: 'Juillet 2025',
    dashboardPeriod: 'monthly', // 'monthly' or 'annual'
    transactionsViewPeriod: 'monthly', // 'monthly' or 'annual'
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
    config: {
        people: ['Spooky', 'Ada'],
        accounts: [
            { name: 'Compte Boursorama Spooky', repartition: 'Personnel P1' },
            { name: 'Compte Société Générale Ada', repartition: 'Personnel P2' },
            { name: 'Compte Commun Boursorama', repartition: 'PRORATA' },
        ],
        repartitionModes: ['PRORATA', 'EGAL', 'Personnel P1', 'Personnel P2'],
        types: ['Revenus', 'Frais Fixes', 'Dépenses Variables', 'Crédits / Dettes', 'Epargne & Investissement', 'Virement'],
        categories: [
            { type: 'Revenus', name: 'Salaires & Primes', subcategories: ['Salaire', 'Primes', 'Revenus Locatifs'] },
            { type: 'Frais Fixes', name: 'Logement', subcategories: ['Loyer / Crédit', 'Charges de copropriété', 'Assurance Habitation', 'Taxe Foncière', 'Taxe Habitation'] },
            { type: 'Frais Fixes', name: 'Énergies & Communications', subcategories: ['Électricité', 'Gaz', 'Eau', 'Internet', 'Abonnements Téléphoniques'] },
            { type: 'Frais Fixes', name: 'Assurances & Mutuelle', subcategories: ['Mutuelle Santé', 'Assurance Auto', 'Assurance Moto'] },
            { type: 'Dépenses Variables', name: 'Quotidien', subcategories: ['Supermarché', 'Boulangerie', 'Marché', 'Produits Ménagers'] },
            { type: 'Dépenses Variables', name: 'Transports', subcategories: ['Essence / Recharge', 'Transports en commun', 'Entretien Véhicule', 'Péages & Parking'] },
            { type: 'Dépenses Variables', name: 'Loisirs & Sorties', subcategories: ['Restaurants & Bars', 'Cinéma & Spectacles', 'Activités Sportives', 'Vacances', 'Hobbies'] },
            { type: 'Dépenses Variables', name: 'Shopping', subcategories: ['Vêtements & Chaussures', 'High-Tech', 'Maison & Déco', 'Cadeaux'] },
            { type: 'Dépenses Variables', name: 'Santé', subcategories: ['Pharmacie', 'Médecin', 'Soins divers'] },
            { type: 'Dépenses Variables', name: 'Enfants', subcategories: ['Frais de garde', 'Scolarité', 'Activités extra-scolaires', 'Vêtements & Jouets'] },
            { type: 'Dépenses Variables', name: 'Divers', subcategories: ['Frais Bancaires', 'Abonnements (Streaming, etc)', 'Dons'] },
            { type: 'Crédits / Dettes', name: 'Remboursements', subcategories: ['Crédit Immobilier', 'Crédit Auto', 'Crédit Consommation', 'Dette Familiale'] },
            { type: 'Epargne & Investissement', name: 'Placements & Provisions', subcategories: ['Livret A', 'PEA', 'Assurance Vie', 'Épargne Retraite', 'Provision Impôts', 'Provision Vacances', '(Autres)'] },
            { type: 'Virement', name: 'Virements Internes', subcategories: ['Versement Initial', 'Rattrapage', '(Rééquilibrage)', '(Autres)'] },
        ]
    },
    transactions: [
        // --- Juillet 2025 ---
        // Revenus
        { id: 1659358800001, date: '2025-07-01', description: 'Salaire Spooky', amount: 3000, category: 'Salaires & Primes', subcategory: 'Salaire', fromAccount: 'Externe', toAccount: 'Compte Boursorama Spooky', author: 'Spooky', repartition: 'Personnel P1' },
        { id: 1659358800002, date: '2025-07-01', description: 'Salaire Ada', amount: 2000, category: 'Salaires & Primes', subcategory: 'Salaire', fromAccount: 'Externe', toAccount: 'Compte Société Générale Ada', author: 'Ada', repartition: 'Personnel P2' },
        // Dépenses
        { id: 1659358800005, date: '2025-07-05', description: 'Loyer', amount: 1200, category: 'Logement', subcategory: 'Loyer / Crédit', fromAccount: 'Compte Commun Boursorama', toAccount: 'Externe', author: 'Spooky', repartition: 'PRORATA' },
        { id: 1659358800006, date: '2025-07-10', description: 'Courses', amount: 550, category: 'Quotidien', subcategory: 'Supermarché', fromAccount: 'Compte Commun Boursorama', toAccount: 'Externe', author: 'Ada', repartition: 'PRORATA' },
        { id: 1659358800007, date: '2025-07-15', description: 'Crédit Auto', amount: 300, category: 'Remboursements', subcategory: 'Crédit Auto', fromAccount: 'Compte Commun Boursorama', toAccount: 'Externe', author: 'Spooky', repartition: 'PRORATA' },
        { id: 1659358800008, date: '2025-07-20', description: 'Shopping Spooky', amount: 700, category: 'Shopping', subcategory: 'Vêtements & Chaussures', fromAccount: 'Compte Boursorama Spooky', toAccount: 'Externe', author: 'Spooky', repartition: 'Personnel P1' },
        { id: 1659358800009, date: '2025-07-22', description: 'Restaurant Ada', amount: 750, category: 'Loisirs & Sorties', subcategory: 'Restaurants & Bars', fromAccount: 'Compte Société Générale Ada', toAccount: 'Externe', author: 'Ada', repartition: 'Personnel P2' },
        // Epargne
        { id: 1659358800020, date: '2025-07-28', description: 'Virement Épargne Externe Spooky', amount: 300, category: 'Placements & Provisions', subcategory: 'Livret A', fromAccount: 'Compte Boursorama Spooky', toAccount: 'Externe', author: 'Spooky', repartition: 'Personnel P1' },
        { id: 1659358800021, date: '2025-07-28', description: 'Virement Épargne Externe Ada', amount: 200, category: 'Placements & Provisions', subcategory: 'Livret A', fromAccount: 'Compte Société Générale Ada', toAccount: 'Externe', author: 'Ada', repartition: 'Personnel P2' },
        // Virements
        { id: 1659358800003, date: '2025-07-02', description: 'Versement commun', amount: 1500, category: 'Virements Internes', subcategory: 'Versement Initial', fromAccount: 'Compte Boursorama Spooky', toAccount: 'Compte Commun Boursorama', author: 'Spooky', repartition: 'N/A' },
        { id: 1659358800004, date: '2025-07-02', description: 'Versement commun', amount: 1000, category: 'Virements Internes', subcategory: 'Versement Initial', fromAccount: 'Compte Société Générale Ada', toAccount: 'Compte Commun Boursorama', author: 'Ada', repartition: 'N/A' },
        { id: 1659358800019, date: '2025-07-25', description: 'Rattrapage Courses', amount: 50, category: 'Virements Internes', subcategory: 'Rattrapage', fromAccount: 'Compte Boursorama Spooky', toAccount: 'Compte Société Générale Ada', author: 'Spooky', repartition: 'N/A' },

        // --- Août 2025 ---
        // Revenus
        { id: 1659358800010, date: '2025-08-01', description: 'Salaire Spooky', amount: 3000, category: 'Salaires & Primes', subcategory: 'Salaire', fromAccount: 'Externe', toAccount: 'Compte Boursorama Spooky', author: 'Spooky', repartition: 'Personnel P1' },
        { id: 1659358800011, date: '2025-08-01', description: 'Salaire Ada', amount: 2000, category: 'Salaires & Primes', subcategory: 'Salaire', fromAccount: 'Externe', toAccount: 'Compte Société Générale Ada', author: 'Ada', repartition: 'Personnel P2' },
        // Dépenses
        { id: 1659358800012, date: '2025-08-05', description: 'Loyer', amount: 1200, category: 'Logement', subcategory: 'Loyer / Crédit', fromAccount: 'Compte Commun Boursorama', toAccount: 'Externe', author: 'Spooky', repartition: 'PRORATA' },
        { id: 1659358800013, date: '2025-08-10', description: 'Courses', amount: 750, category: 'Quotidien', subcategory: 'Supermarché', fromAccount: 'Compte Commun Boursorama', toAccount: 'Externe', author: 'Ada', repartition: 'PRORATA' },
        { id: 1659358800014, date: '2025-08-15', description: 'Crédit Auto', amount: 300, category: 'Remboursements', subcategory: 'Crédit Auto', fromAccount: 'Compte Commun Boursorama', toAccount: 'Externe', author: 'Spooky', repartition: 'PRORATA' },
        { id: 1659358800015, date: '2025-08-20', description: 'Sport Spooky', amount: 650, category: 'Loisirs & Sorties', subcategory: 'Activités Sportives', fromAccount: 'Compte Boursorama Spooky', toAccount: 'Externe', author: 'Spooky', repartition: 'Personnel P1' },
        { id: 1659358800016, date: '2025-08-22', description: 'Cadeau Anniversaire', amount: 750, category: 'Shopping', subcategory: 'Cadeaux', fromAccount: 'Compte Société Générale Ada', toAccount: 'Externe', author: 'Ada', repartition: 'Personnel P2' },
        // Epargne
        { id: 1659358800017, date: '2025-08-28', description: 'Virement Épargne Externe Spooky', amount: 400, category: 'Placements & Provisions', subcategory: 'Assurance Vie', fromAccount: 'Compte Boursorama Spooky', toAccount: 'Externe', author: 'Spooky', repartition: 'Personnel P1' },
        { id: 1659358800018, date: '2025-08-28', description: 'Virement Épargne Externe Ada', amount: 300, category: 'Placements & Provisions', subcategory: 'PEA', fromAccount: 'Compte Société Générale Ada', toAccount: 'Externe', author: 'Ada', repartition: 'Personnel P2' },
        // Virements
        { id: 1659358800022, date: '2025-01-01', description: 'Sole', amount: 1000, category: 'Virements Internes', subcategory: '(Rééquilibrage)', fromAccount: 'Externe', toAccount: 'Compte Boursorama Spooky', author: 'Spooky', repartition: 'N/A' },
        { id: 1659358800022, date: '2025-01-01', description: 'Sole', amount: 1000, category: 'Virements Internes', subcategory: '(Rééquilibrage)', fromAccount: 'Externe', toAccount: 'Compte Société Générale Ada', author: 'Ada', repartition: 'N/A' },
        { id: 1659358800022, date: '2025-01-01', description: 'Sole', amount: 3000, category: 'Virements Internes', subcategory: '(Rééquilibrage)', fromAccount: 'Externe', toAccount: 'Compte Commun Boursorama', author: 'Spooky', repartition: 'N/A' },
        { id: 1659358800022, date: '2025-06-01', description: 'Sole', amount: -2000, category: 'Virements Internes', subcategory: '(Rééquilibrage)', fromAccount: 'Externe', toAccount: 'Compte Commun Boursorama', author: 'Spooky', repartition: 'N/A' },
        { id: 1659358800023, date: '2025-08-02', description: 'Versement commun', amount: 1620, category: 'Virements Internes', subcategory: 'Versement Initial', fromAccount: 'Compte Boursorama Spooky', toAccount: 'Compte Commun Boursorama', author: 'Spooky', repartition: 'N/A' },
        { id: 1659358800024, date: '2025-08-02', description: 'Versement commun', amount: 1080, category: 'Virements Internes', subcategory: 'Versement Initial', fromAccount: 'Compte Société Générale Ada', toAccount: 'Compte Commun Boursorama', author: 'Ada', repartition: 'N/A' },
    ],
    budgets: {
        "Juillet 2025": [
            { id: 1, description: 'Salaire Spooky', subcategory: 'Salaire', amount: 3000, repartition: 'Personnel P1' },
            { id: 2, description: 'Salaire Ada', subcategory: 'Salaire', amount: 2000, repartition: 'Personnel P2' },
            { id: 3, description: 'Loyer', subcategory: 'Loyer / Crédit', amount: 1200, repartition: 'PRORATA' },
            { id: 4, description: 'Courses', subcategory: 'Supermarché', amount: 600, repartition: 'PRORATA' },
            { id: 5, description: 'Crédit Auto', subcategory: 'Crédit Auto', amount: 300, repartition: 'PRORATA' },
            { id: 6, description: 'Sorties & Loisirs', subcategory: 'Restaurants & Bars', amount: 200, repartition: 'PRORATA' },
            { id: 7, description: 'Essence', subcategory: 'Essence / Recharge', amount: 150, repartition: 'PRORATA' },
            { id: 8, description: 'Abonnements divers', subcategory: 'Abonnements (Streaming, etc)', amount: 50, repartition: 'PRORATA' },
            { id: 9, description: 'Shopping Spooky', subcategory: 'Vêtements & Chaussures', amount: 750, repartition: 'Personnel P1' },
            { id: 10, description: 'Loisirs Ada', subcategory: 'Restaurants & Bars', amount: 750, repartition: 'Personnel P2' },
            { id: 11, description: 'Épargne Spooky', subcategory: 'Livret A', amount: 750, repartition: 'Personnel P1' },
            { id: 12, description: 'Épargne Ada', subcategory: 'Livret A', amount: 250, repartition: 'Personnel P2' },
        ],
        "Août 2025": [
            { id: 13, description: 'Salaire Spooky', subcategory: 'Salaire', amount: 3000, repartition: 'Personnel P1' },
            { id: 14, description: 'Salaire Ada', subcategory: 'Salaire', amount: 2000, repartition: 'Personnel P2' },
            { id: 15, description: 'Loyer', subcategory: 'Loyer / Crédit', amount: 1200, repartition: 'PRORATA' },
            { id: 16, description: 'Courses', subcategory: 'Supermarché', amount: 700, repartition: 'PRORATA' },
            { id: 17, description: 'Crédit Auto', subcategory: 'Crédit Auto', amount: 300, repartition: 'PRORATA' },
            { id: 18, description: 'Vacances', subcategory: 'Vacances', amount: 350, repartition: 'PRORATA' },
            { id: 19, description: 'Essence', subcategory: 'Essence / Recharge', amount: 100, repartition: 'PRORATA' },
            { id: 20, description: 'Abonnements divers', subcategory: 'Abonnements (Streaming, etc)', amount: 50, repartition: 'PRORATA' },
            { id: 21, description: 'Loisirs Spooky', subcategory: 'Activités Sportives', amount: 700, repartition: 'Personnel P1' },
            { id: 22, description: 'Cadeaux Ada', subcategory: 'Cadeaux', amount: 700, repartition: 'Personnel P2' },
            { id: 23, description: 'Épargne Spooky', subcategory: 'Livret A', amount: 680, repartition: 'Personnel P1' },
            { id: 24, description: 'Épargne Ada', subcategory: 'Livret A', amount: 220, repartition: 'Personnel P2' },
        ]
    }
};

/**
 * @type {object} charts - Un objet pour stocker les instances des graphiques Chart.js
 * afin de pouvoir les détruire et les recréer proprement lors des mises à jour.
 */
let charts = {
    // Dashboard
    personalBreakdown: null,
    typeSpend: null,
    categoryDrilldown: null,
    subcategoryDrilldown: null,
    // Accounts
    totalBalance: null,
    accountEvolution: null,
};

/**
 * @type {object} COLORS - Une palette de couleurs utilisée pour la cohérence des graphiques et de l'UI.
 */
const COLORS = {
    REVENUS: '#4d7c0f',
    EPARGNE: '#2563eb',
    FRAIS_FIXES: '#dc2626',
    DEPENSES_VARIABLES: '#f59e0b',
    CREDITS: '#999999',
    VIREMENT: '#0284c7',
    DEFAULT_EXPENSE: '#f97316',
};
