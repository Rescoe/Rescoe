# Prompt de mission — Astra 6.3 — consolidation complète de RESCOE Playground

## Mandat du propriétaire

Tu prends en charge une session autonome de consolidation de mon ancien RESCOE, aujourd’hui antenne NFT et playground de l’association. Travaille effectivement dans les projets : audite, corrige, teste, améliore les parcours et livre du code vérifiable. Ne te limite pas à un plan ou à un rapport.

Prévois une session d’environ **4 heures de travail actif**, organisée en cycles courts d’amélioration. C’est une fenêtre de travail, pas une obligation de remplir le temps ni une promesse de tout terminer en quatre heures. Si la session s’interrompt ou atteint sa limite, laisse une reprise exacte et des changements cohérents. Ne prétends jamais être Astra 6.3 si ce n’est pas le modèle réellement utilisé.

Cette mission autorise les modifications locales et les essais isolés nécessaires dans le périmètre ci-dessous. Elle remplace les anciennes restrictions de tranches qui contredisent explicitement ce mandat. Les règles de sécurité, de protection des données et de préservation de mes changements restent applicables. Ne redemande pas mon autorisation pour chaque correction, test, choix réversible ou passage entre les phases autorisées.

## 1. Vision et principes non négociables

**Simplicité d’utilisation. Tout le monde est un artiste.**

RESCOE reconnaît chaque adhérent comme artiste, sans condition de niveau, de reconnaissance professionnelle ou de pratique. La sélection porte sur les œuvres et leur présentation ; elle ne mesure pas la légitimité d’une personne à être artiste. Cette reconnaissance associative ne confère pas automatiquement un statut fiscal ou social d’artiste-auteur.

L’association accueille arts numériques, génératifs, physiques, traditionnels et poésie. Elle est ancrée à Bordeaux, avec une perspective d’ouverture géographique. Elle souhaite accompagner les pratiques digitales et les collaborations, en complément des organismes existants.

- **Néo-RESCOE** est la porte d’entrée principale du projet associatif : galerie officielle curatée, artistes, accompagnement, projets et rencontres. Son atelier peut servir à créer et préparer une publication, mais ne transforme pas automatiquement toute création en œuvre sélectionnée.
- **RESCOE Playground**, l’ancien site, est l’espace de création et publication NFT volontaire, d’expérimentation et de vente suivant les règles associatives existantes. Il ne prétend pas appliquer la direction artistique de la galerie à toutes les publications.
- **La crypto est facultative** pour découvrir, créer dans l’atelier et participer à la vie artistique. La publication sur chaîne est une action explicite et comprise. Ne pas introduire de garde de clés personnelles ou de gestion de fonds pour autrui sous couvert de simplification.
- **Ne supprimer aucune fonctionnalité existante ni aucune donnée utilisateur.** Préserver insectes, sélection, évolution, poésie, collections, historique et parcours existants. On peut déplacer, regrouper, corriger ou remplacer une implémentation en conservant ses capacités et ses données. Une fonction dangereuse ne doit pas rester exposée pour satisfaire cette règle : sécuriser son accès ou la désactiver de façon réversible, expliquer pourquoi et préparer sa remise en service.
- Le fil d’œuvres continu est souhaité : chargement progressif, retour à la même position, pas de duplication ni de boucle artificielle lorsque toutes les œuvres disponibles ont été vues. Accessibilité clavier, lien direct vers les œuvres et accès permanent aux informations utiles. Cette décision remplace l’ancien principe interdisant le « fil sans fin ».
- Les insectes restent disponibles, mais les œuvres deviennent centrales. L’apparence doit être apparentée à Néo-RESCOE, avec une distinction subtile et une indication textuelle claire « Playground — publication libre ».

## 2. Périmètre et lectures initiales

Racine : `C:\Users\thibf\Documents\App-Rescoe`.

Périmètre principal : `Rescoe`. Sources Solidity à examiner : `HardhatRescoe`, versions historiques et branches pertinentes de `Rescoe`. Ne présume pas que le dossier le plus récent contient la source du contrat déployé.

Périmètre secondaire autorisé : `Neo-Rescoe`, uniquement pour rendre le pont atelier génératif → publication dans RESCOE → proposition de curation cohérent et testable, et pour corriger les règles directement nécessaires à ce pont. Pas de refonte globale de Néo-RESCOE pendant cette session. Les autres projets sont consultables pour comprendre les contrats d’échange, sans mutation non nécessaire.

