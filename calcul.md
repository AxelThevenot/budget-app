# Détail des Calculs de l'Application Budgétaire

Ce document a pour but de clarifier, valider et détailler l'ensemble des logiques de calcul utilisées dans l'application. Nous utiliserons un exemple simple pour illustrer chaque étape, en intégrant les concepts de temporalité du prorata et de rééquilibrage par "pots".

**Personnes de l'exemple :**
* **P1 :** Alex
* **P2 :** Léa

---

### 1. Calcul du Taux de Prorata (Temporel)

Le mode de répartition "PRORATA" est dynamique. Son taux est toujours calculé en fonction de la part de chaque personne dans les revenus totaux du foyer, mais il **dépend de la période analysée**.

**Formule générale :**
$$\text{Taux Prorata (Personne)} = \frac{\text{Revenus Totaux (Personne)}}{\text{Revenus Totaux (Foyer)}}$$

Il existe trois contextes principaux pour ce calcul :
* **Pendant la planification (Budget Mensuel) :** Le calcul se base sur les **revenus planifiés** pour le mois à venir.
* **Pendant l'analyse du mois en cours (Tableau de bord) :** Le calcul se base sur les **revenus réels** déjà enregistrés pour le mois en cours, ce qui peut faire fluctuer le taux au fil des jours.
* **Pendant le bilan (Annuel, Trimestriel, etc.) :** Le calcul se base sur les **revenus réels** enregistrés sur l'ensemble de la période sélectionnée (ex: toute l'année).

**Exemple (Variation mensuelle) :**
* **Juin :** Alex (revenu de 3 000 €), Léa (revenu de 2 000 €). Revenu total 5 000 €.
    * **Taux Prorata Juin :** Alex `3000 / 5000 = 60%`, Léa `2000 / 5000 = 40%`.
* **Juillet (Léa a une prime) :** Alex (revenu de 3 000 €), Léa (revenu de 2 500 €). Revenu total 5 500 €.
    * **Taux Prorata Juillet :** Alex `3000 / 5500 ≈ 54.5%`, Léa `2500 / 5500 ≈ 45.5%`.

---

### 2. Calculs en Phase de Planification (Budget Base Zéro)

Cette section concerne la vue "Planification" où l'on prépare le budget du mois.

#### a. "Reste à allouer"

C'est l'indicateur principal de la planification. L'objectif est de l'amener à zéro en affectant chaque euro de revenu à un poste de dépense ou d'épargne.

**Formule :**
$$\text{Reste à allouer} = \text{Total des Revenus Planifiés} - \text{Total des Sorties Planifiées}$$

**Exemple :**
* Revenus planifiés : **5 000 €**
* Sorties planifiées (Loyer, Courses, Épargne, etc.) : **4 900 €**
* **Reste à allouer :** `5000 - 4900 = 100 €`. Il reste 100 € à affecter.

#### b. Position Nette de Chacun (Théorique)

Cet indicateur montre ce qu'il reste théoriquement à chaque personne une fois que sa part de toutes les sorties planifiées a été déduite de ses revenus planifiés.

**Formule :**
$$\text{Position Nette (Personne)} = \text{Revenus Planifiés (Personne)} - \text{Part (Personne) dans les Sorties Planifiées}$$

La "Part dans les Sorties" est calculée pour chaque ligne de dépense/épargne selon son mode de répartition :
* **PRORATA :** `Montant de la ligne × Taux Prorata Planifié (Personne)`
* **EGAL :** `Montant de la ligne / 2`
* **PERSONNEL (Personne) :** `Montant de la ligne` (supporté à 100% par la personne)

**Exemple (basé sur le budget de Juin, prorata 60/40) :**
* Revenus : Alex (3000€), Léa (2000€).
* **Sorties Planifiées :**
    1.  Loyer : **1 200 €** (PRORATA)
    2.  Courses : **600 €** (EGAL)
    3.  Épargne Alex : **500 €** (PERSONNEL Alex)
    4.  Shopping Léa : **200 €** (PERSONNEL Léa)

* **Calcul de la part d'Alex :** `(1200 * 60%) + (600 / 2) + 500 = 720 + 300 + 500 = 1 520 €`
* **Calcul de la part de Léa :** `(1200 * 40%) + (600 / 2) + 200 = 480 + 300 + 200 = 980 €`

