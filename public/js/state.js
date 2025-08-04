// --- State & Configuration ---
let state = {
    currentView: 'dashboard',
    currentMonth: 'Juillet 2025',
    dashboardPeriod: 'monthly', // 'monthly' or 'annual'
    planningLocked: {},
    dashboardFilters: {
        person: 'all',
        accounts: [],
    },
    config: {
        people: ['Axel', 'Léa'],
        accounts: [
            { name: 'Compte Boursorama Axel', repartition: 'Personnel (Personne 1)' },
            { name: 'Compte Société Générale Léa', repartition: 'Personnel (Personne 2)' },
            { name: 'Compte Commun Boursorama', repartition: 'PRORATA' },
        ],
        repartitionModes: ['PRORATA', 'EGAL', 'Personnel (Personne 1)', 'Personnel (Personne 2)'],
        types: ['Revenus', 'Frais Fixes', 'Dépenses Variables', 'Crédits / Dettes', 'Epargne & Investissement', 'Virement'],
        categories: [
            { type: 'Revenus', name: 'Salaires & Primes', subcategories: ['Salaire', 'Primes', 'Revenus Locatifs', 'Autres Revenus'] },
            { type: 'Frais Fixes', name: 'Logement', subcategories: ['Loyer / Crédit', 'Charges de copropriété', 'Assurance Habitation', 'Taxe Foncière', 'Taxe Habitation', 'Autres Logement'] },
            { type: 'Frais Fixes', name: 'Énergies & Communications', subcategories: ['Électricité', 'Gaz', 'Eau', 'Internet', 'Abonnements Téléphoniques', 'Autres Communications'] },
            { type: 'Frais Fixes', name: 'Assurances & Mutuelle', subcategories: ['Mutuelle Santé', 'Assurance Auto', 'Assurance Moto', 'Autres Assurances'] },
            { type: 'Dépenses Variables', name: 'Quotidien', subcategories: ['Supermarché', 'Boulangerie', 'Marché', 'Produits Ménagers', 'Autres Quotidien'] },
            { type: 'Dépenses Variables', name: 'Transports', subcategories: ['Essence / Recharge', 'Transports en commun', 'Entretien Véhicule', 'Péages & Parking', 'Autres Transports'] },
            { type: 'Dépenses Variables', name: 'Loisirs & Sorties', subcategories: ['Restaurants & Bars', 'Cinéma & Spectacles', 'Activités Sportives', 'Vacances', 'Hobbies', 'Autres Loisirs'] },
            { type: 'Dépenses Variables', name: 'Shopping', subcategories: ['Vêtements & Chaussures', 'High-Tech', 'Maison & Déco', 'Cadeaux', 'Divers'] },
            { type: 'Dépenses Variables', name: 'Santé', subcategories: ['Pharmacie', 'Médecin', 'Soins divers', 'Autres Santé'] },
            { type: 'Dépenses Variables', name: 'Enfants', subcategories: ['Frais de garde', 'Scolarité', 'Activités extra-scolaires', 'Vêtements & Jouets', 'Autres Enfants'] },
            { type: 'Dépenses Variables', name: 'Divers', subcategories: ['Frais Bancaires', 'Abonnements (Streaming, etc)', 'Dons', 'Autres Dépenses'] },
            { type: 'Crédits / Dettes', name: 'Remboursements', subcategories: ['Crédit Immobilier', 'Crédit Auto', 'Crédit Consommation', 'Dette Familiale', 'Autres Dettes'] },
            { type: 'Epargne & Investissement', name: 'Placements & Provisions', subcategories: ['Livret A', 'PEA', 'Assurance Vie', 'Épargne Retraite', 'Provision Impôts', 'Provision Vacances', 'Autres Placements'] },
            { type: 'Virement', name: 'Virements Internes', subcategories: ['Rattrapage', 'Versement Initial', 'Rééquilibrage'] },
        ]
    },
    transactions: [
        // --- Juillet 2025 ---
        // Revenus
        { id: 1659358800001, date: '2025-07-01', description: 'Salaire Axel', amount: 3000, category: 'Salaires & Primes', subcategory: 'Salaire', fromAccount: 'Externe', toAccount: 'Compte Boursorama Axel', author: 'Axel', repartition: 'Personnel (Personne 1)' },
        { id: 1659358800002, date: '2025-07-01', description: 'Salaire Léa', amount: 2000, category: 'Salaires & Primes', subcategory: 'Salaire', fromAccount: 'Externe', toAccount: 'Compte Société Générale Léa', author: 'Léa', repartition: 'Personnel (Personne 2)' },
        // Dépenses
        { id: 1659358800005, date: '2025-07-05', description: 'Loyer', amount: 1200, category: 'Logement', subcategory: 'Loyer / Crédit', fromAccount: 'Compte Commun Boursorama', toAccount: 'Externe', author: 'Axel', repartition: 'PRORATA' },
        { id: 1659358800006, date: '2025-07-10', description: 'Courses', amount: 550, category: 'Quotidien', subcategory: 'Supermarché', fromAccount: 'Compte Commun Boursorama', toAccount: 'Externe', author: 'Léa', repartition: 'PRORATA' },
        { id: 1659358800007, date: '2025-07-15', description: 'Crédit Auto', amount: 300, category: 'Remboursements', subcategory: 'Crédit Auto', fromAccount: 'Compte Commun Boursorama', toAccount: 'Externe', author: 'Axel', repartition: 'PRORATA' },
        { id: 1659358800008, date: '2025-07-20', description: 'Shopping Axel', amount: 700, category: 'Shopping', subcategory: 'Vêtements & Chaussures', fromAccount: 'Compte Boursorama Axel', toAccount: 'Externe', author: 'Axel', repartition: 'Personnel (Personne 1)' },
        { id: 1659358800009, date: '2025-07-22', description: 'Restaurant Léa', amount: 750, category: 'Loisirs & Sorties', subcategory: 'Restaurants & Bars', fromAccount: 'Compte Société Générale Léa', toAccount: 'Externe', author: 'Léa', repartition: 'Personnel (Personne 2)' },
        // Epargne
        { id: 1659358800020, date: '2025-07-28', description: 'Virement Épargne Externe Axel', amount: 300, category: 'Placements & Provisions', subcategory: 'Livret A', fromAccount: 'Compte Boursorama Axel', toAccount: 'Externe', author: 'Axel', repartition: 'Personnel (Personne 1)' },
        { id: 1659358800021, date: '2025-07-28', description: 'Virement Épargne Externe Léa', amount: 200, category: 'Placements & Provisions', subcategory: 'Livret A', fromAccount: 'Compte Société Générale Léa', toAccount: 'Externe', author: 'Léa', repartition: 'Personnel (Personne 2)' },
        // Virements
        { id: 1659358800003, date: '2025-07-02', description: 'Versement commun', amount: 1500, category: 'Virements Internes', subcategory: 'Versement Initial', fromAccount: 'Compte Boursorama Axel', toAccount: 'Compte Commun Boursorama', author: 'Axel', repartition: 'EGAL' },
        { id: 1659358800004, date: '2025-07-02', description: 'Versement commun', amount: 1000, category: 'Virements Internes', subcategory: 'Versement Initial', fromAccount: 'Compte Société Générale Léa', toAccount: 'Compte Commun Boursorama', author: 'Léa', repartition: 'EGAL' },
        { id: 1659358800019, date: '2025-07-25', description: 'Rattrapage Courses', amount: 50, category: 'Virements Internes', subcategory: 'Rattrapage', fromAccount: 'Compte Boursorama Axel', toAccount: 'Compte Société Générale Léa', author: 'Axel', repartition: 'EGAL' },

        // --- Août 2025 ---
        // Revenus
        { id: 1659358800010, date: '2025-08-01', description: 'Salaire Axel', amount: 3000, category: 'Salaires & Primes', subcategory: 'Salaire', fromAccount: 'Externe', toAccount: 'Compte Boursorama Axel', author: 'Axel', repartition: 'Personnel (Personne 1)' },
        { id: 1659358800011, date: '2025-08-01', description: 'Salaire Léa', amount: 2000, category: 'Salaires & Primes', subcategory: 'Salaire', fromAccount: 'Externe', toAccount: 'Compte Société Générale Léa', author: 'Léa', repartition: 'Personnel (Personne 2)' },
        // Dépenses
        { id: 1659358800012, date: '2025-08-05', description: 'Loyer', amount: 1200, category: 'Logement', subcategory: 'Loyer / Crédit', fromAccount: 'Compte Commun Boursorama', toAccount: 'Externe', author: 'Axel', repartition: 'PRORATA' },
        { id: 1659358800013, date: '2025-08-10', description: 'Courses', amount: 750, category: 'Quotidien', subcategory: 'Supermarché', fromAccount: 'Compte Commun Boursorama', toAccount: 'Externe', author: 'Léa', repartition: 'PRORATA' },
        { id: 1659358800014, date: '2025-08-15', description: 'Crédit Auto', amount: 300, category: 'Remboursements', subcategory: 'Crédit Auto', fromAccount: 'Compte Commun Boursorama', toAccount: 'Externe', author: 'Axel', repartition: 'PRORATA' },
        { id: 1659358800015, date: '2025-08-20', description: 'Sport Axel', amount: 650, category: 'Loisirs & Sorties', subcategory: 'Activités Sportives', fromAccount: 'Compte Boursorama Axel', toAccount: 'Externe', author: 'Axel', repartition: 'Personnel (Personne 1)' },
        { id: 1659358800016, date: '2025-08-22', description: 'Cadeau Anniversaire', amount: 750, category: 'Shopping', subcategory: 'Cadeaux', fromAccount: 'Compte Société Générale Léa', toAccount: 'Externe', author: 'Léa', repartition: 'Personnel (Personne 2)' },
        // Epargne
        { id: 1659358800017, date: '2025-08-28', description: 'Virement Épargne Externe Axel', amount: 400, category: 'Placements & Provisions', subcategory: 'Assurance Vie', fromAccount: 'Compte Boursorama Axel', toAccount: 'Externe', author: 'Axel', repartition: 'Personnel (Personne 1)' },
        { id: 1659358800018, date: '2025-08-28', description: 'Virement Épargne Externe Léa', amount: 300, category: 'Placements & Provisions', subcategory: 'PEA', fromAccount: 'Compte Société Générale Léa', toAccount: 'Externe', author: 'Léa', repartition: 'Personnel (Personne 2)' },
        // Virements
        { id: 1659358800022, date: '2025-08-02', description: 'Versement commun', amount: 1620, category: 'Virements Internes', subcategory: 'Versement Initial', fromAccount: 'Compte Boursorama Axel', toAccount: 'Compte Commun Boursorama', author: 'Axel', repartition: 'EGAL' },
        { id: 1659358800023, date: '2025-08-02', description: 'Versement commun', amount: 1080, category: 'Virements Internes', subcategory: 'Versement Initial', fromAccount: 'Compte Société Générale Léa', toAccount: 'Compte Commun Boursorama', author: 'Léa', repartition: 'EGAL' },
    ],
    budgets: {
        "Juillet 2025": [
            { id: 1, description: 'Salaire Axel', subcategory: 'Salaire', amount: 3000, repartition: 'Personnel (Personne 1)' },
            { id: 2, description: 'Salaire Léa', subcategory: 'Salaire', amount: 2000, repartition: 'Personnel (Personne 2)' },
            { id: 3, description: 'Loyer', subcategory: 'Loyer / Crédit', amount: 1200, repartition: 'PRORATA' },
            { id: 4, description: 'Courses', subcategory: 'Supermarché', amount: 600, repartition: 'PRORATA' },
            { id: 5, description: 'Crédit Auto', subcategory: 'Crédit Auto', amount: 300, repartition: 'PRORATA' },
            { id: 6, description: 'Sorties & Loisirs', subcategory: 'Restaurants & Bars', amount: 200, repartition: 'PRORATA' },
            { id: 7, description: 'Essence', subcategory: 'Essence / Recharge', amount: 150, repartition: 'PRORATA' },
            { id: 8, description: 'Abonnements divers', subcategory: 'Abonnements (Streaming, etc)', amount: 50, repartition: 'PRORATA' },
            { id: 9, description: 'Shopping Axel', subcategory: 'Vêtements & Chaussures', amount: 750, repartition: 'Personnel (Personne 1)' },
            { id: 10, description: 'Loisirs Léa', subcategory: 'Restaurants & Bars', amount: 750, repartition: 'Personnel (Personne 2)' },
            { id: 11, description: 'Épargne Axel', subcategory: 'Livret A', amount: 750, repartition: 'Personnel (Personne 1)' },
            { id: 12, description: 'Épargne Léa', subcategory: 'Livret A', amount: 250, repartition: 'Personnel (Personne 2)' },
        ],
        "Août 2025": [
            { id: 13, description: 'Salaire Axel', subcategory: 'Salaire', amount: 3000, repartition: 'Personnel (Personne 1)' },
            { id: 14, description: 'Salaire Léa', subcategory: 'Salaire', amount: 2000, repartition: 'Personnel (Personne 2)' },
            { id: 15, description: 'Loyer', subcategory: 'Loyer / Crédit', amount: 1200, repartition: 'PRORATA' },
            { id: 16, description: 'Courses', subcategory: 'Supermarché', amount: 700, repartition: 'PRORATA' },
            { id: 17, description: 'Crédit Auto', subcategory: 'Crédit Auto', amount: 300, repartition: 'PRORATA' },
            { id: 18, description: 'Vacances', subcategory: 'Vacances', amount: 350, repartition: 'PRORATA' },
            { id: 19, description: 'Essence', subcategory: 'Essence / Recharge', amount: 100, repartition: 'PRORATA' },
            { id: 20, description: 'Abonnements divers', subcategory: 'Abonnements (Streaming, etc)', amount: 50, repartition: 'PRORATA' },
            { id: 21, description: 'Loisirs Axel', subcategory: 'Activités Sportives', amount: 700, repartition: 'Personnel (Personne 1)' },
            { id: 22, description: 'Cadeaux Léa', subcategory: 'Cadeaux', amount: 700, repartition: 'Personnel (Personne 2)' },
            { id: 23, description: 'Épargne Axel', subcategory: 'Livret A', amount: 680, repartition: 'Personnel (Personne 1)' },
            { id: 24, description: 'Épargne Léa', subcategory: 'Livret A', amount: 220, repartition: 'Personnel (Personne 2)' },
        ]
    }
};

let charts = {
    personalBreakdown: null,
    annualIncomeExpenses: null,
    annualExpenseType: null,
    dashboardType: null,
    dashboardCategory: null,
};

const COLORS = {
    REVENUS: '#16a34a', // green-600
    EPARGNE: '#2563eb', // blue-600
    FRAIS_FIXES: '#dc2626', // red-600
    DEPENSES_VARIABLES: '#f97316', // orange-500
    CREDITS: '#f59e0b', // amber-500
    VIREMENT: '#0ea5e9', // sky-500
    DEFAULT_EXPENSE: '#ef4444' // red-500
};