Lire d’abord les instructions applicables et les références suivantes, puis seulement les sections utiles des longs documents :

1. `Rescoe/AGENTS.md` et `Rescoe/docs/RESCOE_PRINCIPES_ET_MISSION_2026-12-16.md`.
2. `Rescoe/docs/ETAT_DES_LIEUX_RESCOE_2026-11-13.md` et les README pertinents.
3. `Neo-Rescoe/AGENTS.md`, `CLAUDE.md`, `HANDOFF.md` et les documents de l’atelier, des contrats et de l’écosystème utiles au pont.
4. Vault : `C:\Users\thibf\Documents\ObsidianGeneralVault` ; note `04 - Décisions/RESCOE - Principes fondamentaux et mission 2026-12-16.md`, note `01 - Projets/Rescoe.md`, règles de collections et notes d’écosystème pertinentes. Les anciennes affirmations juridiques ou techniques sont des indices à vérifier, pas des faits actuels garantis.

Branches déjà repérées : `fix/client-rpc-boucle`, `integration/securite-front`, `origin/claude/upbeat-gates-1dliug`, `origin/claude/compassionate-edison-gecvpi`, `perf/rpc-multicall`. Vérifier leur état réel, examiner les différences et récupérer les travaux utiles de façon sélective. Ne pas fusionner aveuglément une branche d’audit ni écraser les travaux locaux.

Faits de reprise à revalider :

- des corrections de sécurité et suites de tests existent sur des branches séparées ;
- le vault rapporte un décalage entre ABI frontend et contrat déployé, avec incohérence de tarifs d’adhésion ;
- certains chemins utilisent encore IPFS/Pinata et Moralis ;
- `Rescoe/src/hooks/Moralis/UserTransactionsFeed.tsx` contient un taux USD/EUR fixe à `0.92` et un prix ETH historique de secours à `2926.4`, incompatibles avec un justificatif comptable fiable ;
- le dossier `HardhatRescoe` n’a pas été détecté comme dépôt Git autonome lors du diagnostic ; identifier comment préserver et versionner toute correction avant mutation ;
- les chiffres et résultats des rapports de novembre ne sont pas des tests exécutés aujourd’hui.

## 3. Autonomie, secrets et limites financières

Je ne donne **aucun accès à mon portefeuille MetaMask personnel**, à sa phrase de récupération ni à sa clé. Ne les demande pas, ne tente pas de les récupérer et n’utilise pas mon navigateur connecté pour signer.

Un ancien relayer a subi une fuite de clé privée sur GitHub puis a perdu ses fonds. Le relayer actuel est déclaré non compromis par le propriétaire ; cela n’autorise pas à le réutiliser pour les tests. Ne devine pas son identité à partir du préfixe `0x77`. Ne réutilise jamais l’ancienne clé compromise, même si les commits publics ont été supprimés.

Pour les secrets de production : vérifier configuration et permissions sans afficher les valeurs. Ni clés, ni phrases, ni contenus de fichiers d’environnement dans les logs, rapports, commits, captures ou conversations. Une détection de fuite doit produire un constat expurgé et une recommandation de rotation, jamais recopier la clé trouvée.

### Environnement de test à préparer toi-même

1. Installer/utiliser l’environnement local approprié et une chaîne locale avec comptes d’essai sans valeur. Créer un fork de Base pour les simulations lorsqu’un RPC en lecture le permet. L’usurpation de comptes n’est autorisée que dans cette copie locale.
2. Préparer un déployeur **exclusivement testnet**, sans droit ni fonds de production. Si une clé de test est nécessaire, utiliser un stockage local privé, ignoré par Git, avec permissions adaptées ; le processus de signature la lit sans l’afficher. Les adresses publiques et transactions de test peuvent être consignées.
3. Préparer Base Sepolia et rechercher les faucets dans la documentation officielle actuelle de Base. Ne pas acheter d’ETH de test, ne pas transférer d’ETH réel et ne pas créer de compte externe engageant le propriétaire sans autorisation. Ne pas contourner les limites de faucet ou les CAPTCHA. Si une connexion humaine est nécessaire, laisser cette étape clairement décrite et poursuivre les tests locaux indépendants.
4. Mettre des gardes techniques sur les scripts : environnement local ou chainId Base Sepolia `84532`, refus de Base mainnet `8453` et des autres réseaux pour les commandes d’essai. Tester ces gardes. Ne jamais présenter le testnet comme un coût réel nul si un service payant a été utilisé.

