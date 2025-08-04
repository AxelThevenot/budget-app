# Cahier des Charges Fonctionnel Exhaustif - Application Budgétaire

## 1. Vision et Philosophie du Produit

### 1.1. L'Objectif : La Maîtrise Financière Proactive
L'application est un outil de pilotage financier personnel conçu pour un foyer (une ou deux personnes). Son but n'est pas de constater les dépenses passées, mais de donner une mission à chaque euro avant même qu'il ne soit dépensé. La méthodologie au cœur de l'outil est le **budget base zéro**, appliquée dans un contexte de collaboration financière (couple).

### 1.2. Les Piliers Conceptuels

#### 1.2.1. Le Budget Base Zéro : Chaque Euro a un Travail
Ce principe transforme la budgétisation d'un exercice de restriction en un acte de **planification intentionnelle**.

*   **L'Équation d'Or :** `Revenus Planifiés - Toutes les Sorties Planifiées = 0 €`. Atteindre cet équilibre est l'objectif principal de la phase de planification.
*   **La Nature des "Sorties" :** Ce terme est crucial. Il ne s'agit pas que des dépenses. Une "sortie" est toute affectation d'argent :
    *   **Dépenses Fixes :** Loyer, abonnements, assurances...
    *   **Dépenses Variables :** Alimentation, loisirs, shopping...
    *   **Remboursements :** Crédits, dettes...
    *   **Épargne et Investissement :** C'est une dépense planifiée, pas ce qu'il reste à la fin. L'utilisateur décide "Je vais dépenser 300 € en épargne" comme il déciderait de dépenser 500 € en courses.
*   **Le Gardien du Temple :** L'indicateur visuel **"Reste à allouer"** est omniprésent durant la planification. Il guide l'utilisateur et ne le laisse pas terminer tant que le solde n'est pas nul.

#### 1.2.2. La Collaboration Financière : La Gestion à Deux Intelligente
L'outil est pensé pour la complexité des finances d'un couple, où coexistent des comptes personnels et communs. Il utilise un système de "pots" virtuels (modes de répartition) pour gérer la propriété de l'argent.

*   **Les Modes de Répartition (Les "Pots") :** Chaque ligne budgétaire et chaque transaction de dépense se voit assigner une règle de partage. C'est la **vérité absolue** sur la manière dont la charge financière est répartie.
    *   **Personnel (Nom de la personne) :** La charge financière incombe à 100% à l'une des deux personnes. Parfait pour les dépenses personnelles ou l'épargne individuelle.
    *   **EGAL :** La charge est divisée à 50/50, indépendamment des revenus. Idéal pour les projets ou les postes de dépenses que le couple souhaite partager équitablement.
    *   **PRORATA :** La charge est divisée en fonction du poids des revenus de chacun dans le revenu total du foyer sur une période donnée. C'est le mode le plus juste pour les grandes dépenses communes (loyer, charges), car il respecte la capacité de contribution de chacun.

*   **Le Rôle des Comptes Physiques :** Les comptes bancaires (ex: "Compte Commun Boursorama") sont des contenants. Leur mode de répartition par défaut sert uniquement de **suggestion** pour pré-remplir les formulaires et pour agréger les soldes lors du rééquilibrage.

#### 1.2.3. Le Cycle Temporel : L'Intégrité du Plan
L'application impose un cycle mensuel rigoureux pour garantir l'intégrité de la planification.

*   **Phase de Planification (Mode "Édition") :** En début de mois, l'utilisateur est libre de construire son budget. C'est une phase de réflexion et d'arbitrage.
*   **Phase de Suivi (Mode "Verrouillé") :** Une fois le budget finalisé, l'utilisateur le "verrouille" (par défaut, il est verrouillé). Cet acte transforme l'interface de planification en un tableau de bord de suivi. Le plan devient la référence immuable à laquelle chaque transaction réelle sera comparée. Cette discipline empêche les ajustements "à la volée" qui diluent la stratégie budgétaire.

## 2. Le Parcours Utilisateur et le Cycle d'Utilisation

