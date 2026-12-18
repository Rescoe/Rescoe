# RESCOE — état des lieux fonctionnel et actifs disponibles

> **Photographie vérifiée le 13 novembre 2026**  
> Référence applicative : branche locale `fix/client-rpc-boucle`, commit `cee6f6a` ; cette branche est incluse dans `origin/main` par le merge `1492c16`.  
> Objet : établir ce que RESCOE possède réellement aujourd'hui, ce qui est utilisable, ce qui reste conditionnel et ce qui ne doit pas encore être présenté comme opérationnel.  
> Ce document décrit le logiciel et les actifs techniques du dépôt. Il ne certifie ni la situation juridique de l'association, ni l'exécution effective des activités physiques ou commerciales annoncées dans les textes du site.

## 1. Conclusion en une page

RESCOE n'est plus une simple maquette. Le projet possède un **site Next.js complet**, un **système d'adhésion on-chain**, une **architecture de création de collections**, des parcours de **galerie, mint et marché secondaire**, un espace membre, une intégration Discord et un début de système de réservation d'ateliers tokenisés. L'application cible **Base mainnet** et quatre contrats centraux configurés ont bien du bytecode déployé sur ce réseau au jour de la vérification.

En revanche, RESCOE ne doit pas encore être qualifié de « produit entièrement prêt au lancement public » : le build est vert, mais les parcours transactionnels n'ont pas de recette automatisée sur la branche principale ; certaines fonctions dépendent de secrets absents ou de versions de contrats non configurées ; plusieurs routes serveur pouvant dépenser des fonds ou manipuler des fichiers ne sont pas encore durcies sur la branche active ; enfin certaines interfaces sont des prototypes, des stubs ou du contenu éditorial sans service réel derrière.

### Ce qui est acquis

- une identité produit cohérente : association artistique, galerie Web3, création et transmission ;
- une application web de 29 pages pré-rendues, plus 42 routes API dynamiques ;
- un build de production et une compilation TypeScript réussis ;
- Base mainnet comme réseau actif, avec un fournisseur RPC mutualisé et un repli public ;
- quatre contrats centraux configurés et présents on-chain : adhésion, registre de collections, MasterFactory et stockage d'insectes V3 ;
- une adhésion NFT avec rôles, durée, renouvellement, profil, points et mécanique d'évolution ;
- des galeries et parcours de mint pour l'art, la poésie et l'art génératif ;
- un système de collections créées via factories, avec droits liés à l'adhésion ;
- une connexion MetaMask et Web3Auth ;
- des flux Discord pour les actualités et les ateliers ;
- des outils d'administration, de gestion de contrats et de déploiement local ;
- deux travaux cloud importants, conservés dans Git, mais encore non intégrés à `main` : durcissement frontend/API et audit/tests Solidity.

### Ce qui empêche de dire « prêt pour un lancement public sécurisé »

1. Le durcissement sécurité produit dans `integration/securite-front` / `origin/claude/upbeat-gates-1dliug` n'est pas fusionné dans la branche active.
2. Les routes Pinata, relayer, faucet/récompense, Stripe et une partie de Deploy Studio sont accessibles sans la session wallet et les limites de débit prévues par ce travail.
3. Quatre composants client contiennent encore une référence à `NEXT_PUBLIC_PINATA_JWT_OEUVRES`; la variable n'est pas configurée localement, mais ce modèle serait dangereux si elle l'était.
4. Les 174 tests Vitest et les smoke tests existent sur la branche sécurité, pas sur `main`. La branche active ne contient actuellement aucun test exécutable détecté.
5. Les sources Solidity récupérées et les 135 tests Hardhat sont sur `origin/claude/compassionate-edison-gecvpi`, pas dans la branche active.
6. `NEXT_PUBLIC_ART_FACTORY_V2` et `NEXT_PUBLIC_ART_IMAGE_STORAGE` sont vides : la nouvelle chaîne d'art V2 n'est pas activable avec la configuration actuelle.
7. Plusieurs fonctions héritées reposent encore sur IPFS/Pinata, Moralis, Discord, Stripe et un relayer financé. Leur disponibilité dépend de comptes externes, de quotas, de clés et de soldes qui ne sont pas garantis par le dépôt.
8. Les parcours réels « créer une adhésion → créer une collection → minter → vendre → acheter → renouveler/évoluer » n'ont pas été rejoués de bout en bout lors de cette vérification, afin de ne pas dépenser de fonds ni écrire sur Base mainnet.

## 2. Échelle de statut utilisée

| Statut | Sens précis |
|---|---|
| **Opérationnel vérifié** | Le code est sur la branche active et une preuve directe a été obtenue : compilation, build, présence du contrat ou lecture sans écriture. |
| **Disponible sous conditions** | Le parcours est implémenté et cohérent, mais exige une connexion wallet, un secret, un solde, un service externe ou une transaction payante non testée aujourd'hui. |
| **Présent, à recetter** | L'interface et/ou le contrat existent, mais l'alignement complet frontend–ABI–contrat–configuration n'est pas suffisamment prouvé pour une promesse publique. |
| **Prototype / local** | Outil utilisable pour le développement ou démonstrateur partiel, sans qualité produit public garantie. |
| **Non fonctionnel** | Stub, service absent, configuration manquante ou interface sans action réelle. |
| **Déclaratif** | Présent dans les textes du site ou le README, sans preuve technique ou opérationnelle dans le dépôt. |

