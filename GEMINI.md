Blueprint Fonctionnel Exhaustif de l'Application Budgétaire
1. Vision et Philosophie du Produit
1.1. L'Objectif : La Maîtrise Financière Proactive
L'application est un outil de pilotage financier personnel conçu pour un foyer (qu'il soit composé d'une ou deux personnes). Son but n'est pas de constater les dépenses passées, mais de donner une mission à chaque euro avant même qu'il ne soit dépensé. La méthodologie au cœur de l'outil est le budget base zéro.

1.2. Les Piliers Conceptuels
1.2.1. Le Budget Base Zéro : Chaque Euro a un Travail
Ce principe transforme la budgétisation d'un exercice de restriction en un acte de planification intentionnelle.

L'Équation d'Or : Revenus Planifiés - Toutes les Sorties Planifiées = 0 €. Atteindre cet équilibre est l'objectif principal de la phase de planification.

La Nature des "Sorties" : Ce terme est crucial. Il ne s'agit pas que des dépenses. Une "sortie" est toute affectation d'argent :

Dépenses Fixes : Loyer, abonnements, assurances...

Dépenses Variables : Alimentation, loisirs, shopping...

Remboursements : Crédits, dettes...

Épargne et Investissement : C'est une dépense planifiée, pas ce qu'il reste à la fin. L'utilisateur décide "Je vais dépenser 300 € en épargne" comme il déciderait de dépenser 500 € en courses.

Le Gardien du Temple : L'indicateur visuel "Reste à allouer" est omniprésent durant la planification. Il guide l'utilisateur et ne le laisse pas terminer tant que le solde n'est pas nul.

1.2.2. La Collaboration Financière : La Gestion à Deux Intelligente
L'outil est pensé pour la complexité des finances d'un couple, où coexistent des comptes personnels et communs.

Les Modes de Répartition : Chaque ligne budgétaire (dépense ou épargne) se voit assigner une règle de partage :

Personnel : La charge financière incombe à 100% à l'une des deux personnes. Parfait pour les dépenses personnelles ou l'épargne individuelle.

Égalitaire (EGAL) : La charge est divisée à 50/50, indépendamment des revenus. Idéal pour les projets ou les postes de dépenses que le couple souhaite partager équitablement.

Au Prorata (PRORATA) : La charge est divisée en fonction du poids des revenus de chacun dans le revenu total du foyer. C'est le mode le plus juste pour les grandes dépenses communes (loyer, charges), car il respecte la capacité de contribution de chacun. Ce calcul est dynamique et s'adapte aux revenus planifiés ou réels (voir section 6).

1.2.3. Le Cycle Temporel : L'Intégrité du Plan
L'application impose un cycle mensuel rigoureux pour garantir l'intégrité de la planification.

Phase de Planification (Mode "Édition") : En début de mois, l'utilisateur est libre de construire son budget. C'est une phase de réflexion et d'arbitrage.

Phase de Suivi (Mode "Verrouillé") : Une fois le budget finalisé, l'utilisateur le "verrouille". Cet acte est symbolique et fonctionnel : il transforme l'interface de planification en un tableau de bord de suivi. Le plan devient la référence immuable à laquelle chaque transaction réelle sera comparée. Cette discipline empêche les ajustements "à la volée" qui diluent la stratégie budgétaire et force une analyse objective des écarts en fin de mois.

2. Le Parcours Utilisateur et le Cycle d'Utilisation Mensuel
L'expérience utilisateur s'articule autour d'un cycle mensuel récurrent.

Configuration Initiale (Une seule fois) : L'utilisateur se rend dans l'onglet "Configuration". Il y définit les fondations de son système : son nom et celui de son partenaire, la liste de ses comptes bancaires (en précisant leur nature : personnel, commun égalitaire, commun au prorata), et personnalise ses catégories de dépenses pour qu'elles reflètent son style de vie.

Planification Mensuelle (Début de mois) : L'utilisateur va dans l'onglet "Planification". Il clique sur "Déverrouiller". Il liste alors tous ses revenus attendus et toutes ses sorties prévues, en affectant un montant et un mode de répartition à chaque ligne. Il ajuste les montants jusqu'à ce que l'indicateur "Reste à allouer" affiche 0,00 €. Une fois satisfait, il clique sur "Verrouiller".

Saisie des Opérations (Au quotidien) : Au fur et à mesure que le mois avance, l'utilisateur enregistre chaque opération :

Revenus et Dépenses : Dans l'onglet "Transactions", il utilise le formulaire simple pour enregistrer les entrées et sorties d'argent, en précisant qui a payé et depuis quel compte.