* **Position Nette :**
    * **Alex :** `3000€ (revenu) - 1520€ (part) = 1 480 €`
    * **Léa :** `2000€ (revenu) - 980€ (part) = 1 020 €`

#### c. Précision sur la Répartition Réelle : la Transaction Fait Foi

Lors de l'analyse des dépenses réelles, la répartition appliquée est **toujours celle spécifiée dans la transaction elle-même**. Le mode de répartition par défaut d'un compte (ex: "Compte Commun EGAL") sert de **suggestion** pour pré-remplir le formulaire de saisie. Cependant, l'utilisateur peut le modifier pour chaque transaction, et c'est cette valeur finale qui est sauvegardée et utilisée dans tous les calculs de bilan.

---

### 3. Calcul des Versements Initiaux Recommandés

Cet outil traduit le budget planifié en actions concrètes : combien chaque personne doit virer sur les comptes communs pour couvrir les dépenses planifiées.

**Logique :**
1.  Pour chaque mode de répartition commun (PRORATA, EGAL), on additionne toutes les dépenses **planifiées** qui lui sont associées.
2.  On calcule la contribution de chaque personne à ce total en utilisant le **taux de prorata planifié** pour le mois.

**Exemple (basé sur le budget de Juin, prorata 60/40) :**
* **Dépenses planifiées en PRORATA :** Loyer (1200€) + Assurances (100€) = **Total à financer : 1300€**
* **Dépenses planifiées en EGAL :** Courses (600€) + Internet (40€) = **Total à financer : 640€**

* **Versements recommandés :**
    * **Pour le pot PRORATA (1300€) :**
        * Alex doit virer : `1300 * 60% = 780 €`
        * Léa doit virer : `1300 * 40% = 520 €`
    * **Pour le pot EGAL (640€) :**
        * Alex doit virer : `640 / 2 = 320 €`
        * Léa doit virer : `640 / 2 = 320 €`

---

### 4. Calcul du Rééquilibrage Annuel Recommandé (par Pots)

C'est l'outil de clôture de période (ex: annuelle). Il ne raisonne plus en comptes physiques mais en **"pots" virtuels**, qui correspondent aux modes de répartition (`PERSONNEL Alex`, `PERSONNEL Léa`, `PRORATA`, `EGAL`). L'objectif est de s'assurer que toute la richesse nette du foyer se retrouve dans les pots personnels, en laissant les pots communs à zéro.

#### Étape 1 : Calculer la Richesse Nette Théorique de chacun

On calcule ce que chaque personne a réellement accumulé sur la période globale, en utilisant les **transactions réelles**.

**Formule :**
$$\text{Richesse Nette Réelle (Personne)} = \text{Total Revenus Réels (Personne)} - \text{Total Part Réelle (Personne) dans les Dépenses}$$
* Le taux de prorata utilisé ici est celui calculé sur la base des **revenus réels de toute la période**.

**Exemple (Annuel) :**
* Revenus réels sur l'année : Alex (36 000€), Léa (24 000€). Le prorata réel annuel est donc de 60/40.
* Part réelle d'Alex dans toutes les dépenses de l'année : 20 000€.
* Part réelle de Léa dans toutes les dépenses de l'année : 15 000€.

* **Richesse Nette Théorique Alex :** `36000 - 20000 = 16 000 €`
* **Richesse Nette Théorique Léa :** `24000 - 15000 = 9 000 €`

#### Étape 2 : Définir les Soldes Cibles des Pots

L'état idéal est que la richesse de chacun soit dans son pot personnel respectif.

* **Pot `PERSONNEL (Alex)` (Cible) :** 16 000 €
* **Pot `PERSONNEL (Léa)` (Cible) :** 9 000 €
* **Pot `EGAL` (Cible) :** 0 €
* **Pot `PRORATA` (Cible) :** 0 €

#### Étape 3 : Calculer les Soldes Réels des Pots

On agrège les soldes de tous les comptes physiques en les ventilant dans leurs pots respectifs.

**Exemple de comptes et de leurs soldes réels en fin d'année :**
* Compte Boursorama Alex (associé au pot `PERSONNEL (Alex)`) : **15 500 €**
* Compte SG Léa (associé au pot `PERSONNEL (Léa)`) : **9 200 €**
* Compte Commun A (associé au pot `PRORATA`) : **100 €**
* Compte Commun B (associé au pot `PRORATA`) : **-50 €** (découvert)
* Compte Commun C (associé au pot `EGAL`) : **250 €**