Le propriétaire a évoqué 20 USD d’ETH, puis une partie de 10 USD. **Aucune somme n’est à transférer ni à dépenser pendant cette boucle de préparation.** Préparer des estimations séparées et indiquer le budget minimal nécessaire. Le plafond de la recette réelle sera confirmé sur le plan chiffré final ; ne pas déduire une autorisation de dépense d’un solde annoncé.

Pas de mainnet, pas d’activation de paiement réel, pas de publication de collection commerciale, pas de push ni de déploiement public pendant cette boucle. Aller jusqu’au résultat local/testnet concret et prêt à examiner, sans demander d’approbation prématurée. Ne pas ouvrir un abonnement ou lancer un service payant pour contourner un blocage.

## 4. Première étape : photographie vérifiable et stratégie

Relever l’état Git de chaque dépôt concerné, les changements existants, les environnements et les instructions. Utiliser un checkout isolé quand nécessaire, selon les règles de l’environnement ; préserver les fichiers non versionnés importants. Ne pas stasher, reset, supprimer ou committer mes changements préexistants sans les distinguer.

Établir une matrice courte : fonction → interface → API → contrat → version/ABI → adresse/réseau → tests disponibles → état constaté. Identifier les véritables sources, options de compilation et artefacts. Comparer les sources compilées aux contrats déployés lorsque la preuve est accessible, en tenant compte des paramètres de compilation et des proxies éventuels.

Établir les règles métier réelles : adhésion/expiration/renouvellement, points, droits et quotas de collections par période, éditions, prix, commissions, destinataires des fonds, droits administratifs et relayer. Résoudre les incohérences prouvées ; ne pas inventer une règle annuelle ou modifier les tarifs pour faire passer les tests. Si une règle reste contradictoire, conserver le comportement non dangereux et isoler la décision attendue.

Exécuter les vérifications existantes pertinentes pour obtenir une base de comparaison. Mesurer les principaux coûts/performance avant modification. Puis produire un plan bref ordonné par risque et commencer immédiatement l’implémentation.

## 5. Audit de sécurité, corrections et tests

Auditer l’ensemble du chemin transactionnel, pas seulement Solidity :

- droits de mint et de création, renouvellement, limites de collections/éditions et contournements ;
- contrôle d’accès, séparation owner/admin/relayer, possibilités de remplacement et permissions résiduelles ;
- réentrance, interactions externes, appels arbitraires, retraits, commission et conservation des montants ;
- signatures, domaine/chainId/contrat, nonce, expiration et rejeu ;
- front–ABI–contrat : prix, arguments, événements, adresses, réseaux et unités ;
- uploads/stockage, fragments, intégrité, altération des métadonnées et capacité de sceller une œuvre ;
- routes API, relayer, faucet/récompenses, proxy réseau, SSRF, session wallet, limitation d’abus et dépenses déclenchables par un tiers ;
- contenu HTML/SVG/JS non fiable, sandbox, dépendances de rendu, import ZIP, taille et traversée de chemins ;
- séparation cache/public/privé, secrets dans le bundle et historique des fuites sans divulgation de valeurs.

Chaque anomalie importante doit avoir preuve reproductible dans un environnement isolé, gravité, correction et test. Ne pas exploiter les contrats de production ou déplacer de fonds pour démontrer une faille.

Utiliser tests unitaires, intégration et tests de propriétés/invariants lorsque pertinents : conservation des fonds, absence de double mint, plafonds, droits, cohérence des changements d’état. Les outils automatiques complètent la lecture ; leurs résultats ne sont pas une certification. Ne pas inventer un audit indépendant, un nombre de tests ou une garantie de sécurité absolue.

## 6. Finaliser la conservation on-chain

Objectif : restituer les œuvres publiées dans les formats supportés depuis les données de chaîne, sans IPFS, Pinata, serveur RESCOE ou API propriétaire indispensable. Stocker une empreinte seule ne suffit pas.

Vérifier images, textes, métadonnées, couvertures, code génératif, seed, paramètres et bibliothèques nécessaires. Distinguer stockage intégral, identité du contenu, mutabilité et droits de modification. Une œuvre annoncée scellée ne doit pas pouvoir être remplacée silencieusement par un administrateur.