Virements Internes : Dans l'onglet "Bilan Annuel", un formulaire dédié permet de tracer les mouvements d'argent entre ses propres comptes, qui n'affectent pas la richesse globale.

Suivi et Pilotage (En continu) : L'utilisateur consulte régulièrement l'onglet "Tableau de Bord". Le module "Budget Restant ce Mois-ci" est son principal outil de pilotage : il voit en temps réel, pour chaque catégorie, s'il est en avance (vert) ou s'il a dépassé son budget (rouge). La vue "Planification" (maintenant verrouillée) lui offre la même information détaillée.

Analyse et Rééquilibrage (Fin de mois / Fin d'année) : L'utilisateur se rend dans l'onglet "Bilan Annuel".

Il analyse ses tendances de dépenses grâce aux graphiques et à l'"Analyse Annuelle" détaillée.

Il consulte le module de "Rééquilibrage des Comptes". L'application lui indique précisément les virements à effectuer entre ses comptes physiques pour que la situation réelle corresponde à la situation théorique (par exemple, pour que l'épargne nette de chaque personne soit bien sur son compte personnel).

3. Les Entités Fonctionnelles : Les Briques de Votre Budget
3.1. Vos Paramètres
Personnes : Les deux membres du foyer. Leur nom est utilisé partout dans l'application pour personnaliser l'expérience.

Comptes : La représentation de vos comptes bancaires réels. Chaque compte a une "règle de partage" par défaut qui détermine comment les dépenses qui y sont faites sont réparties.

Catégories : Votre plan de classement personnel. L'application propose une structure par défaut (Type > Catégorie > Sous-catégorie) que vous pouvez entièrement personnaliser pour qu'elle corresponde à vos habitudes de vie.

3.2. Le Budget (Le Plan)
C'est votre feuille de route financière pour un mois donné. C'est une liste d'intentions. Chaque ligne représente une allocation d'argent à un poste précis (une sous-catégorie), avec un montant et une règle de partage.

3.3. Les Transactions (Le Réel)
C'est le journal de bord de votre argent. Chaque transaction est un événement financier réel qui a eu lieu. Elle est immuable et factuelle. La comparaison entre le Budget et les Transactions est le cœur de l'analyse.

4. Fonctionnement Détaillé des Écrans
4.1. L'Écran "Tableau de Bord"
C'est votre cockpit de suivi mensuel.

Filtres : Permettent de se concentrer sur les finances de tout le foyer, d'une seule personne, ou sur l'activité d'un ou plusieurs comptes spécifiques. L'ensemble de la vue se met à jour instantanément.

Indicateurs Clés (Cartes de résumé) : Donnent une vision macro des flux du mois en cours (basée sur les transactions filtrées) :

Revenus : Le total des entrées d'argent.

Dépenses : Le total des sorties de type "dépense".

Épargne Totale : Le montant réellement mis de côté, calculé comme Revenus - Dépenses.

Taux d'Épargne : Le pourcentage des revenus qui a été transformé en épargne.

"Budget Restant ce Mois-ci" : Le composant d'analyse hiérarchique qui montre, pour chaque poste de dépense, l'écart entre le planifié et le réel. Il permet de répondre à la question "Combien me reste-t-il à dépenser pour les courses ce mois-ci ?".

Graphiques :

"Répartition des Sorties" (Circulaire) : Montre visuellement où va votre argent ce mois-ci (quelle part pour le logement, l'alimentation, l'épargne, etc.).

"Bilan par Personne" (Barres empilées) : Une visualisation puissante qui montre, pour chaque personne, la composition de ses revenus : quelle part a servi à payer les dépenses communes, quelle part pour ses dépenses personnelles, et quelle part a été transformée en épargne.

4.2. L'Écran "Planification"
C'est l'atelier où vous construisez votre budget.

Mode Édition :

L'interface est une série de tableaux où chaque ligne est un champ de formulaire. L'expérience est conçue pour être fluide et rapide.

L'utilisateur peut ajouter des lignes pour des dépenses imprévues ou des objectifs d'épargne spécifiques.

Panneau de Synthèse :

Le "Reste à allouer" est l'indicateur le plus important. Il doit être à zéro pour que le budget soit considéré comme complet.

Les "Versements Initiaux" est un outil d'aide à l'action : il traduit le budget en actions concrètes en indiquant "Personne 1 doit virer X € sur le compte commun, Personne 2 doit virer Y €".

Mode Suivi (Verrouillé) :

