# Cahier des Charges Fonctionnel Exhaustif - Application Budgétaire v3.0

## 1. Vision et Philosophie du Produit

### 1.1. L'Objectif : La Maîtrise Financière Proactive et Collaborative
L'application est un outil de pilotage financier personnel conçu pour un **foyer de deux personnes**. Son but n'est pas de constater passivement les dépenses passées, mais de **donner une mission à chaque euro avant même qu'il ne soit dépensé**. La méthodologie au cœur de l'outil est le **budget base zéro**, ancrée dans la réalité des soldes bancaires et enrichie de fonctionnalités puissantes pour la gestion financière en couple.

### 1.2. Les Piliers Conceptuels

#### 1.2.1. Le Budget Base Zéro : Chaque Euro a un Travail
Ce principe transforme la budgétisation d'un exercice de restriction en un acte de **planification intentionnelle**.

*   **L'Équation d'Or :** `Revenus Planifiés - Toutes les Sorties Planifiées = 0 €`. Atteindre cet équilibre est l'objectif central de la phase de planification. L'indicateur **"Reste à allouer"** est le guide permanent de cette phase.
*   **La Nature des "Sorties" :** Ce terme est crucial. Une "sortie" est toute affectation d'argent, qu'il s'agisse d'une dépense ou d'une mise de côté :
    *   **Dépenses :** Fixes (Loyer, abonnements), Variables (Alimentation, loisirs), ou Remboursements (Crédits).
    *   **Épargne & Investissement :** C'est une **dépense planifiée**, pas ce qu'il reste à la fin. L'utilisateur décide "Je vais *dépenser* 300 € en épargne" comme il déciderait de dépenser 500 € en courses.

#### 1.2.2. La Collaboration Financière Intelligente : Les "Pots" Virtuels
L'outil est pensé pour la complexité des finances d'un couple. Il abstrait cette complexité grâce à un système de **"pots" virtuels**, qui représentent la **propriété théorique de l'argent**.

*   **Les Modes de Répartition (Les "Pots") :** Chaque dépense (planifiée ou réelle) se voit assigner une règle de partage.
    *   **`Personnel P1` / `Personnel P2` :** La charge incombe à 100% à l'une des deux personnes.
    *   **`EGAL` :** La charge est divisée à 50/50.
    *   **`PRORATA` :** La charge est divisée en fonction du poids des revenus de chacun dans le revenu total du foyer. Ce calcul est **dynamique et temporel**.

#### 1.2.3. L'Ancrage au Réel : Les Soldes Initiaux
L'application ne part pas de zéro. Elle doit être synchronisée avec la réalité de vos comptes bancaires.
*   **Le Virement de `(Rééquilibrage)` :** Une transaction spéciale, unique, permet de définir le **solde de départ** d'un compte. Ce n'est ni un revenu, ni une dépense, mais un point de départ qui ancre tous les calculs futurs.

#### 1.2.4. Le Cycle Temporel : L'Intégrité du Plan
L'application impose un cycle mensuel pour garantir l'intégrité de la planification.

*   **Phase de Planification (Mode "Déverrouillé") :** En début de mois, l'utilisateur construit son budget.
*   **Phase de Suivi (Mode "Verrouillé") :** Une fois le budget finalisé, il devient la référence immuable à laquelle chaque transaction réelle sera comparée.

## 2. Le Parcours Utilisateur Détaillé

**Étape 1 : Configuration Initiale (Une seule fois)**
Dans **"���️ Configuration"** :
1.  **Personnes :** Saisir les noms des deux membres.
2.  **Comptes :** Ajouter chaque compte bancaire réel et assigner un **mode de répartition par défaut**.
3.  **Catégories :** Personnaliser l'arbre `Type > Catégorie > Sous-catégorie`. La catégorie **"Virements Internes"** et ses sous-catégories principales sont protégées et non modifiables.

**Étape 2 : Définir les Soldes de Départ (Crucial)**
Pour que l'application reflète la réalité :
1.  Aller dans **"✍️ Transactions"** et cliquer sur **"+ Ajouter une Opération"**.
2.  Créer une transaction pour **chaque compte** :
    *   **Description :** "Solde initial"
    *   **Montant :** Le solde actuel du compte.
    *   **Catégorie :** `Virements Internes`
    *   **Sous-catégorie :** `(Rééquilibrage)`
    *   **Du Compte :** `Externe` -> **Au Compte :** Le compte à initialiser.

**Étape 3 : Planification Mensuelle (Début de mois)**
1.  Dans **"🗓️ Planification"**, **déverrouiller** le budget du mois.
2.  Remplir les revenus et toutes les sorties (dépenses, épargne) jusqu'à ce que le **"Reste à allouer"** soit �� `0,00 €`.
3.  Consulter les **"Versements Initiaux Recommandés"** pour financer le plan.
4.  **Verrouiller** le budget pour passer en mode suivi.