**Calcul des soldes réels des pots :**
* **Pot `PERSONNEL (Alex)` :** 15 500 €
* **Pot `PERSONNEL (Léa)` :** 9 200 €
* **Pot `PRORATA` :** `100€ + (-50€) = 50 €`
* **Pot `EGAL` :** 250 €

#### Étape 4 : Calculer l'Écart (Delta) pour Chaque Pot

**Formule :** `Delta = Solde Réel du Pot - Solde Cible du Pot`

* **Pot `PERSONNEL (Alex)` :** `15500 - 16000 = -500 €` (il manque 500€)
* **Pot `PERSONNEL (Léa)` :** `9200 - 9000 = +200 €` (il y a 200€ en trop)
* **Pot `PRORATA` :** `50 - 0 = +50 €` (il y a 50€ en trop)
* **Pot `EGAL` :** `250 - 0 = +250 €` (il y a 250€ en trop)

#### Étape 5 : Générer les Virements de Rééquilibrage

On identifie les pots avec un surplus (sources) et ceux avec un déficit (puits), puis on génère les virements pour tout remettre à l'équilibre.

* **Sources (argent en trop) :**
    * Pot `PERSONNEL (Léa)` (+200€)
    * Pot `EGAL` (+250€)
    * Pot `PRORATA` (+50€)
* **Puits (argent manquant) :**
    * Pot `PERSONNEL (Alex)` (-500€)

* **Virements recommandés pour rééquilibrer :**
    1.  **Virement de 200 €** du **Pot `PERSONNEL (Léa)`** vers le **Pot `PERSONNEL (Alex)`**.
    2.  **Virement de 250 €** du **Pot `EGAL`** vers le **Pot `PERSONNEL (Alex)`**.
    3.  **Virement de 50 €** du **Pot `PRORATA`** vers le **Pot `PERSONNEL (Alex)`**.

Après ces opérations, chaque pot virtuel atteint son solde cible. L'application présente ces virements de "pot à pot", laissant l'utilisateur libre de choisir les comptes physiques à utiliser pour les réaliser (par exemple, le virement de 250€ du pot `EGAL` peut être fait depuis le Compte Commun C vers le compte personnel d'Alex).# Détail des Calculs de l'Application Budgétaire

Ce document a pour but de clarifier, valider et détailler l'ensemble des logiques de calcul utilisées dans l'application. Nous utiliserons un exemple simple pour illustrer chaque étape, en intégrant les concepts de temporalité du prorata et de rééquilibrage par "pots".

**Personnes de l'exemple :**
* **P1 :** Alex
* **P2 :** Léa

---

### 1. Calcul du Taux de Prorata (Temporel)

Le mode de répartition "PRORATA" est dynamique. Son taux est toujours calculé en fonction de la part de chaque personne dans les revenus totaux du foyer, mais il **dépend de la période analysée**.

**Formule générale :**
$$\text{Taux Prorata (Personne)} = \frac{\text{Revenus Totaux (Personne)}}{\text{Revenus Totaux (Foyer)}}$$

Il existe trois contextes principaux pour ce calcul :
* **Pendant la planification (Budget Mensuel) :** Le calcul se base sur les **revenus planifiés** pour le mois à venir.
* **Pendant l'analyse du mois en cours (Tableau de bord) :** Le calcul se base sur les **revenus réels** déjà enregistrés pour le mois en cours, ce qui peut faire fluctuer le taux au fil des jours.
* **Pendant le bilan (Annuel, Trimestriel, etc.) :** Le calcul se base sur les **revenus réels** enregistrés sur l'ensemble de la période sélectionnée (ex: toute l'année).

**Exemple (Variation mensuelle) :**
* **Juin :** Alex (revenu de 3 000 €), Léa (revenu de 2 000 €). Revenu total 5 000 €.
    * **Taux Prorata Juin :** Alex `3000 / 5000 = 60%`, Léa `2000 / 5000 = 40%`.
* **Juillet (Léa a une prime) :** Alex (revenu de 3 000 €), Léa (revenu de 2 500 €). Revenu total 5 500 €.
    * **Taux Prorata Juillet :** Alex `3000 / 5500 ≈ 54.5%`, Léa `2500 / 5500 ≈ 45.5%`.

---

### 2. Calculs en Phase de Planification (Budget Base Zéro)

Cette section concerne la vue "Planification" où l'on prépare le budget du mois.

