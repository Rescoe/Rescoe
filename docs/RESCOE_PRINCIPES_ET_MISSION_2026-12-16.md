# RESCOE — principes fondamentaux et mission de consolidation

Décisions exprimées par le propriétaire le 16 décembre 2026. À lire avant toute intervention produit sur RESCOE et Néo-RESCOE. Les principes ci-dessous remplacent les intentions antérieures contradictoires ; les détails techniques proposés restent à vérifier par l’audit.

## 1. Simplicité d’utilisation

La complexité doit être absorbée par le logiciel, pas reportée sur le visiteur. Réduire les choix simultanés, les boutons, les pages et les étapes ; conserver les fonctions dans des emplacements compréhensibles et les révéler au moment utile.

Le parcours principal est un fil continu d’œuvres avec chargement progressif au défilement. Conserver la position de lecture après ouverture d’une fiche, proposer des liens partageables, assurer le fonctionnement au clavier et offrir une commande de chargement accessible. Le défilement ne doit pas rendre le pied de page inaccessible ni multiplier les requêtes. Préférer une pagination par curseur et un ordre stable, avec déduplication.

Cette décision remplace l’interdiction antérieure du « fil sans fin ». Elle n’impose ni classement par popularité, ni mécanismes de captation de l’attention. La galerie officielle conserve une sélection éditoriale ; quand elle est entièrement parcourue, afficher sa fin sans inventer des œuvres ni mélanger silencieusement le playground.

## 2. Tout le monde est un artiste

RESCOE reconnaît chaque personne dans sa capacité à créer. L’adhésion reconnaît la personne comme artiste au sein de l’association, sans examen de niveau, de pratique ou de carrière. La sélection porte sur les œuvres et leur présentation dans un contexte, jamais sur la légitimité de la personne à être artiste.

Cette reconnaissance associative ne crée pas automatiquement un statut administratif, fiscal ou social d’artiste-auteur. RESCOE accompagne les démarches et fournit des ressources générales datées, en complément des organismes compétents, sans promettre une validation administrative automatique.

## 3. Espaces et rôles

- Espace artiste : profil, pratiques, ville/région choisies, œuvres, brouillons, collections, collaborations et historique d’activité.
- Espace de curation : propositions, décisions motivées, accrochages et programmation ; accessible aux personnes mandatées. Ne pas multiplier les applications ou les navigations pour matérialiser cette séparation.
- Galerie officielle Néo-RESCOE : œuvres sélectionnées, rencontres, accompagnement et soutien de l’association.
- Playground RESCOE : création et publication expérimentales, antenne NFT facultative. Une publication ou un achat n’entraîne pas une sélection officielle.

Favoriser les collaborations selon pratiques, intentions et proximité géographique déclarée volontairement. Permettre aussi la découverte d’autres disciplines. Expliquer les suggestions et laisser choisir les critères ; ne pas exiger d’adresse précise ni de géolocalisation.

## 4. Crypto facultative et patrimoine artistique

Aucun portefeuille nécessaire pour découvrir la galerie ou être reconnu comme artiste par RESCOE. La publication NFT est un choix explicite, accompagné si nécessaire. L’association assure une médiation ; la conservation de fonds, de clés ou l’exécution de transactions pour autrui ne découle pas automatiquement de ce principe et nécessite un cadrage distinct.

Priorité : terminer le chantier on-chain du playground avant la refonte majeure de Néo-RESCOE. Repartir des contrats et règles existants, en vérifier la sécurité et réduire les dépendances, notamment IPFS/Pinata et Moralis.

Définition testable de l’objectif on-chain : les octets nécessaires à restituer l’œuvre publiée, ses métadonnées et ses dépendances de rendu doivent être récupérables depuis la chaîne, sans IPFS, Pinata ou serveur RESCOE. Une simple empreinte ou une URL ne satisfait pas ce critère. Vérifier également qui peut modifier les données ou les pointeurs et si un scellement explicite est requis.

Ce principe vise le patrimoine artistique publié, pas les courriels, données fiscales, messages privés ou autres données personnelles. Le site et ses caches peuvent rester hors chaîne et doivent être reconstruisibles. Base, son accès RPC et les outils de rendu restent des dépendances à documenter.