L'interface se transforme et affiche le composant d'analyse hiérarchique, identique à celui du tableau de bord. Cela permet à l'utilisateur de suivre sa progression directement depuis l'écran où il a défini son plan.

4.3. L'Écran "Bilan Annuel"
C'est l'écran de la prise de recul et de l'analyse stratégique.

Indicateurs Clés Annuels : Fournissent les grands totaux de l'année pour identifier les tendances de fond.

"Analyse Annuelle des Dépenses" : Le même composant d'analyse hiérarchique, mais alimenté avec les données de toute l'année. C'est l'outil ultime pour répondre à des questions comme "Combien avons-nous réellement dépensé en restaurants cette année par rapport à ce que nous avions prévu en moyenne ?".

Graphiques Annuels :

"Flux Mensuels" (Barres groupées) : Permet de visualiser la saisonnalité de vos finances. On y voit les mois de grosses dépenses (vacances, impôts) et les mois de forts revenus (primes).

"Composition des Dépenses" (Circulaire) : Montre la structure de vos dépenses sur le long terme.

Le Rééquilibrage : C'est un outil de clôture. Il fait l'inventaire de l'argent sur chaque compte et le compare à la "propriété" théorique de cet argent. Il génère ensuite une liste de virements "pour remettre les compteurs à zéro", s'assurant que l'argent de chacun est bien sur le compte de chacun.

5. Le Moteur de Calcul : La Logique sous le Capot
5.1. Le Calcul du Taux d'Épargne
La philosophie est que tout ce qui n'est pas une dépense est de l'épargne.

Épargne Totale = Total des Revenus - Total des Dépenses (tous types confondus)

Taux d'Épargne = (Épargne Totale / Total des Revenus)

5.2. Le Calcul Dynamique du Prorata
C'est un des calculs les plus importants.

Lors de la Planification : Le prorata est basé sur les revenus planifiés dans le budget du mois. Si Personne 1 prévoit 3000€ et Personne 2 2000€, le prorata est de 60/40.

Lors de l'Analyse du Réel (Dashboard, Bilan) : Le prorata est basé sur les revenus réellement perçus durant la période. Si Personne 1 a finalement touché une prime et a eu 4000€ de revenus, le prorata réel pour le mois sera de 66.7/33.3, et sa contribution aux dépenses communes sera recalculée en conséquence.

5.3. L'Algorithme de Rééquilibrage Annuel
Cet algorithme répond à la question : "À la fin de l'année, qui doit de l'argent à qui, et comment régler les comptes ?".

État des Lieux Réel : L'algorithme calcule d'abord le solde final de chaque compte bancaire physique.

Calcul de la Propriété Théorique : Il calcule ensuite la richesse nette que chaque personne a générée sur la période (ses revenus réels - sa part de toutes les dépenses réelles). C'est l'argent qui lui "appartient" théoriquement.

Définition de la Cible : L'état idéal est que les comptes communs soient à 0€ (car ils ne servent qu'au transit) et que la richesse nette de chaque personne soit sur son compte personnel principal.

Identification des Écarts : L'algorithme compare la situation réelle à la situation cible pour chaque compte. Il identifie les comptes qui ont "trop" d'argent (sources) et ceux qui n'en ont "pas assez" (puits).

Génération des Solutions : Il calcule la série de virements la plus simple pour que l'argent des sources comble les déficits des puits, jusqu'à ce que tous les comptes atteignent leur cible. Il présente cette liste de virements à l'utilisateur comme une "to-do list" pour clôturer la période.

6. Catalogue Exhaustif des Actions Utilisateur et de Leurs Conséquences
Cette section détaille chaque interaction possible et ses impacts sur le système.

6.1. Actions dans l'Écran "Configuration"
Action : Modifier le nom de Personne 1 ou Personne 2.

Interface : L'utilisateur modifie le texte dans le champ de saisie correspondant.

Impact sur l'État : Lors de la sauvegarde, la valeur correspondante dans le tableau config.people est mise à jour.

Conséquences en Cascade : L'application doit rechercher et remplacer l'ancien nom par le nouveau dans toutes les chaînes de caractères de l'état où il apparaît :

Dans les modes de répartition (config.repartitionModes) : "Personnel (Ancien Nom)" devient "Personnel (Nouveau Nom)".

Dans les noms de comptes (config.accounts).

Dans le champ payer de toutes les transactions.

Dans les modes de répartition de toutes les lignes de tous les budgets.

L'ensemble de l'interface est rafraîchi pour afficher le nouveau nom partout (filtres, graphiques, tableaux, etc.).