#### Étape 1 : Configuration Initiale (Une seule fois)
L'utilisateur se rend dans l'onglet "Configuration". Il y définit :
1.  **Les Personnes :** Son nom et celui de son partenaire.
2.  **Les Comptes :** La liste de ses comptes bancaires réels, en assignant à chacun un **mode de répartition par défaut** (`Personnel (Nom)`, `EGAL`, ou `PRORATA`).
3.  **Les Catégories :** Il personnalise l'arbre `Type > Catégorie > Sous-catégorie` pour qu'il reflète son style de vie.

#### Étape 2 : Planification Mensuelle (Début de mois)
1.  Aller dans "Planification", sélectionner le bon mois.
2.  Cliquer sur "Déverrouiller".
3.  Lister tous les revenus et toutes les sorties prévues, en affectant un montant et un mode de répartition à chaque ligne.
4.  Ajuster les montants jusqu'à ce que l'indicateur "Reste à allouer" affiche `0,00 €`.
5.  Cliquer sur "Verrouiller".

#### Étape 3 : Saisie des Opérations (Au quotidien)
1.  **Revenus et Dépenses :** Dans "Transactions", utiliser le formulaire pour enregistrer les opérations. Lors de la sélection du compte de débit, le mode de répartition se pré-remplit avec celui par défaut du compte, mais reste éditable.
2.  **Virements Internes :** Dans "Comptes", un formulaire dédié permet de tracer les mouvements d'argent entre ses propres comptes.

#### Étape 4 : Suivi et Pilotage (En continu)
Consulter l'onglet "Tableau de Bord". Le module "Analyse des Dépenses" est l'outil principal pour voir, pour chaque catégorie, l'écart entre le planifié et le réel.

#### Étape 5 : Analyse et Rééquilibrage (Fin de période)
Se rendre dans l'onglet "Comptes".
1.  Analyser l'historique des virements.
2.  Consulter le module de **"Rééquilibrage des Comptes"**. L'application indique précisément les virements à effectuer entre les **pots** pour que la situation réelle corresponde à la situation théorique.

## 3. Le Moteur de Calcul : La Logique Détaillée

### 3.1. Le Calcul Dynamique et Temporel du Prorata
Le taux de prorata est un concept clé qui s'adapte au contexte.

*   **Formule de base :**
    `Taux Prorata (Personne) = Revenus (Personne) sur la période / Revenus (Foyer) sur la période`

*   **Application en Planification Mensuelle :**
    *   **Période :** Le mois en cours.
    *   **Source des données :** Les montants des lignes de type "Revenus" dans le **budget** du mois.
    *   **Usage :** Calcul de la "Position nette de chacun" et des "Versements Initiaux Recommandés".

*   **Application en Analyse Mensuelle (Tableau de Bord) :**
    *   **Période :** Le mois en cours.
    *   **Source des données :** Les montants des **transactions** réelles de type "Revenus" pour ce mois.
    *   **Usage :** Calcul de la part de chacun dans les dépenses communes réelles pour les graphiques et analyses.

*   **Application en Analyse Globale (Rééquilibrage) :**
    *   **Période :** L'ensemble des transactions enregistrées dans l'application.
    *   **Source des données :** Les montants de **toutes les transactions** réelles de type "Revenus".
    *   **Usage :** Calcul de la "Richesse Nette Théorique" de chaque personne pour le rééquilibrage annuel.

### 3.2. L'Algorithme de Rééquilibrage Annuel par Pots
Cet algorithme répond à la question : "Comment s'assurer que l'argent de chacun est bien dans le bon pot virtuel ?".

#### Étape 1 : Calculer la Richesse Nette Théorique de chaque personne
On détermine ce que chaque personne devrait posséder à la fin de la période, en se basant sur toutes les transactions réelles.
*   **Richesse Nette (P1) = Total Revenus Réels (P1) - Total Part Réelle (P1) dans les Dépenses et Épargnes**
*   La part de P1 dans une dépense est déterminée par le mode de répartition de la transaction (`Personnel`, `EGAL`, ou `PRORATA` global).