## 3. Ce qu'est RESCOE aujourd'hui

Le produit assemble cinq briques :

1. **Une vitrine associative** : histoire, vision, équipe, FAQ, projets et appels à participation.
2. **Une identité de membre on-chain** : l'adhésion est un NFT vivant qui porte un rôle, une durée, des points et un insecte évolutif.
3. **Une infrastructure de création** : un registre de collections et une MasterFactory autorisent le déploiement de collections d'art, de poésie, d'art génératif ou sociales.
4. **Une galerie et un marché primaire/secondaire** : affichage, mint, éditions, mise en vente, achat et historique selon le type de collection.
5. **Un pont communauté–blockchain** : Discord alimente les actualités et les ateliers ; certains messages peuvent devenir des éditions on-chain ou des tickets.

L'originalité la plus forte est moins « vendre des NFT » que **lier statut associatif, identité visuelle évolutive, droits de création, points communautaires, collections et transmission culturelle dans un même système on-chain**.

## 4. Socle applicatif et infrastructure

### 4.1 Application web — opérationnel vérifié

- Next.js 15.5.7, React 18 et TypeScript ;
- interface Chakra UI, animations Framer Motion et quelques expériences Three.js/p5.js ;
- 29 pages statiques ou SSG générées lors du build ;
- 42 routes API dynamiques compilées ;
- compilation `tsc --noEmit --incremental false` : **succès, aucune erreur** ;
- build direct `next build` : **succès, code de sortie 0** ;
- génération des 29 pages : **succès** ;
- en-têtes Vercel de base : `nosniff`, `SAMEORIGIN`, politique de référent et restrictions caméra/micro/géolocalisation ;
- Analytics et Speed Insights Vercel intégrés ;
- wrapper de build Windows destiné à tolérer uniquement un défaut de nettoyage NTFS après vérification des manifests.

Limites observées :

- le bundle partagé initial est très lourd : environ **795 kB**, dont environ **713 kB dans `_app`** ;
- Next détecte un autre `package-lock.json` dans le profil Windows et avertit que la racine du workspace peut être mal déterminée ;
- les galeries art et poésie ont rencontré `ENOTFOUND site1.moralis-nodes.com` pendant le build, mais leurs `getStaticProps` ont un fallback et le build a continué ;
- la commande `npm run lint` n'est pas opérationnelle en CI : elle appelle `next lint`, désormais déprécié, puis ouvre une configuration ESLint interactive ;
- aucune suite de tests n'est présente sur la branche active.

### 4.2 Réseau et lecture blockchain — opérationnel vérifié

- réseau par défaut : **Base mainnet**, `chainId 8453` ;
- fournisseur de lecture partagé par URL, avec réseau statique pour empêcher les boucles `failed to detect network` ;
- fallback client : `https://base-rpc.publicnode.com` ;
- configuration recommandée : `NEXT_PUBLIC_BASE_RPC_URL`, avec compatibilité de l'ancien nom `NEXT_PUBLIC_URL_SERVER_MORALIS` ;
- garde-fous RPC serveur et client fusionnés dans `main` les 10–11 novembre 2026 ;
- quatre adresses centrales ont été interrogées en lecture seule via `eth_getCode` sur Base le 13 novembre 2026 : du bytecode est présent pour chacune.

Contrats dont la présence a été vérifiée :

| Brique | Présence on-chain | Rôle |
|---|---|---|
| Adhésion | Oui | membres, rôles, NFT d'adhésion, points et évolution |
| ResCollections | Oui | registre et droits de création de collections |
| MasterFactory | Oui | sélection des factories et création dynamique |
| InsectImageStorageV3 | Oui | stockage content-addressed des images et attributs d'insectes |

Cette preuve confirme un contrat à l'adresse configurée, pas que chaque adresse interne est correctement câblée ni que l'ABI locale est exactement celle du bytecode. La branche Solidity cloud contient des outils pour approfondir cette preuve.

### 4.3 Dépendances externes

| Service | Usage | État actuel |
|---|---|---|
| Base RPC | lectures et transactions | fallback disponible ; un RPC dédié reste préférable en production |
| Web3Auth | connexion email/social et wallet embarqué | configuré ; dépend du tenant et de ses domaines autorisés |
| MetaMask | connexion wallet directe | implémenté |
| Moralis | flux NFT, transactions et anciennes lectures RPC | clé serveur présente ; ancien hostname indisponible pendant le build |
| Pinata/IPFS | images et métadonnées de certaines œuvres/collections | routes présentes ; JWT serveur non configurés localement ; anciens appels client subsistent |
| Discord | actualités, salons, ateliers et association auteur/adresse | token présent ; dépend des IDs de salons et permissions du bot |
| Stripe Crypto Onramp | achat de crypto vers un wallet | clés présentes ; route à sécuriser et parcours à recetter |
| BaseScan | lecture d'informations de transactions/contrats | route présente ; dépend de la clé API |
| Vercel | hébergement prévu | configuration incluse ; état du domaine public non prouvé par le dépôt |