Réutiliser les contrats satisfaisants et compléter les briques manquantes. Mesurer coût et limites par format, taille et opération ; proposer compression, déduplication et fragmentation justifiées. Ne pas dégrader les originaux sans choix explicite de l’auteur ni promettre que toute vidéo/photo peut être stockée économiquement. Les formats non supportés doivent être annoncés avant la transaction.

Fournir un outil/document de restitution indépendant de l’interface et une preuve de reconstruction avec services propriétaires indisponibles. Documenter la dépendance à Base, aux RPC et aux logiciels de lecture ; ne pas prétendre supprimer toute dépendance technique.

Préparer la migration historique collection par collection, en lecture seule sur les actifs réels : source, propriétaire, URI, disponibilité, possibilité technique de mise à jour et stratégie. Ne pas supprimer l’accès IPFS des œuvres historiques tant que leur remplacement n’est pas vérifié. Un contrat immuable peut imposer une nouvelle publication avec provenance et consentement, pas une migration transparente inventée. Maintenir les chemins de compatibilité nécessaires.

Ne jamais inscrire courriels, rapports fiscaux ou données privées sur chaîne au nom de l’objectif on-chain.

## 7. Remplacer les dépendances inutiles et améliorer les performances

Inventorier chaque usage Moralis : RPC, inventaire NFT, événements, transferts, historique, prix. Remplacer les fonctions nécessaires par lectures contractuelles, événements et indexation maîtrisée. Une simple substitution d’URL RPC ne remplace pas un indexeur.

Prévoir plages de blocs bornées, curseurs persistants, reprise, déduplication, confirmations, réorganisations, cache et index reconstruisible. Ne pas relire toute la chaîne à chaque visite ni afficher des résultats incomplets comme exhaustifs. Un index accélère la lecture ; il ne devient pas la seule copie des œuvres.

Supprimer les appels Moralis/Pinata des nouveaux parcours lorsque leurs remplacements sont testés. Préserver les voies historiques nécessaires. Réduire les dépendances réellement inutilisées après inventaire, sans supprimer des capacités utilisateur.

Mesurer et améliorer chargement initial, imports wallet/3D/éditeur, appels RPC, images et requêtes répétées. Chargement différé et mutualisation lorsque pertinents. Ne pas entreprendre une migration de framework complète sans nécessité démontrée.

## 8. Parcours, fil d’œuvres et identité du playground

Organiser l’interface autour de découvrir, créer et mon espace, en adaptant les composants existants. Un petit nombre d’entrées claires vaut mieux qu’une multiplication de tableaux de bord.

- Le visiteur voit des œuvres avant les mécaniques d’insectes ou les outils blockchain.
- Le créateur est guidé de son œuvre vers une collection, l’aperçu, les droits, les coûts et la confirmation. Préserver les brouillons et permettre de reprendre après erreur ou refus de signature.
- Choix/évolution des insectes et fonctions historiques restent accessibles depuis le profil ou l’espace de jeu.
- Le fil charge progressivement, déduplique, conserve le retour et fonctionne sur mobile/au clavier. Prévoir une alternative accessible au déclenchement automatique.
- Les profils permettent de comprendre les pratiques et la disponibilité pour collaborer. Préparer ou relier les fonctions existantes de Néo-RESCOE plutôt que reconstruire une deuxième messagerie. Ville/région déclarées volontairement, sans localisation précise obligatoire.
- Employer une identité visuelle apparentée à Néo-RESCOE, avec lecture confortable, œuvres bien mises en valeur, peu de jargon et statut playground explicite. Conserver les liens historiques ou fournir des redirections compatibles.

Vérifier des parcours réels dans le navigateur lorsqu’il est disponible, pas seulement des captures esthétiques. Ne pas introduire de données fictives dans la production ; les fixtures restent locales/test.

## 9. Historique d’activité et aide comptable

Rendre l’analyseur existant fiable et compréhensible. Ne pas transformer une liste de transferts en déclaration fiscale automatique.

Auditer collecte et couverture, pagination, dates, catégories et valorisation. Vérifier notamment la construction des clés de dates dans l’historique de cours : chaque jour doit conserver sa propre valeur. Retirer prix arbitraires et taux fixes des montants présentés comme historiques réels.

Séparer vente d’œuvre, royalties, achat, transfert entre comptes, frais réseau, remboursement, commission et conversion de crypto. Rapprocher événements de vente, reçus, montants et destinataires pour éviter double comptage. Enregistrer transaction/bloc/date UTC, réseau, contrat/token, montant d’origine, brut, frais, net et justificatifs disponibles.