Les formats/taille admis devront résulter de mesures réelles de coût. Ne pas promettre du stockage intégral économique pour toute photo ou vidéo. Conserver les originaux ; toute optimisation artistique destructive nécessite un choix explicite de l’auteur.

## 5. Insectes et identité visuelle

Conserver choix de l’insecte, évolution et autres fonctions existantes. Les placer au second plan, dans le profil ou un espace de jeu identifiable. Les œuvres deviennent centrales.

Créer une parenté visuelle avec Néo-RESCOE tout en indiquant clairement « Playground — publication libre ». Des différences visuelles subtiles accompagnent cette indication, sans être l’unique moyen de distinguer les espaces. La refonte doit être progressive et préserver les parcours et adresses utiles.

## 6. Éléments retrouvés pour la reprise

- Dépôt applicatif `Rescoe`, branche locale `fix/client-rpc-boucle` ; des changements préexistants sont présents et doivent être préservés.
- Branches disponibles localement : `integration/securite-front`, `origin/claude/upbeat-gates-1dliug`, `origin/claude/compassionate-edison-gecvpi`, `perf/rpc-multicall`. Examiner leur contenu et leur compatibilité avant toute intégration ; leur existence ne prouve pas qu’elles sont intégrées ni à jour.
- Le rapport `ETAT_DES_LIEUX_RESCOE_2026-11-13.md` décrit des durcissements et tests non intégrés à sa date. Revalider ses constats.
- La note historique du vault `01 - Projets/Rescoe.md` signale un décalage ABI/contrat déployé et une incohérence de prix d’adhésion. Reproduire sur fork ou simulation avant correction ; ne pas reprendre les montants historiques comme tarifs actuels.
- Le répertoire voisin `HardhatRescoe` contient plusieurs générations de sources mais n’est pas un dépôt Git autonome détecté. Identifier les sources réellement reproductibles, leurs dépendances et leur lien avec les adresses déployées.
- `src/hooks/Moralis/UserTransactionsFeed.tsx` est un point d’entrée pour examiner l’historique d’activité. Sa présence ne démontre ni l’exhaustivité ni la justesse fiscale de l’analyseur.
- Lecture du 16 décembre : ce composant contient une conversion USD/EUR fixe à `0.92` et un prix historique de secours à `2926.4`. Ces approximations doivent être supprimées des montants présentés comme justificatifs ; afficher une valorisation manquante plutôt qu’inventer un cours historique.
- Règles de création de collections : les contrats examinés utilisent notamment des droits/points. Extraire les règles du vault, du code et du déploiement dans une matrice ; ne pas inventer un quota annuel. Tout désaccord entre ces sources doit être exposé avant modification.

## 7. Mission proposée pour Astra 6.3

La session est souhaitée par le propriétaire, après clarification de la pipeline. La disponibilité du modèle n’est pas vérifiée et ce document ne constitue pas un lancement.

### A — État reproductible et audit de sécurité

Cartographier application, branches de sécurité, contrats, ABI, adresses, réseaux, rôles, coûts et règles métier. Prouver la correspondance sources compilées/bytecode lorsque possible ; sinon documenter ce qui manque. Établir un état de test avant toute refonte.

Auditer contrôles d’accès, relayer, signature et rejeu, réentrance, autorisations de mint, plafonds d’éditions, droits de collection, renouvellement, répartition/retrait des fonds, mises à jour et pouvoirs administrateur, stockage, contenu actif, limites de taille et routes serveur. Pour chaque anomalie : preuve, gravité, correction et test de non-régression. Un audit assisté par IA n’est pas une certification ni un audit externe indépendant.

### B — On-chain et indépendance des services

Finaliser les contrats nécessaires ; conserver ceux qui sont valides. Prouver la restitution d’œuvres sans services propriétaires, y compris couverture, métadonnées et moteur de rendu. Réduire Moralis par lecture des contrats et indexation des événements, avec curseurs persistants, reprise, confirmations, gestion des réorganisations, cache et index reconstruisible. Changer simplement l’URL RPC ne remplace pas un service d’indexation.

Pour les œuvres historiques IPFS : inventorier, vérifier les octets et les droits, préparer une stratégie collection par collection. Ne pas retirer les lectures anciennes avant migration vérifiée. Un contrat non modifiable peut imposer une collection de remplacement avec provenance et consentement, pas une réécriture rétroactive.