**Étape 4 : Saisie des Opérations (Au quotidien)**
1.  **Revenus et Dépenses :** Dans **"✍️ Transactions"**, enregistrer chaque opération.
2.  **Virements Internes :** Dans **"💳 Comptes"**, enregistrer les virements entre vos comptes.

**Étape 5 : Suivi et Pilotage (En continu)**
1.  Consulter **"📊 Tableau de Bord"**.
2.  Utiliser la **barre de filtres** pour affiner les données.
3.  Analyser les **KPIs** et le tableau **"Budget Restant"**.
4.  Explorer les **graphiques interactifs** : cliquer sur un type de dépense pour voir le détail par catégorie, puis cliquer sur une catégorie pour voir le détail par sous-catégorie.

**Étape 6 : Analyse et Rattrapage (Fin de période)**
1.  Se rendre dans **"💳 Comptes"**.
2.  Analyser les graphiques temporels **"Santé Financière Globale"** et **"Évolution par Compte"**.
3.  Consulter le module de **"Rattrapage Annuel des Comptes"**. Il vous indique les virements à faire pour que la répartition réelle de votre argent corresponde à la répartition théorique (qui possède quoi), en tenant compte de vos soldes de départ.

## 3. Description Détaillée des Écrans

### 3.1. Écran "📊 Tableau de Bord"
*   **Barre de Filtres Unifiée :** Filtres par texte, personne, compte, catégorie, et répartition.
*   **Budget Restant (Vue Hiérarchique) :** Le cœur du pilotage, comparant le réel au budget.
*   **Graphiques Interactifs (Drill-down) :**
    1.  **Dépenses par Type (Donut) :** Cliquer sur un type...
    2.  **...met à jour Dépenses par Catégorie (Donut) :** ...qui affiche les catégories du type sélectionné. Cliquer sur une catégorie...
    3.  **...met à jour Dépenses par Sous-catégorie (Barres) :** ...qui affiche les sous-catégories de la catégorie sélectionnée.
*   **Bilan par Personne (Barres Horizontales) :** UI améliorée pour une meilleure lisibilité de la contribution et de l'épargne de chacun.

### 3.2. Écran "💳 Comptes"
*   **Soldes des Comptes :** Cartes affichant le solde actuel de chaque compte.
*   **Rattrapage Annuel des Comptes :** L'outil de clôture. Il compare le solde réel de chaque "pot" à sa cible théorique (qui inclut les soldes de départ) et recommande les virements pour aligner la réalité à la théorie.
*   **Graphiques Temporels :**
    *   **Santé Financière Globale :** Un graphique combiné montrant l'évolution du solde total (ligne) superposé aux flux mensuels de revenus et sorties (barres).
    *   **Évolution par Compte :** Un graphique en lignes montrant l'évolution du solde de chaque compte individuellement.

### 3.3. Écran "⚙️ Configuration"
*   **Catégories :** L'interface empêche désormais la modification ou la suppression de la catégorie "Virements Internes" et de ses sous-catégories par défaut (`Versement Initial`, `Rattrapage`, `(Rééquilibrage)`), préservant ainsi l'intégrité de la logique de l'application.

## 4. Le Moteur de Calcul : La Logique Détaillée

### 4.1. Le Calcul Dynamique et Temporel du Prorata
*   **Formule :** `Taux Prorata (Personne) = Revenus (Personne) sur la période / Revenus (Foyer) sur la période`
*   La période (mois ou année) et les revenus (planifiés ou réels) dépendent du contexte d'affichage.

### 4.2. L'Algorithme de Rattrapage Annuel par Pots
1.  **Définir les Soldes Cibles Initiaux des Pots :** Agréger les montants de toutes les transactions de sous-catégorie `(Rééquilibrage)`. C'est le "coussin" ou le point de départ de chaque pot.
2.  **Calculer la Richesse Nette Théorique de chacun (hors rééquilibrage) :** Basé sur toutes les autres transactions. `Richesse Nette (P1) = Total Revenus Réels (P1) - Total Part Réelle (P1) dans les Dépenses`.
3.  **Calculer les Soldes Cibles Finaux :** `Cible Finale Pot Personnel (P1) = Cible Initiale (P1) + Richesse Nette (P1)`. Pour les pots communs, la cible finale est simplement leur cible initiale.
4.  **Calculer les Soldes Réels des Pots :** Agréger les soldes actuels des comptes physiques selon leur pot de rattachement.
5.  **Calculer l'Écart :** `Delta = Solde Réel - Solde Cible Final` pour chaque pot.
6.  **Générer les Virements :** Déplacer l'argent des pots à delta positif vers les pots à delta négatif pour que tout le monde retrouve son dû.