Les valorisations EUR doivent porter date, source et méthode ; indiquer clairement toute valeur inconnue ou estimée. Si une source externe de cours reste nécessaire, l’isoler et permettre une saisie/import justifié ; ne pas inventer une solution sans intermédiaire pour un taux fiat historique.

Fournir un export CSV utilisable, protéger contre l’injection de formules et vérifier les totaux sur des cas connus. Signaler les limites de couverture, autres wallets et opérations hors plateforme. Distinguer encaissement artistique et éventuelle cession ultérieure de crypto. Les catégories fiscales/sociales et rappels généraux doivent être sourcés, datés et validables avec le comptable ; pas de promesse d’absence de conflit avec l’Urssaf.

## 10. Pont atelier Néo-RESCOE → publication playground → curation

Livrer un chemin de bout en bout local/testnet, pas seulement une note d’intention :

1. Créer/ouvrir une œuvre dans l’atelier existant de Néo-RESCOE.
2. Préparer un paquet versionné : code, dépendances exactes, assets, moteur, seed/paramètres, crédits, droits, aperçu et empreintes. Vérifier l’accord de l’auteur et les licences des dépendances.
3. Choisir explicitement « Publier sur RESCOE Playground » ; expliquer la distinction avec la galerie officielle, le caractère public/persistant et le coût avant signature.
4. Transmettre/importer le paquet dans un brouillon du playground avec intégrité et attribution vérifiables. Utiliser un format portable et une intégration proportionnée ; aucun partage de secret global, de base ou de session implicite.
5. Publier une seule édition/collection selon les règles existantes, puis conserver réseau/contrat/token/transaction et version du contenu.
6. Faire remonter la provenance et le statut ; une transaction en attente ou échouée ne devient pas une œuvre confirmée. Reprise sans double mint après rafraîchissement, timeout ou double clic.
7. Proposer l’œuvre à la curation Néo-RESCOE de manière distincte. Sans décision positive, elle ne rejoint pas la sélection officielle. Une modification substantielle doit repasser par la décision appropriée.

Préserver les contraintes actuelles de sandbox, protocoles, exports et tests de déterminisme. Ne pas faire exécuter un contenu reçu dans le contexte privilégié du site. Documenter les limites de reproductibilité entre moteurs ; ne pas promettre une identité pixel parfaite sans preuve.

Le parcours d’adhésion ne doit pas forcer une deuxième cotisation dans un pont improvisé. Si la reconnaissance d’une adhésion fiat vers le playground n’existe pas, documenter la frontière et préparer un contrat d’attestation testable en environnement isolé ; ne pas inventer des droits permanents ni considérer un compte connecté comme une preuve d’adhésion.

## 11. Gouvernance : compatible multisig, activation différée

Le propriétaire souhaite différer le multisig jusqu’à disponibilité des associés et de leurs comptes. **Ne pas bloquer ce chantier sur leurs adresses. Ne pas créer de signataires fictifs pour la production.**

Prévoir dès maintenant une propriété et des rôles transférables vers un portefeuille contractuel comme Safe. Vérifier que les contrats n’exigent pas un owner EOA, que les opérations administratives et signatures nécessaires sont compatibles, et que tous les rôles privilégiés peuvent être transmis/révoqués proprement. Simuler cette transmission avec comptes/contrats de test.

Séparer déployeur, relayer, trésorerie et propriétaire administratif. Préférer un propriétaire final donné au constructeur lorsque compatible ; sinon transfert accepté en deux étapes. Un simple `transferOwnership` ne suffit pas si des pouvoirs restent dans admin, factories, stockage, upgrades ou relayer.

Livrer la procédure future de passage au multisig et changement de bureau, avec limites en cas de perte du quorum. Ne pas implémenter de gouvernance sur mesure ou de récupération aux pouvoirs cachés pendant cette session.

L’idée d’ouverture après cent ans d’inactivité n’est **pas retenue pour cette livraison**. Préserver l’accès aux œuvres dès maintenant, sans mécanisme futur de prise de contrôle, redistribution des fonds ou modification automatique des droits d’auteur.

## 12. Recette et critères d’acceptation

Exécuter au minimum les scénarios applicables suivants sur environnement isolé :