### C — Recette complète sans argent réel

Sur réseau local/fork puis testnet : adhésion et renouvellement → droits de collection → création → stockage → mint → mise en vente → achat → retrait/répartition → historique/export. Tester annulations, erreurs réseau, mauvaise chaîne, échec du relayer, doublons, limites et utilisateur non autorisé. Conserver une matrice des règles annuelles prouvées.

### D — Historique utile à la comptabilité

Séparer vente d’œuvre, royalties, achat, transfert personnel, frais réseau, remboursement et conversion de crypto ; ne pas assimiler chaque transfert à une recette. Enregistrer transaction, bloc, date, parties, contrat/token, montant et devise, frais, brut/net et justificatifs disponibles.

Prévoir export CSV et journal réconciliable, valorisation EUR horodatée avec source de taux et indication explicite des taux manquants. Distinguer encaissement artistique et éventuelle cession ultérieure de crypto. Signaler les opérations externes et portefeuilles non couverts. L’outil aide le comptable ; il ne promet ni déclaration complète automatique ni absence de litige avec l’Urssaf.

Références pour le cadrage : https://www.secu-artistes-auteurs.fr/artiste-auteur/mon-activite-artistique/debut-dactivite/les-demarches-pour-debuter-son-activite et https://www.impots.gouv.fr/particulier/questions/comment-declarer-les-plus-ou-moins-values-sur-cessions-dactifs-numeriques . Faire valider les catégories selon l’activité réelle.

### E — Parcours et performances

Construire le fil d’œuvres et un parcours guidé de publication, sans multiplier les réglages initiaux. Reporter wallets, éditeurs lourds et visualisations secondaires hors du chargement initial lorsque possible. Mesurer temps d’affichage, volume chargé et nombre d’appels avant/après. Vérifier mobile, clavier, retour au fil et états d’attente/erreur. Préserver les insectes et tester les parcours conservés.

### F — Décision de déploiement et première collection

Ne pas décider d’un redéploiement total par défaut. Présenter les contrats à conserver/remplacer, la migration des membres/œuvres et droits, les adresses, les paramètres, la propriété administrative et les coûts estimés. Les essais locaux doivent précéder toute transaction réelle.

Le propriétaire dispose de **20 USD d’ETH au maximum**. Ce montant est un plafond total, pas une garantie de faisabilité ni un montant à consommer. Inclure déploiements, stockage, configuration, mint, achats d’essai, gas du relayer et transactions échouées ; tenir compte des frais L1/L2 et de la variation ETH/USD. Prévoir une marge ; arrêter avant de dépasser le reliquat. Aucun abonnement payant supplémentaire implicite.

Avant la première transaction réelle, produire une proposition concrète chiffrée, les résultats des tests et les éléments de la collection : œuvre autorisée, titre, licence, nombre d’éditions, prix et destinataires. L’œuvre et les paramètres ne sont pas fournis dans cette conversation. La validation finale porte sur ces éléments, pas sur une autorisation générale d’auditer. Ne jamais demander la phrase de récupération ou la clé privée ; les signatures passent par le portefeuille du propriétaire.

## 8. Boucle d’amélioration et preuves de fin

Observer un parcours → nommer un problème → corriger de façon limitée → tester → vérifier mobile/clavier → consigner la preuve. Priorité à sécurité, intégrité des œuvres, intégrité financière et simplicité, dans cet ordre. Fixer un budget et un nombre de cycles avant exécution ; pas de refonte permanente ni d’ajout de fonctions sans besoin démontré.

Terminé signifie : règles de collections explicites et testées ; absence d’anomalie critique/haute non résolue sur le périmètre de lancement ; restitution on-chain démontrée ; recettes transactionnelles réussies ; historique réconcilié ; coûts compatibles ; parcours lisible ; décision de déploiement documentée. Indiquer clairement les limites restantes.

## 9. Stripe — clarification du propriétaire

Le message communiqué le 16 décembre indique que l’onramp est prête, que la capacité de prélever des paiements est en pause depuis le 7 mars 2026 et qu’il faut contacter le support pour les paiements fiat. Cela ne démontre pas une interdiction définitive de l’activité, ni une activation actuelle du fiat. Le propriétaire prend en charge ce contact. Ne pas bloquer l’audit et les essais locaux du playground sur cette démarche.