Action : Ajouter un compte.

Interface : L'utilisateur clique sur "Ajouter un compte". Une nouvelle ligne de formulaire apparaît avec un nom par défaut ("Nouveau Compte") et une répartition par défaut ("EGAL").

Impact sur l'État : Un nouvel objet { name: "Nouveau Compte", repartition: "EGAL" } est ajouté au tableau config.accounts.

Conséquences en Cascade : Le nouveau compte devient immédiatement disponible dans toutes les listes déroulantes de comptes des formulaires de transaction et de virement. Il sera pris en compte dans le prochain calcul de rééquilibrage.

Action : Modifier un compte (nom ou répartition).

Interface : L'utilisateur modifie le nom ou sélectionne une nouvelle répartition dans la liste déroulante.

Impact sur l'État : Lors de la sauvegarde, les propriétés name ou repartition de l'objet correspondant dans config.accounts sont mises à jour.

Conséquences en Cascade : Si le nom a changé, toutes les occurrences de l'ancien nom dans state.transactions (champs payer et account) doivent être mises à jour. La logique de répartition pour toutes les futures analyses de dépenses sur ce compte sera modifiée.

Action : Ajouter/Modifier/Supprimer une (sous-)catégorie.

Interface : L'utilisateur modifie les champs de texte dans la section des catégories.

Impact sur l'État : Ajoute, modifie ou supprime les chaînes de caractères correspondantes dans l'arbre config.categories.

Conséquences en Cascade : Les listes déroulantes de catégories/sous-catégories dans les formulaires de transaction sont mises à jour. Les transactions et budgets existants liés à une catégorie supprimée peuvent devenir "orphelins" (l'application doit gérer ce cas gracieusement, par exemple en affichant le nom supprimé sans permettre de le ré-assigner).

6.2. Actions sur les Transactions et Virements
Action : Ajouter une transaction ou un virement.

Interface : L'utilisateur remplit un formulaire et clique sur "Ajouter".

Impact sur l'État : Un nouvel objet est créé et ajouté au tableau state.transactions.

Conséquences en Cascade : Toutes les vues qui dépendent des transactions sont immédiatement mises à jour : les cartes de résumé, les graphiques, les tableaux de suivi, le calcul de rééquilibrage. L'historique des transactions est mis à jour.

Action : Modifier ou Supprimer une transaction/virement.

Interface : L'utilisateur clique sur une ligne dans un historique, ce qui ouvre une modale pré-remplie. Il modifie les données et sauvegarde, ou clique sur "Supprimer".

Impact sur l'État : L'objet correspondant dans state.transactions est mis à jour ou supprimé du tableau.

Conséquences en Cascade : Identique à l'ajout, l'ensemble de l'application est recalculé et rafraîchi pour refléter le changement.

6.3. Actions dans l'Écran "Planification"
Action : Verrouiller / Déverrouiller le budget.

Interface : L'utilisateur clique sur le bouton. L'icône et le texte changent. L'affichage principal bascule entre la vue d'édition (tableaux de formulaires) et la vue de suivi (analyse hiérarchique).

Impact sur l'État : La valeur booléenne de state.planningLocked[moisCourant] est inversée.

Conséquences en Cascade : Aucune, l'impact est purement visuel et fonctionnel pour cet écran.

Action : Modifier une ligne budgétaire (en mode édition).

Interface : L'utilisateur modifie un montant, une description, une catégorie ou une répartition.

Impact sur l'État : La propriété correspondante de l'objet dans state.budgets[moisCourant] est mise à jour.

Conséquences en Cascade : Le panneau de synthèse (Reste à allouer, Versements initiaux) est recalculé et mis à jour en temps réel.

6.4. Actions Globales
Action : Naviguer entre les mois.

Interface : L'utilisateur clique sur les flèches de navigation. Le titre du mois change.

Impact sur l'État : La valeur de state.currentMonth est mise à jour.

Conséquences en Cascade : C'est une action majeure. L'ensemble des données affichées sur les vues Dashboard, Transactions et Planning est entièrement recalculé et rafraîchi pour correspondre au nouveau mois sélectionné.

Action : Appliquer un filtre sur le Tableau de Bord.

Interface : L'utilisateur clique sur un bouton de personne ou coche/décoche un compte.

Impact sur l'État : L'objet state.dashboardFilters est mis à jour.

Conséquences en Cascade : La fonction getFilteredDashboardData est ré-exécutée, et tous les composants de la vue `Dashboard