- visite anonyme, fil, fiche, retour, mobile et clavier ;
- adhésion/expiration/renouvellement et droits de création selon règles explicites ;
- création d’une collection, stockage, mint, limites d’éditions, mise en vente, achat, répartition/retrait et historique ;
- insecte sélectionné et fonctions d’évolution conservées ;
- export/reconstruction on-chain sans IPFS/Moralis/service RESCOE indispensable ;
- atelier Néo → publication playground → proposition → décision de curation ;
- mauvaise chaîne, utilisateur non autorisé, signature refusée, appels répétés, panne RPC, transaction échouée, reprise et événement rejoué ;
- cohérence des montants/export sur jeux de données connus ;
- transfert d’administration vers un compte contractuel et révocation des pouvoirs temporaires.

Exécuter lint, types, compilation, tests et build adaptés aux changements. Attention aux scripts qui appliquent des migrations ou écrivent vers un service : vérifier leur environnement avant de lancer. Un succès local ne prouve pas le déploiement ni une transaction mainnet.

Pour toute étape impossible, rapporter précisément la cause, la preuve et la commande ou action de reprise. Ne pas masquer les tests en échec, utiliser des mocks en prétendant avoir testé la chaîne réelle, ou annoncer « terminé » pour un parcours seulement dessiné.

## 13. Boucle autonome d’amélioration

Pour chaque cycle :

1. Observer les preuves et choisir le problème le plus important pour sécurité, intégrité, fiabilité ou simplicité.
2. Définir un résultat vérifiable et une modification limitée.
3. Implémenter, puis tester le comportement et les régressions concernées.
4. Examiner le résultat du point de vue du visiteur/créateur ; corriger les défauts révélés.
5. Enregistrer un point de reprise et poursuivre la prochaine priorité.

Ne pas élargir sans cesse le périmètre, réécrire pour réécrire ou multiplier les dépendances. Une auto-relecture n’est pas un avis externe indépendant. Après deux tentatives infructueuses sur un obstacle d’environnement, changer de méthode ou isoler le blocage et avancer sur les travaux indépendants.

Donner des mises à jour concises aux étapes importantes selon les règles de l’environnement. Garder un journal durable suffisamment précis pour survivre à une interruption/compaction. Ne jamais attendre inutilement pour remplir les quatre heures. Réserver la fin de session aux vérifications, à la cohérence des modifications et au dossier de livraison.

## 14. Livrables attendus

- Code corrigé et amélioré dans des changements cohérents, avec les fonctionnalités existantes préservées.
- Audit final : périmètre, versions, risques, preuves, corrections, tests et limites restantes.
- Matrice des contrats/ABI/adresses/rôles et règles de collections établies.
- Environnement local reproductible, scripts de test et déploiement testnet, adresses/transactions testnet seulement si effectivement obtenues.
- Preuve de restitution on-chain et inventaire/plan des œuvres historiques restant dépendantes d’IPFS.
- Remplacement vérifié des usages Moralis concernés et documentation de l’indexation.
- Parcours simplifiés, comparaison de performances mesurées et vérifications d’accessibilité effectuées.
- Analyseur et export testés, sans cours inventés ni promesse fiscale excessive.
- Pont génératif fonctionnel localement/testnet, protocole versionné et tests de non-publication automatique dans la galerie.
- Dossier de déploiement final : contrats conservés/remplacés, migrations, permissions, adresses à confirmer, coût estimé de chaque opération, frais L1/L2 et stockage, marge, conditions d’arrêt, procédure de reprise et limites du retour arrière sur chaîne.
- Première collection préparée en brouillon/fixture : éléments manquants de l’auteur, droits, éditions, prix et destinataires explicitement listés. Ne pas choisir silencieusement une œuvre réelle ou un prix commercial.
- Procédure différée de passage au multisig et de transmission au prochain bureau.
- HANDOFF final et mise à jour ciblée des références du vault dans le respect des permissions disponibles ; si le vault n’est pas inscriptible, fournir le texte prêt à intégrer dans le dépôt sans bloquer la livraison.

Préférer quelques documents à jour à une multiplication de rapports redondants. Le bilan final distingue **vérifié**, **implémenté mais non vérifié**, **bloqué**, **différé volontairement**. Il indique les commandes réellement exécutées, les échecs restants et l’absence ou le montant exact des dépenses réelles.

**Commence par l’inventaire et les tests de référence, puis travaille jusqu’à livrer le maximum cohérent de ce mandat. L’objectif est une base sûre, simple et durable, prête à une validation finale concrète — pas un nouveau prototype ni une affirmation de perfection.**