## 5. Identité, connexion et autorisations

### 5.1 Connexion wallet — disponible sous conditions

Le site propose :

- connexion MetaMask ;
- restauration silencieuse de la session MetaMask autorisée ;
- connexion Web3Auth avec Google, Facebook, email passwordless et MetaMask selon le terminal ;
- wallet Web3Auth avec portefeuille, réception, transfert, top-up et swap affichables ;
- déconnexion et nettoyage de session ;
- préchargement des insectes du membre après connexion.

Le rôle est lu directement dans le contrat d'adhésion :

- propriétaire du contrat → `admin` ;
- rôle 0 → `artist` ;
- rôle 1 → `poet` ;
- rôle 2 → `contributor` ;
- rôle 3 → `trainee` ;
- adresse sans adhésion → `non-member`.

### 5.2 Limite d'autorisation importante

Les restrictions d'interface côté navigateur ne suffisent pas à protéger une route serveur. Sur la branche active, plusieurs routes sensibles n'exigent pas encore la preuve cryptographique de possession du wallet ni une session serveur. Le socle de session signé existe sur la branche sécurité, mais pas sur `main`.

## 6. Adhésion on-chain et insectes évolutifs

### 6.1 Parcours d'adhésion — disponible sous conditions

La page `/adhesion` implémente :

- lecture du prix de mint ;
- affichage du total minté, de la limite annuelle et des adhésions restantes ;
- choix d'un rôle ;
- création de l'adhésion depuis un wallet ;
- mécanismes de relayer/nonce présents dans l'ABI et le code ;
- génération et association d'une identité visuelle d'insecte ;
- stockage largement on-chain pour la nouvelle version des insectes ;
- navigation vers la fiche d'adhésion après création.

Le contrat d'adhésion expose notamment : `safeMint`, `mintMultiple`, `relayerMint`, `renewMembership`, `lockAndExtendOneYear`, `setNameAndBio`, `getUserInfo`, `getTokensByOwner`, `getMembersByRole`, `getRemainingMembershipTime` et `getTotalMinted`.

La transaction complète n'a pas été rejouée aujourd'hui car elle coûterait des fonds réels. Le code, l'ABI, la configuration et le bytecode sont présents : statut **disponible sous conditions**, pas « recette production certifiée ».

### 6.2 Fiche membre / NFT d'adhésion — disponible sous conditions

La route `/AdhesionId/[contractAddress]/[tokenId]` permet ou prévoit :

- lecture de l'identité, du rôle, du propriétaire, de la date et du temps restant ;
- affichage de l'insecte, du niveau et de l'historique d'évolution ;
- modification du nom et de la biographie par le détenteur ;
- renouvellement annuel ;
- verrouillage et prolongation d'un an ;
- évolution individuelle ;
- éclosion d'un œuf ;
- reproduction de deux parents ;
- consommation et attribution de points ;
- burn de l'adhésion ;
- transferts ERC-721 ;
- anciennes fonctions de mise en vente et achat conservées dans un composant hérité.

Le contrat expose les fonctions correspondantes : `evolve`, `hatchEgg`, `reproduce`, `spendPoints`, `mettreAJourPoints`, `burnNFT`, `listTokenForSale`, `buyNFT`, `removeNFTFromSale` et les fonctions ERC-721 standards.

### 6.3 Système visuel d'insectes — actif technique fort

Le dépôt contient :

- une bibliothèque d'insectes animés par familles, niveaux et variantes ;
- des métadonnées nettoyées ;
- des profils de GIF : couleurs dominantes, luminosité, saturation, contraste, netteté, entropie, nombre de frames et taille ;
- un moteur d'évolution et un moteur d'éclosion ;
- un historique d'évolution ;
- une API de génération d'URI on-chain ;
- un relayer V3 qui découpe les GIF, déduplique les images par hash, finalise l'image et enregistre identité, attributs et lore.

C'est une brique différenciante et réutilisable dans un pivot : identité de membre vivante, passeport d'artiste, badge de parcours pédagogique ou objet de fidélité communautaire.

Limite : les routes relayer V3 peuvent engager les fonds de la clé serveur et ne sont pas encore protégées par la session et le rate limiting de la branche sécurité.

## 7. Collections et droits de création

### 7.1 Registre ResCollections — disponible sous conditions

Le registre de collections gère :

- création par un membre ou par l'administrateur ;
- types de collections autorisés ;
- quota de collections par utilisateur ;
- vérification de l'adhésion ;
- URI de collection ;
- collections par utilisateur et par type ;
- pagination ;
- activation/désactivation ;
- mise en avant d'une collection ;
- points en attente, achat de points et conversion en récompenses ;
- distribution vers le contrat d'adhésion ;
- rattachement de plusieurs versions de contrats d'adhésion.