#### Étape 2 : Définir les Soldes Cibles des Pots
L'état idéal est que toute la richesse soit dans les pots personnels.
*   **Cible Pot `Personnel (P1)` = Richesse Nette (P1)**
*   **Cible Pot `Personnel (P2)` = Richesse Nette (P2)**
*   **Cible Pot `EGAL` = 0 €**
*   **Cible Pot `PRORATA` = 0 €**

#### Étape 3 : Calculer les Soldes Réels des Pots
On agrège les soldes de tous les comptes bancaires physiques par pot.
1.  **Calculer le solde réel de chaque compte physique** en additionnant/soustrayant toutes les transactions qui l'impactent.
2.  **Ventiler ces soldes dans les pots**. Le solde d'un compte est entièrement versé dans le pot correspondant à son mode de répartition par défaut.
    *   `Solde Réel Pot EGAL = Somme des soldes de tous les comptes physiques dont la répartition par défaut est EGAL.`
    *   Ceci est fait pour chaque pot.

#### Étape 4 : Calculer l'Écart (Delta) pour Chaque Pot
On compare la réalité à l'idéal.
*   **Delta (Pot) = Solde Réel (Pot) - Solde Cible (Pot)**
*   Un delta positif signifie un surplus dans le pot.
*   Un delta négatif signifie un déficit dans le pot.

#### Étape 5 : Générer les Virements de Rééquilibrage
L'algorithme identifie les pots avec un delta positif (sources) et ceux avec un delta négatif (puits). Il calcule ensuite la série de virements la plus simple pour que l'argent des sources comble les déficits des puits, jusqu'à ce que tous les deltas soient à zéro.
*   Le résultat est une liste d'actions claires pour l'utilisateur, du type : "Effectuer un virement de 500€ du Pot EGAL vers le Pot Personnel (Alex)".

## 4. Catalogue Exhaustif des Actions et Conséquences

### 4.1. Actions dans l'Écran "Configuration"

*   **Action : Modifier le nom d'une personne.**
    *   **Impact :** Le changement est propagé à travers toute l'application :
        *   Mise à jour du mode de répartition `Personnel (Ancien Nom)` en `Personnel (Nouveau Nom)`.
        *   Mise à jour de ce mode dans la configuration des comptes.
        *   Mise à jour du champ `author` et `repartition` de toutes les transactions et lignes de budget concernées.
    *   **Conséquence :** L'interface est rafraîchie, affichant le nouveau nom partout.

*   **Action : Modifier la répartition par défaut d'un compte.**
    *   **Condition :** Impossible si le compte a déjà été utilisé dans une transaction (pour éviter les incohérences dans les calculs de rééquilibrage passés).
    *   **Impact :** Le compte contribuera désormais à un pot différent lors du prochain calcul de rééquilibrage.

### 4.2. Actions sur les Transactions

*   **Action : Sélectionner un compte de débit dans le formulaire.**
    *   **Conséquence :** Le champ "Répartition" du formulaire est automatiquement mis à jour avec le mode de répartition par défaut du compte sélectionné. L'utilisateur peut toujours le modifier manuellement pour cette transaction spécifique.

*   **Action : Sauvegarder une transaction.**
    *   **Impact :** Un objet transaction est créé avec toutes ses propriétés, y compris le mode de répartition qui a été explicitement choisi.
    *   **Conséquence :** Tous les tableaux de bord, graphiques et calculs (y compris le rééquilibrage) sont immédiatement mis à jour pour refléter cette nouvelle donnée.

### 4.3. Actions dans l'Écran "Planification"

*   **Action : Créer un nouveau budget (vide ou depuis le mois précédent).**
    *   **Conséquence :** Le budget pour le mois est créé avec l'état `planningLocked` à `true` par défaut.

*   **Action : Déverrouiller le budget.**
    *   **Conséquence :** Les champs deviennent éditables, permettant la modification du plan. Le calcul du "Reste à allouer" et de la "Position nette" est mis à jour en temps réel à chaque modification.