#### a. "Reste à allouer"

C'est l'indicateur principal de la planification. L'objectif est de l'amener à zéro en affectant chaque euro de revenu à un poste de dépense ou d'épargne.

**Formule :**
$$\text{Reste à allouer} = \text{Total des Revenus Planifiés} - \text{Total des Sorties Planifiées}$$

**Exemple :**
* Revenus planifiés : **5 000 €**
* Sorties planifiées (Loyer, Courses, Épargne, etc.) : **4 900 €**
* **Reste à allouer :** `5000 - 4900 = 100 €`. Il reste 100 € à affecter.

#### b. Position Nette de Chacun (Théorique)

Cet indicateur montre ce qu'il reste théoriquement à chaque personne une fois que sa part de toutes les sorties planifiées a été déduite de ses revenus planifiés.

**Formule :**
$$\text{Position Nette (Personne)} = \text{Revenus Planifiés (Personne)} - \text{Part (Personne) dans les Sorties Planifiées}$$

La "Part dans les Sorties" est calculée pour chaque ligne de dépense/épargne selon son mode de répartition :
* **PRORATA :** `Montant de la ligne × Taux Prorata Planifié (Personne)`
* **EGAL :** `Montant de la ligne / 2`
* **PERSONNEL (Personne) :** `Montant de la ligne` (supporté à 100% par la personne)

**Exemple (basé sur le budget de Juin, prorata 60/40) :**
* Revenus : Alex (3000€), Léa (2000€).
* **Sorties Planifiées :**
    1.  Loyer : **1 200 €** (PRORATA)
    2.  Courses : **600 €** (EGAL)
    3.  Épargne Alex : **500 €** (PERSONNEL Alex)
    4.  Shopping Léa : **200 €** (PERSONNEL Léa)

* **Calcul de la part d'Alex :** `(1200 * 60%) + (600 / 2) + 500 = 720 + 300 + 500 = 1 520 €`
* **Calcul de la part de Léa :** `(1200 * 40%) + (600 / 2) + 200 = 480 + 300 + 200 = 980 €`

* **Position Nette :**
    * **Alex :** `3000€ (revenu) - 1520€ (part) = 1 480 €`
    * **Léa :** `2000€ (revenu) - 980€ (part) = 1 020 €`

#### c. Précision sur la Répartition Réelle : la Transaction Fait Foi

Lors de l'analyse des dépenses réelles, la répartition appliquée est **toujours celle spécifiée dans la transaction elle-même**. Le mode de répartition par défaut d'un compte (ex: "Compte Commun EGAL") sert de **suggestion** pour pré-remplir le formulaire de saisie. Cependant, l'utilisateur peut le modifier pour chaque transaction, et c'est cette valeur finale qui est sauvegardée et utilisée dans tous les calculs de bilan.

---

### 3. Calcul des Versements Initiaux Recommandés

Cet outil traduit le budget planifié en actions concrètes : combien chaque personne doit virer sur les comptes communs pour couvrir les dépenses planifiées.

**Logique :**
1.  Pour chaque mode de répartition commun (PRORATA, EGAL), on additionne toutes les dépenses **planifiées** qui lui sont associées.
2.  On calcule la contribution de chaque personne à ce total en utilisant le **taux de prorata planifié** pour le mois.

**Exemple (basé sur le budget de Juin, prorata 60/40) :**
* **Dépenses planifiées en PRORATA :** Loyer (1200€) + Assurances (100€) = **Total à financer : 1300€**
* **Dépenses planifiées en EGAL :** Courses (600€) + Internet (40€) = **Total à financer : 640€**

* **Versements recommandés :**
    * **Pour le pot PRORATA (1300€) :**
        * Alex doit virer : `1300 * 60% = 780 €`
        * Léa doit virer : `1300 * 40% = 520 €`
    * **Pour le pot EGAL (640€) :**
        * Alex doit virer : `640 / 2 = 320 €`
        * Léa doit virer : `640 / 2 = 320 €`

---

### 4. Calcul du Rééquilibrage Annuel Recommandé (par Pots)

C'est l'outil de clôture de période (ex: annuelle). Il ne raisonne plus en comptes physiques mais en **"pots" virtuels**, qui correspondent aux modes de répartition (`PERSONNEL Alex`, `PERSONNEL Léa`, `PRORATA`, `EGAL`). L'objectif est de s'assurer que toute la richesse nette du foyer se retrouve dans les pots personnels, en laissant les pots communs à zéro.