### 7.2 MasterFactory — disponible sous conditions

La MasterFactory sait :

- conserver une factory par type ;
- exposer des factories art, poésie, génératif et message/social ;
- créer dynamiquement une collection ;
- mettre à jour une factory.

Une interface admin permet de lire les factories, modifier leur adresse et créer une collection dynamique. La branche d'audit Solidity a cependant identifié que la création dynamique est ouverte dans l'artefact testé et que `updateFactory` mérite une validation de l'adresse de contrat. Avant un lancement, il faut confirmer la version réellement déployée et son contrôle d'accès.

### 7.3 Création de collection — présent, à recetter

Les membres disposent de pages/composants pour :

- créer une collection depuis `/u/createCollection` ;
- créer une collection sociale depuis un profil résident ;
- choisir le nom, le visuel, le type et des paramètres économiques ;
- envoyer les métadonnées sur IPFS ;
- appeler ResCollections ou la factory correspondante.

Limites :

- plusieurs implémentations concurrentes existent ;
- trois composants de collections sociales utilisent encore directement un JWT Pinata public côté client ;
- les JWT Pinata attendus côté serveur ne sont pas configurés dans l'environnement local ;
- l'alignement de chaque type avec sa factory actuelle doit être testé sur Base.

## 8. Galerie, mint et marché

### 8.1 Galerie d'art — disponible en lecture, transactions à recetter

Routes principales :

- `/galerie/art` : collections et œuvres d'art ;
- `/oeuvresId/[contractAddress]/[tokenId]` : fiche d'une œuvre ;
- `/mint/mintart` : création d'une œuvre.

Fonctions implémentées :

- chargement des collections depuis l'API et la blockchain ;
- filtrage et cartes de collection ;
- lecture d'une œuvre, du créateur, du propriétaire, du prix et de l'historique ;
- upload du média et des métadonnées ;
- mint en un ou plusieurs exemplaires ;
- mise en vente et retrait de vente ;
- achat ;
- burn ;
- reveal/hidden metadata selon les contrats ;
- frais d'association et répartitions supplémentaires prévus dans les ABI.

Limites :

- l'ancien flux IPFS est encore central dans le mint artistique ;
- la nouvelle architecture ArtFactoryV2 / ArtImageStorage n'est pas configurée ;
- le build a utilisé le fallback vide de la galerie quand l'ancien RPC Moralis était injoignable ;
- aucune transaction art n'a été effectuée lors de l'audit.

### 8.2 Poésie et éditions — présent, à recetter

Routes principales :

- `/galerie/poesie` ;
- `/poemsId/[contractAddress]/[tokenId]` ;
- `/mint/poesie`.

Fonctions implémentées :

- création d'un texte avec nombre d'éditions ;
- nombre d'exemplaires proposés à la vente ;
- prix de vente ;
- mint d'un poème/haïku ;
- achat d'une édition ;
- mise en vente et retrait ;
- burn multiple ;
- consultation des éditions restantes, du créateur et de l'historique ;
- frais et splits entre association et destinataires.

L'ABI `HaikuEditions` et les composants sont riches, mais plusieurs générations de composants et de méthodes coexistent (`buyEdition`, ancien `buyToken`, etc.). Il faut vérifier collection par collection quelle ABI correspond au contrat réellement utilisé.

### 8.3 Art génératif — prototype avancé, non certifié production

Routes principales :

- `/galerie/generative` ;
- `/generativeId/[contractAddress]/[tokenId]` ;
- `/mint/art-generatif`.

Fonctions présentes :

- import de fichiers de projet ;
- création d'un aperçu HTML ;
- capture du canvas ;
- upload IPFS ;
- rattachement à une collection ;
- mint d'une itération ;
- consultation des collections et œuvres ;
- vente, achat et burn prévus par l'ABI générative.

Pourquoi ce n'est pas classé « prêt » : le code contient encore des commentaires de remplacement, un upload avec JWT client, plusieurs hypothèses sur le CID et l'URL de l'index, et aucune recette automatisée.

### 8.4 Marché secondaire — présent, à recetter

Les ABI art, poésie, génératif et adhésion incluent des fonctions de listing, retrait, prix, achat et historique. Les interfaces proposent ces actions selon le type d'objet. Le dépôt forme donc déjà un socle de marketplace, mais il manque une validation transverse des commissions, royalties, transferts, états de vente et erreurs wallet sur les contrats réellement déployés.

## 9. Communauté, résidents et contenu

### 9.1 Annuaire des adhérents — disponible en lecture sous conditions

La page `/association/adherent` permet :

- liste des adhérents par rôle ;
- derniers adhérents ;
- membres mis en avant ;
- recherche/filtrage et cache local ;
- navigation vers les identités publiques ;
- présentation d'un marché de badges.

Les données proviennent du contrat d'adhésion et des API de données. La qualité dépend du RPC et de l'alignement des profils/métadonnées.

### 9.2 Résidents et profils — partiellement fonctionnel

Routes : `/residents`, `/resident/[address]` et `/u/[address]`.

Le tableau de bord résident regroupe :

- identité wallet et rôle ;
- collections de l'adresse ;
- œuvres/NFT via Moralis ;
- transactions ;
- espace pour événements ;
- création d'une collection sociale ;
- éditeur de profil avec nom, bio, avatar, bannière et fond.

Limite majeure : la personnalisation du profil résident est lue depuis `localStorage`. Elle n'est ni partagée entre appareils, ni publiée sur une base, ni liée on-chain. Les onglets œuvres et transactions dépendent de Moralis. L'onglet événements est essentiellement une présentation. Le stub `fetchNFTs()` du dashboard renvoie volontairement un tableau vide parce que l'ancien endpoint n'existe plus.

### 9.3 Actualités Discord — disponible sous conditions

La page `/actus` affiche des sections d'actualités et d'expositions alimentées par des salons Discord via `/api/channel/[id]` et `/api/news`. Le bot doit conserver l'accès aux salons configurés. Le site peut donc utiliser Discord comme mini-CMS communautaire.

### 9.4 Ateliers et réservations tokenisées — présent, à recetter

La page `/association/formations` :

- lit des messages d'un salon Discord ;
- reconnaît titre, type, date, prix, places, durée, adresse de split, hashtags et image ;
- les affiche en calendrier, liste et filtres ;
- relie un message Discord à un objet on-chain ;
- permet de minter/réserver une édition avec prix et durée ;
- prend en compte une répartition de paiement.

Un contrat `MessageEditions` est codé en dur dans le hook. Le parcours a une réelle implémentation, mais il faut valider l'adresse, le réseau, l'autorisation du membre, le solde d'éditions, le prix et les splits avec un atelier de test avant de l'annoncer au public.

### 9.5 Contact — non fonctionnel comme formulaire

La page présente l'association, le bureau et des coordonnées dans le code. Cependant :

- les coordonnées détaillées sont actuellement commentées dans le rendu ;
- le formulaire est commenté ;
- le gestionnaire de soumission ne fait qu'attendre 1,5 seconde puis simuler un succès ;
- aucun email ni ticket n'est réellement envoyé.

Il ne faut donc pas écrire « contactez-nous via le site » tant qu'un lien visible ou un service d'envoi réel n'est pas rétabli.

### 9.6 Pages éditoriales — opérationnelles comme contenu, pas comme preuve d'activité

Le site contient :

- accueil ;
- présentation de l'association ;
- FAQ ;
- CGU ;
- projets ;
- équipe, vision, roadmap, bénéfices membres et modèle association/SAS.

Ces pages rendent correctement, mais certains textes sont prospectifs : galerie physique, événements réguliers, fanzines, formations exclusives, prestations de la SAS et pourcentages économiques. Ils doivent être validés par l'équipe avant d'être repris dans une communication stratégique ou juridique.

## 10. Administration et outils opérateur

### 10.1 Tableau de bord admin — présent, à recetter

La route `/u/admin` regroupe :

- gestion des rôles ;
- réglages des prix et retraits ;
- collections et mises en avant ;
- MasterFactory et collections sociales ;
- gestion des NFT ;
- carnet de contrats ;
- Deploy Studio.

L'interface vérifie le rôle administrateur à partir du wallet. Les transactions on-chain conservent normalement leur propre contrôle d'accès, mais cela ne protège pas automatiquement les routes serveur.

### 10.2 Deploy Studio — outil local avancé, pas une fonction publique

Deploy Studio sait :

- lister et lire des sources de contrats ;
- compiler via Hardhat ;
- démarrer/arrêter un nœud Hardhat ;
- afficher les logs ;
- déployer un contrat ou un pipeline ;
- conserver un historique ;
- exporter des ABI ;
- interagir avec des fonctions read/write ;
- contrôler le câblage entre contrats.

Il doit rester un outil développeur local. Sur la branche active, certaines routes vérifient seulement `process.env.VERCEL`, tandis que `deployed` et `hardhat/logs` n'ont pas la même garde. La branche sécurité introduit une activation explicite et une garde serveur homogène ; elle doit être intégrée avant toute exposition.

### 10.3 Stockage d'insectes — outil admin sous conditions

La route `/u/insect-storage` affiche l'état du stockage V3 et permet de pousser les insectes manquants via le relayer. Elle nécessite :

- l'adresse du stockage V3 ;
- une clé de relayer ;
- du gas sur Base ;
- les fichiers GIF locaux ;
- une protection serveur forte avant usage exposé.

## 11. API serveur : inventaire et niveau de risque

### Lecture / agrégation

- `/api/data/members`, `/collections`, `/insects` ;
- `/api/token/adhesion-metadata`, `/adhesion-state`, `/art-metadata`, `/art-state`, `/insects`, `/insect-image`, `/next-evolution` ;
- `/api/ipfs/[cid]`, `/api/metadata/[cid]` ;
- `/api/moralis/[...moralis]`, `/api/basescan`, `/api/proxy` ;
- `/api/channel/[id]`, `/api/news`, `/api/discord/mod-status`.