#### Étape 1 : Calculer la Richesse Nette Théorique de chacun

On calcule ce que chaque personne a réellement accumulé sur la période globale, en utilisant les **transactions réelles**.

**Formule :**
$$\text{Richesse Nette Réelle (Personne)} = \text{Total Revenus Réels (Personne)} - \text{Total Part Réelle (Personne) dans les Dépenses}$$
* Le taux de prorata utilisé ici est celui calculé sur la base des **revenus réels de toute la période**.

**Exemple (Annuel) :**
* Revenus réels sur l'année : Alex (36 000€), Léa (24 000€). Le prorata réel annuel est donc de 60/40.
* Part réelle d'Alex dans toutes les dépenses de l'année : 20 000€.
* Part réelle de Léa dans toutes les dépenses de l'année : 15 000€.

* **Richesse Nette Théorique Alex :** `36000 - 20000 = 16 000 €`
* **Richesse Nette Théorique Léa :** `24000 - 15000 = 9 000 €`

#### Étape 2 : Définir les Soldes Cibles des Pots

L'état idéal est que la richesse de chacun soit dans son pot personnel respectif.

* **Pot `PERSONNEL (Alex)` (Cible) :** 16 000 €
* **Pot `PERSONNEL (Léa)` (Cible) :** 9 000 €
* **Pot `EGAL` (Cible) :** 0 €
* **Pot `PRORATA` (Cible) :** 0 €

#### Étape 3 : Calculer les Soldes Réels des Pots

On agrège les soldes de tous les comptes physiques en les ventilant dans leurs pots respectifs.

**Exemple de comptes et de leurs soldes réels en fin d'année :**
* Compte Boursorama Alex (associé au pot `PERSONNEL (Alex)`) : **15 500 €**
* Compte SG Léa (associé au pot `PERSONNEL (Léa)`) : **9 200 €**
* Compte Commun A (associé au pot `PRORATA`) : **100 €**
* Compte Commun B (associé au pot `PRORATA`) : **-50 €** (découvert)
* Compte Commun C (associé au pot `EGAL`) : **250 €**

**Calcul des soldes réels des pots :**
* **Pot `PERSONNEL (Alex)` :** 15 500 €
* **Pot `PERSONNEL (Léa)` :** 9 200 €
* **Pot `PRORATA` :** `100€ + (-50€) = 50 €`
* **Pot `EGAL` :** 250 €

#### Étape 4 : Calculer l'Écart (Delta) pour Chaque Pot

**Formule :** `Delta = Solde Réel du Pot - Solde Cible du Pot`

* **Pot `PERSONNEL (Alex)` :** `15500 - 16000 = -500 €` (il manque 500€)
* **Pot `PERSONNEL (Léa)` :** `9200 - 9000 = +200 €` (il y a 200€ en trop)
* **Pot `PRORATA` :** `50 - 0 = +50 €` (il y a 50€ en trop)
* **Pot `EGAL` :** `250 - 0 = +250 €` (il y a 250€ en trop)

#### Étape 5 : Générer les Virements de Rééquilibrage

On identifie les pots avec un surplus (sources) et ceux avec un déficit (puits), puis on génère les virements pour tout remettre à l'équilibre.

* **Sources (argent en trop) :**
    * Pot `PERSONNEL (Léa)` (+200€)
    * Pot `EGAL` (+250€)
    * Pot `PRORATA` (+50€)
* **Puits (argent manquant) :**
    * Pot `PERSONNEL (Alex)` (-500€)

* **Virements recommandés pour rééquilibrer :**
    1.  **Virement de 200 €** du **Pot `PERSONNEL (Léa)`** vers le **Pot `PERSONNEL (Alex)`**.
    2.  **Virement de 250 €** du **Pot `EGAL`** vers le **Pot `PERSONNEL (Alex)`**.
    3.  **Virement de 50 €** du **Pot `PRORATA`** vers le **Pot `PERSONNEL (Alex)`**.

Après ces opérations, chaque pot virtuel atteint son solde cible. L'application présente ces virements de "pot à pot", laissant l'utilisateur libre de choisir les comptes physiques à utiliser pour les réaliser (par exemple, le virement de 250€ du pot `EGAL` peut être fait depuis le Compte Commun C vers le compte personnel d'Alex).Ne