Ces routes apportent cache, normalisation, proxy et agrégation. Elles sont utiles pour diminuer les appels directs depuis le navigateur, mais doivent conserver des listes d'hôtes, limites de taille et limites de débit.

### Écriture / dépense / secrets

- `/api/pinata/upload` ;
- `/api/token/upload-egg-relayer` ;
- `/api/token/upload-insect-relayer` et `-v3` ;
- `/api/claim` et `/api/claim-reward` ;
- `/api/create-onramp-session` ;
- `/api/revalidate` ;
- routes `/api/admin/deploy/*`.

Sur la branche active, ces routes ne bénéficient pas encore toutes du socle de sécurité créé dans le cloud. Ce point est le principal écart entre « application riche » et « service public sécurisé ».

## 12. Smart contracts : ce qui est disponible et ce qui ne l'est pas encore

### Sur la branche active

- les ABI utilisées par le frontend sont présentes ;
- le dossier Hardhat local contient outils, artefacts et fichiers de déploiement ;
- environ 125 fichiers du dossier Hardhat hors sources `.sol` sont suivis ;
- la règle `.gitignore` ignore globalement `*.sol` ;
- **aucune source `.sol` n'est suivie dans le commit actif**.

Le README modifié localement affirme que le dépôt contient des sources Solidity sous `Hardhat Solidity Deploy/`. C'est vrai dans le workspace et dans la branche d'audit distante, mais pas dans l'historique de la branche active. La formulation doit donc rester prudente jusqu'au merge de la branche Solidity.

### Branche d'audit Solidity conservée

`origin/claude/compassionate-edison-gecvpi` contient :

- les sources récupérables depuis les build-info, accompagnées de leur provenance ;
- un manifest et les résultats de recompilation ;
- les dépendances OpenZeppelin figées nécessaires à la reproduction ;
- des tests boîte noire et tests Hardhat ;
- 135 tests annoncés comme passants à la fin de la session ;
- `docs/SMART_CONTRACT_AUDIT.md` ;
- `docs/CLAUDE_HANDOFF_SOLIDITY.md` ;
- `docs/SMART_CONTRACT_AUDIT_PISTES.md`.

Ce travail sécurise la connaissance historique et la reproductibilité, mais il ne transforme pas automatiquement les contrats déployés en contrats audités formellement. L'audit mentionne notamment des contrôles d'accès à confirmer/corriger sur MasterFactory et TokenManagement.

## 13. Travail sécurité frontend/API disponible mais non actif

La branche locale `integration/securite-front` et la branche distante `origin/claude/upbeat-gates-1dliug` contiennent :

- session wallet signée côté serveur ;
- guards d'API ;
- rate limiting ;
- validateurs ;
- masquage des secrets dans les erreurs ;
- mutualisation des requêtes concurrentes ;
- Pinata exclusivement côté serveur ;
- durcissement des relayers, du faucet/récompense et de Stripe ;
- Deploy Studio opt-in local ;
- build strict et garde anti-secret public ;
- 174 tests Vitest ;
- smoke tests HTTP ;
- `docs/CLAUDE_HANDOFF_FRONTEND_SECURITY.md`.

Cette branche est un actif immédiatement exploitable. Elle n'est toutefois pas ancêtre de la branche active : aucune de ces protections ne doit être présentée comme en production avant une intégration, résolution des conflits avec les derniers correctifs RPC, puis nouvelle validation.

## 14. Configuration disponible dans le workspace

Sans exposer les valeurs, la vérification locale trouve configurés :

- contrat d'adhésion ;
- ResCollections ;
- MasterFactory ;
- InsectImageStorageV3 ;
- clé privée et RPC du relayer ;
- clé Moralis serveur ;
- token Discord ;
- clés Stripe publique et privée ;
- client Web3Auth et autres variables historiques.

Manquants ou vides dans la configuration locale :

- `NEXT_PUBLIC_RESCOE_ADHERENTSMANAGER` ;
- `NEXT_PUBLIC_ART_FACTORY_V2` ;
- `NEXT_PUBLIC_ART_IMAGE_STORAGE` ;
- `PINATA_JWT_BADGES` ;
- `PINATA_JWT_ARTWORKS` ;
- `REVALIDATE_SECRET` ;
- `NEXT_PUBLIC_PINATA_JWT_OEUVRES` — son absence est préférable, car un JWT ne doit pas être public.

Le RPC navigateur fonctionne malgré l'absence de l'ancien nom Moralis grâce au fallback de `next.config.js`. En production, un RPC dédié doit être défini pour ne pas dépendre d'un endpoint public sans garantie.

## 15. Matrice synthétique de maturité

| Domaine | Valeur déjà acquise | Statut actuel | Condition pour une promesse publique |
|---|---|---|---|
| Vitrine associative | pages, identité, histoire, FAQ, projets | Opérationnel comme contenu | revue éditoriale et juridique |
| Build web | TypeScript + Next production | Opérationnel vérifié | CI reproductible et lint non interactif |
| Connexion | MetaMask + Web3Auth | Disponible sous conditions | recette domaines/terminaux/réseau |
| Adhésion NFT | mint, rôles, durée, profil | Disponible sous conditions | transaction de recette et contrôle des erreurs |
| Insecte évolutif | stockage V3, évolution, reproduction, lore | Disponible sous conditions | sécuriser relayer et tester cycle complet |
| Annuaire membres | rôles, derniers et featured | Disponible en lecture | fiabiliser indexation et cache |
| Collections | registre, quotas, factories | Présent, à recetter | vérifier câblage et accès des contrats déployés |
| Galerie art | lecture collections/œuvres | Disponible en lecture | RPC/indexation stables |
| Mint art | upload, mint, éditions, vente | Présent, à recetter | Pinata serveur + config V2 ou choix clair V1 |
| Poésie | mint, éditions, achat | Présent, à recetter | aligner ABI/versions et tester une collection |
| Génératif | import, aperçu, capture, mint | Prototype avancé | supprimer JWT client et stabiliser pipeline |
| Marketplace | listing, achat, historique | Présent, à recetter | vérifier frais, royalties et tous les états |
| Actualités | Discord comme CMS | Disponible sous conditions | permissions bot et fallback éditorial |
| Ateliers | calendrier + ticket on-chain | Présent, à recetter | atelier test, adresse et splits vérifiés |
| Profils résidents | tableau de bord multi-onglets | Partiel | persistance serveur/on-chain du profil |
| Contact | page équipe | Non fonctionnel pour l'envoi | restaurer coordonnées et vrai service d'envoi |
| Admin | rôles, settings, collections | Présent, à recetter | sécurité serveur et recette par rôle |
| Deploy Studio | déploiement/câblage local | Prototype local avancé | rester local + intégrer la garde sécurité |
| Tests frontend/API | 174 tests sur branche dédiée | Non actif sur `main` | merger et exécuter en CI |
| Tests Solidity | 135 tests sur branche dédiée | Non actif sur `main` | merger/rebaser et relier aux versions canoniques |
| Domaine public | noms mentionnés dans le dépôt | Non vérifié | DNS, Vercel, TLS, variables et smoke production |

## 16. Actifs particulièrement utiles pour un pivot

Le projet a accumulé des briques qu'il serait coûteux de reconstruire ailleurs :

### A. Passeport culturel et associatif on-chain

Adhésion, rôle, durée, points, historique et identité visuelle évolutive peuvent devenir un passeport pour une communauté, un tiers-lieu, une école, un festival ou un réseau d'artistes.

### B. Infrastructure de collections pour créateurs

Le registre + MasterFactory + factories spécialisées forment une base de « studio Web3 » capable de créer des collections sans redévelopper toute la chaîne pour chaque artiste.

### C. Éditions culturelles plutôt que spéculation

Les contrats art, haïku et message gèrent éditions, prix, splits, association et royalties. Cela se prête mieux à des tirages, publications, billets, ateliers et soutiens qu'à une marketplace généraliste.

### D. Pont Discord → publication → objet on-chain

Discord peut servir de back-office communautaire léger : un message structuré devient actualité, atelier ou édition. C'est un levier intéressant pour des collectifs qui ne veulent pas administrer un CMS complexe.

### E. Moteur d'identités vivantes

Les insectes, familles, mutations, lore et caractéristiques visuelles donnent un univers artistique propriétaire. Cette couche peut survivre à un changement de modèle économique.

### F. Outils opérateur

Deploy Studio, carnet de contrats, contrôleur de câblage, génération de métadonnées et relayers réduisent le coût interne d'exploitation une fois sécurisés.

## 17. Directions de pivot compatibles avec l'existant

Ces pistes ne sont pas des décisions ; elles montrent où l'existant donne un avantage réel.

| Direction | Réemploi de l'existant | Travail principal restant | Risque |
|---|---|---|---|
| **Club / réseau culturel avec passeport membre** | très fort : adhésion, rôles, profils, insectes, points | simplifier l'onboarding et sécuriser le backend | dépendance wallet/gas |
| **Galerie associative phygitale** | fort : galeries, éditions, QR/tokenURI, ventes | curation, logistique physique, paiement accessible | opérationnel hors logiciel |
| **Ateliers et billetterie culturelle** | fort : Discord, calendrier, MessageEditions, splits | recette du ticket, remboursement et UX euros | obligations paiement/événement |
| **Studio de publication Web3 pour artistes** | très fort : factories, collections, mint art/poésie | stabiliser un seul pipeline et masquer la complexité | support et sécurité contrats |
| **Éditions/fanzines hybrides** | fort : poésie, éditions limitées, splits | lien avec impression et livraison | logistique et droits d'auteur |
| **Identité/fidélité pour associations partenaires** | fort : badge évolutif, rôles, points | rendre la solution multi-organisation | produit SaaS et confidentialité |
| **Laboratoire d'art génératif** | moyen à fort : p5, capture, collections | fiabiliser le pipeline et la conservation du code | conservation et rendu long terme |

La direction qui maximise le mieux l'existant est probablement un **outil de communauté et d'édition culturelle**, où la blockchain garantit appartenance, provenance et répartition, plutôt qu'une marketplace NFT généraliste. C'est une conclusion technique et produit, pas une étude de marché.

## 18. Questions à trancher avant le pivot

1. L'adhésion NFT reste-t-elle le cœur du produit ou devient-elle une option invisible derrière un compte classique ?
2. Le public prioritaire est-il l'artiste, l'association partenaire, le collectionneur, le participant à un atelier ou le lieu culturel ?
3. RESCOE vend-il un accès, un service de publication, une œuvre, un billet, une prestation ou une infrastructure ?
4. Faut-il maintenir quatre types de collections ou en industrialiser un seul ?
5. Les insectes sont-ils l'identité centrale de RESCOE ou un module parmi d'autres ?
6. Discord doit-il rester le back-office éditorial ?
7. Quelles opérations doivent être payables en euros et lesquelles doivent réellement rester on-chain ?
8. Qui détient les clés administrateur, relayer et owner, et avec quelle procédure de sauvegarde/multisig ?
9. Quels textes du site décrivent une activité réellement assurée aujourd'hui ?
10. Quelle entité encaisse chaque type de revenu et porte les obligations correspondantes ?

## 19. Ordre de travail recommandé avant toute relance

### Étape 1 — figer une base sûre

1. intégrer proprement `integration/securite-front` avec les correctifs RPC récents ;
2. exécuter les 174 tests, les smoke tests et le build strict ;
3. supprimer toutes les références à un JWT Pinata public ;
4. protéger les relayers, Stripe, claims et outils admin ;
5. installer ESLint CLI et une CI non interactive.

### Étape 2 — réconcilier les contrats

1. intégrer la branche Solidity dans une branche d'audit dédiée ;
2. désigner les sources et adresses canoniques ;
3. comparer ABI, bytecode et câblage pour chaque contrat actif ;
4. traiter les constats de contrôle d'accès ;
5. documenter owners, relayers, soldes et procédure d'urgence.

### Étape 3 — choisir un parcours phare

Ne pas essayer de certifier tout le produit simultanément. Choisir un parcours correspondant au pivot, par exemple :

`connexion simple → adhésion → profil → inscription à un atelier → édition souvenir`

ou :

`artiste validé → création d'une collection → mint d'une édition → achat → répartition`

Puis le tester sur un environnement dédié avec transactions réelles de faible valeur.

### Étape 4 — remettre la communication au niveau de la réalité

- distinguer les activités actuelles des ambitions ;
- rétablir un vrai contact ;
- publier les mentions et CGU adaptées au pivot ;
- ne promettre que le parcours recetté ;
- archiver ou masquer les modules hérités non retenus.

## 20. Méthode et preuves de cette note

Vérifications effectuées le 13 novembre 2026 :

- inventaire Git, branches locales et distantes ;
- comparaison d'ascendance des deux branches cloud avec la branche active ;
- inventaire des pages, routes API, composants, ABI et variables attendues ;
- lecture ciblée des parcours adhésion, collections, mint, galeries, résidents, ateliers, contact, admin et Deploy Studio ;
- `npm exec tsc -- --noEmit --incremental false` : succès ;
- `next build` : succès, 29 pages générées ;
- `npm run lint` : échec fonctionnel car configuration interactive ;
- recherche de tests sur la branche active : aucun test détecté ;
- vérification en lecture seule `eth_getCode` sur Base mainnet : bytecode présent aux quatre adresses centrales configurées ;
- contrôle de la présence des sources et rapports dans les branches cloud ;
- aucun secret ni valeur de clé n'a été reproduit dans ce document ;
- aucune transaction, écriture on-chain, dépense Stripe/Pinata ni mutation de service externe n'a été réalisée.

## 21. Verdict

RESCOE possède déjà **un capital logiciel, contractuel et artistique substantiel**. Le projet peut soutenir un pivot sans repartir de zéro. Les briques les plus mûres sont l'adhésion vivante, l'identité insecte, le registre de collections, les galeries en lecture, la connexion wallet et le pont Discord.

Le bon diagnostic n'est ni « tout est prêt » ni « ce n'est qu'un prototype » :

- **le socle et une grande partie des fonctions existent réellement** ;
- **la branche principale se construit correctement et pointe vers des contrats déployés** ;
- **les fonctions d'écriture et d'administration ne sont pas encore suffisamment recettées et sécurisées pour une ouverture sans contrôle** ;
- **les travaux nécessaires existent en grande partie dans les deux branches cloud et doivent maintenant être intégrés, réconciliés et testés autour d'un parcours stratégique choisi**.

Cette situation est favorable à un pivot : l'association peut choisir sa nouvelle promesse à partir d'actifs concrets, puis réduire et fiabiliser le produit autour de cette promesse, au lieu d'ajouter encore des fonctionnalités.
