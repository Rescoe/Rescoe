# RESCOE · adhésions crypto 2027 · 17 décembre 2026

**Contrats publiés et testés sur Base Sepolia (84532). Ouverture des adhésions réelles en attente.** La dernière correction du propriétaire prévaut sur les passages contradictoires des deux prompts et sur la proposition libre du 17. Aucun ancien contrat à effacer, aucun actif réel à déplacer. Le propriétaire gère lui-même les burns réels. Réinitialisation éventuelle des seules données de développement lors de la bascule finale.

## Retour utilisateur · annuaire, achat et création interrompue · 17 décembre 2026

**État vérifié sur Base Sepolia.** L’adresse du profil [Roubzi](http://127.0.0.1:3229/u/0x7ebde55c4aba6b3b31e03306e833ff92187f984b) est enregistrée comme artiste. La [carte nº 3](https://sepolia.basescan.org/tx/0x2de0c2822d2542696f9c2e202a3574165fe10024a74ae93d4cb980a939941760) est active et payée jusqu’au 16 janvier 2027. Le registre confirme 15 points crédités, aucun en attente et trois collections encore possibles. [Gyre nº 2](https://sepolia.basescan.org/tx/0x43234804447f8a881fffef6ff05e6e3e9eee002e14dfafe664195d29d5699371) appartient au même portefeuille. getTokenFullDetails renvoie un achat à 0,00001 ETH de test, une transaction et une vente désactivée. Le suivi des 83 reçus du déploiement ne compte pas les opérations personnelles du propriétaire.

**Création interrompue.** Le [reçu du bloc 73 019 454](https://sepolia.basescan.org/tx/0x471ddcbc464c470812f297c1beb5a553ba43cd926c4b6fda3fade49457fbc760) est réussi. L’enveloppe est transmise par un autre compte à un autre contrat. Le contrôle strict des champs from et to du reçu entraînait un faux échec après la configuration. Les données contiennent bien l’appel configureCollection pour TEST et un plafond de 10. La configuration individuelle est encore présente et la collection absente au moment du contrôle. La simulation de création depuis le compte de l’adhérent réussit avec une estimation de 3 206 485 unités de gaz. Aucun envoi de l’assistant.

**[Reprendre TEST](http://127.0.0.1:3229/u/createCollection?kind=Generative&name=TEST&description=TEST%20gen&supply=10)** avec le portefeuille d’origine. Vérifier Art génératif, TEST, TEST gen, 10. Choisir « Vérifier la collection ». Seule la lecture est automatique après ce clic. Si « Préparation déjà enregistrée » apparaît, « Finaliser la création » déclenche la dernière demande de signature. Si la collection est déjà visible dans Collections créées, ne rien renvoyer. La configuration initiale ne contient pas la description ni le choix entre Art et Generative. Le lien reprend ces valeurs du retour de l’utilisateur. La vente d’une œuvre ne crée aucune place supplémentaire.

**Technique.** src/lib/collectionConfig.ts utilise le getter de PoetryFactory et, exclusivement pour SeasonFactory 0xDAEdF0d4141e135663D01Ed275538A1CDCfa4eFF sur 84532, la lecture eth_getStorageAt du mapping configs en position 2. Vérifier à nouveau le schéma à chaque déploiement. Même nom et même créateur partagent la préparation entre art et génératif. Une divergence de plafond ou des collaborateurs existants bloquent la reprise individuelle. Le client relit l’état avant de signer et après création. Pour les achats, il vérifie Transfer et le nouveau propriétaire.

**Navigation.** L’annuaire et les deux profils interrogent /api/data/community sans cache navigateur. Les cartes et statistiques historiques restent accessibles depuis l’annuaire. Le profil sépare œuvres détenues, collections créées et économie. L’adhésion se charge automatiquement, affiche l’échéance et replie la souscription supplémentaire. Les contrats et les mécanismes des insectes restent inchangés. Le thème clair devient blanc et gris bleuté. Les tons sombres sont conservés.

**Limites.** La lecture directe est dimensionnée pour la recette. Elle couvre au maximum 500 cartes récentes, les 80 premières collections, les 100 dernières éditions de chaque collection et 1 000 jetons au total. L’interface signale les résultats partiels. Prévoir une pagination avant augmentation des volumes. La signature de finalisation de TEST, les opérations sur points, la distribution des redevances et le flux externe Discord ne sont pas validés par les essais de navigation.

**Reprise locale.** Depuis Rescoe/lab, compiler avec node build.cjs --sepolia --candidate quand les deux instances sont arrêtées. Utiliser node serve-season.cjs --candidate --preview pour le port 3229 et node serve-season.cjs --candidate pour le port 3228. Le même build sert les deux adresses. Chaque origine garde sa propre connexion. Recharger les anciens onglets. Les anciennes commandes sans --candidate peuvent afficher un build périmé.

**Contrôles.** 198 tests réussis, TypeScript, lint ciblé, vérification des secrets publics, compilation isolée et git diff --check réussis. node check-space.cjs --preview couvre les profils et les droits. L’option --resume ajoute une vérification spécifique à l’état du 17 décembre, avant finalisation de TEST, avec Gyre détenue par le compte ayant 15 points. Ne plus exiger ce scénario après un changement de cet état. node check-design.cjs ignore les éditions indisponibles et rejette les demandes d’achat dans un portefeuille simulé.

Les deux parcours Chrome ont réussi sur la compilation commune, sans exception JavaScript ni requête navigateur à Moralis. Roubzi figure dans l’annuaire et Gyre dans les profils public et privé. Les formulaires reconnaissent l’adhésion active et la reprise de TEST à la deuxième étape. Vérification du prix de cinq points sans signature. Les deux autres éditions restent proposées lors du test. Aucun achat ni création envoyé par l’assistant.

## Historique · espaces privés de l’ancien RESCOE · 17 décembre 2026

**Vérifications du 17 décembre.** 195 tests réussis dans 20 fichiers, dont six nouveaux contrôles des formulaires. TypeScript, lint ciblé, vérification des secrets publics et compilation isolée réussis. Chrome a parcouru six routes privées et huit pages publiques avec des adresses simulées et des lectures Base Sepolia. Refus des droits absents, réseau incorrect, changement de compte, déconnexion, filtre par pratique, blocage des trois collections pleines et annulation de la mise en avant vérifiés. Contrôles sur ordinateur et à 390 px en modes clair et sombre. Aucune demande de transaction, aucune requête navigateur à Moralis ni exception JavaScript observée pendant ce parcours.

**Deux instances sur le même réseau Base Sepolia.** L’instance locale 3228 reste en service pour les essais d’achat du propriétaire. La [préversion des écrans privés](http://127.0.0.1:3229/u/dashboard) utilise le même registre et des sessions de navigateur distinctes. Connecter le portefeuille acheteur sur 3229, puis choisir Actualiser après confirmation. Mes éditions Estuaire compare le compte aux propriétaires actuels des trois jetons et vérifie leur contenu. Un transfert ultérieur change ce résultat. Ce relevé est limité à Estuaire. Acheter ne donne aucun droit de publication. Ne pas acheter au nom du propriétaire.

**Périmètre.** Le profil de saison seul ouvre les nouveaux écrans. Les composants historiques restent disponibles hors profil de test. Sur /u/dashboard, le compte voit son éligibilité, ses collections actives et le quota du registre. /u/createCollection et les trois routes /mint/mintart, /mint/poesie, /mint/art-generatif partagent les formulaires de /saison. La création demande une adhésion payée active et du quota. Publier demande une adhésion payée active et une collection active du créateur. Les trois contrats connus de la série ont atteint leur plafond fixe de deux éditions. Un blocage spécifique à leurs adresses sur 84532 évite des frais de stockage inutiles. Ce blocage ne constitue pas une détection générale des plafonds.

Sur /u/admin, la lecture de owner() et admin() du registre détermine l’accès. Seul le propriétaire peut modifier la mise en avant, après confirmation et relecture de l’état. Le contrat applique le droit. La consultation via les adresses publiques ne prouve pas l’identité civile et ne donne aucun droit sur les API protégées. Au changement de compte, de réseau ou à la déconnexion du portefeuille, la vue privée se ferme. Les outils de déploiement historiques ne sont pas exposés dans ce tableau de bord.

**Interface.** Navigation du compte, formulaires par pratique, cartes de collections, administration, FAQ, CGU, contact, agenda, formations, projets, annuaire des résidents et pied de page partagent désormais davantage de couleurs et de repères typographiques. Le PDF des CGU est servi localement. Le flux Projets appelait une route absente avec le nom littéral d’une variable. La route existante /api/channel/[id] est utilisée si la variable est renseignée. La préversion isolée présente Estuaire sans dépendance Discord. Le flux externe configuré en production reste à contrôler.

**Reprise.** Depuis Rescoe/lab, une fois la préversion arrêtée, lancer node build.cjs --sepolia --preview puis node serve-season.cjs --preview. Dans un second terminal du même dossier, node check-space.cjs --preview pilote Chrome avec des comptes publics simulés, sans clé ni diffusion. Conserver le port 3228 pendant les essais du propriétaire. Les changements ne nécessitent aucune opération sur chaîne. Le travail sur les insectes reste suspendu. Aucune modification de contrat, de tarif, de quota, de royalties ou de Néo-RESCOE.

## Estuaire · reprise prioritaire du 17 décembre

**Décision la plus récente.** Reporter le chantier du catalogue, le relais automatique et le design des insectes. Aucun nouveau mint d’insecte sur Base Sepolia pendant cette reprise. Aucun changement de stockage ou de délai sur chaîne. Le seul parcours d’adhésion retenu est celui où la personne signe elle-même safeMint. Le montant de l’adhésion et les frais de mint sont payés au même moment. L’écran historique conserve son mécanisme de préparation du GIF distinct du paiement par l’adhérent. Le profil de test /saison utilise les deux clés précédemment enregistrées, sans portefeuille applicatif préfinancé pour le visiteur. La possession d’une œuvre achetée ne donne pas les droits de publication.

Avant la rectification, l’inventaire a retrouvé les 1 091 GIF référencés, soit 83, 165, 94 et 749 aux niveaux 0 à 3, 134 609 241 octets au total. Un essai Ganache isolé a été interrompu. Les pistes lab/CatalogueStorage.sol, catalogue.cjs et catalogue.test.cjs restent expérimentales et désactivées pour la recette. Ne pas déployer ces pistes ni lancer le scénario de mint d’insecte pour vérifier les achats.

**Mises en vente.** La série Estuaire a utilisé la deuxième et dernière place de chacune des trois collections de test existantes. Aucun quota augmenté. Les trois acheteurs potentiels voient un prix de 0,00001 ETH de test par œuvre hors frais réseau. Les éditions sont publiques et peuvent être achetées par un tiers. Une vente retire la disponibilité. Ne pas relancer la mise en vente.

| Œuvre | Type et jeton | Mise en vente |
| --- | --- | --- |
| Seuil | Image nº 2 | [Bloc 72 923 769](https://sepolia.basescan.org/tx/0x7fb906c3dad70c99ae242f63f309479f3538bfb07b47cd8d956c655e4a75945b) |
| Cercle de sel | Poésie nº 1 | [Bloc 72 923 775](https://sepolia.basescan.org/tx/0x821464fa6eaae467379e2e15f30d75fdb3630ed0b29569015d97fe5abe56efc1) |
| Gyre | Code génératif nº 2 | [Bloc 72 923 783](https://sepolia.basescan.org/tx/0x1ebcec69041dacaf8d7f31f6d9513667f1e56241d5811f7623a0648f5a9bf577) |

Contrôle du vendeur et du prix, lecture des empreintes de l’image et de l’archive, vérification du poème, trois simulations eth_call d’achat réussies. Aucune signature d’achat envoyée. Le premier devis de stockage de Seuil dépassait le plafond local, sans transaction. Envoi de l’image et finalisation séparés ensuite sans modification des octets. La limite de 8 Kio du formulaire ne garantit pas que toute image passe le devis en un appel. Les 11 nouvelles transactions portent le total à **83 reçus contrôlés** pour 0,000734601117397629 ETH de test de frais cumulés au bloc 72 923 954. [Relevé actuel](RECEIPTS_84532_2027.json).

Depuis Rescoe/lab, node --experimental-strip-types editions.cjs --verify simule la vente tant que les trois éditions sont disponibles. Après un achat, contrôler individuellement ownerOf, le reçu Transfer et le retrait de la vente. La simulation attend délibérément les trois annonces initiales. Le code de la série est dans lab/editions.cjs. Les fichiers d’aperçu sont dans public/editions-2027. Ne pas régénérer les visuels de référence après publication.

**Recette visuelle et technique.** Navigation, thème clair et sombre, pied de page, accueil, association, galeries et éditions harmonisés. Compilation isolée, TypeScript, lint ciblé, contrôle des secrets publics et 189 tests réussis. Chrome a contrôlé /editions sur ordinateur et mobile, puis dix parcours à 390 px sans débordement horizontal. Les trois liens des galeries pointent sur les bonnes éditions. Actualisation du compte et redirection d’adhésion validées. Aucun appel navigateur à Moralis ni exception JavaScript observés. Mauvais réseau bloqué, trois demandes d’achat vérifiées puis refusées par le portefeuille simulé. Les écrans historiques privés, les performances du catalogue complet et le règlement effectif restent à valider.

Pour reprendre sur le poste, ouvrir http://127.0.0.1:3228/editions. Si le serveur est arrêté, depuis Rescoe/lab lancer node serve-season.cjs avec le build isolé existant. Dans un second terminal du même dossier, node check-design.cjs vérifie les annonces tant qu’elles sont toutes disponibles, sans envoi de transaction.

## Déploiement de test du 17 décembre

[Registre](https://sepolia.basescan.org/address/0x206dA2F7C84d74aC367E7DD3a683C1cF86A0D05E) · [Adhésion](https://sepolia.basescan.org/address/0xE40241F7b9A79627f6c77d84646489ea01218d58) · [Stockage actif des insectes](https://sepolia.basescan.org/address/0xBAc17bD2F3Bb66E9FFbd2853980bB2A5eb5456e5) · [Reçus, adresses et frais](RECEIPTS_84532_2027.json)

Le contrôle au bloc 72 918 205 retrouve le code des contrats, les 72 reçus réussis et 100 847 722 unités de gas. Total des frais réseau L1 et L2 de 0,000605086451682273 ETH de test. Solde cumulé des trois comptes de 0,049394913548317727 ETH de test sur 0,05 reçus. Ces montants incluent les transferts internes entre destinataires de test. Le déployeur de laboratoire détient les droits administratifs et représente l’association. Deux comptes distincts de test représentent l’artiste et le relais. Ils ne constituent pas les bénéficiaires définitifs. Clés locales protégées par DPAPI et exclues de Git. Ne pas importer de portefeuille réel.

| Preuve sur Base Sepolia | Résultat |
| --- | --- |
| [Année](https://sepolia.basescan.org/tx/0x9d316312206c12c3e68888c71614c037c575004b3fbf80abd8606fbcde17b698), [essai](https://sepolia.basescan.org/tx/0x4f790a0dffbb65a5a611a95060330a5e3c69deedc43349c9ccd435a94c861ebb), [automatique](https://sepolia.basescan.org/tx/0xdb319ecd12f0fbea8459e23a96a9c2c8356c9378a4bdc774e4fb0ba94ef68d61) | Trois tokens payés sur deux comptes. Refus avant paiement par simulation RPC. Passage de 3 à 0 collections disponibles pour le compte artiste. |
| [Art](https://sepolia.basescan.org/address/0xf64c799EDD2f7D3002a2a9089e69433D36925E90), [poésie](https://sepolia.basescan.org/address/0xCc251573fc3c0591ef99D6e1FAD5D6Cd238790Fa), [génératif](https://sepolia.basescan.org/address/0x4341d7e3785764F8039b07c00778dB6F598ee7eD) | Pixel, poème et paquet fictifs retrouvés à l’identique. Trois couvertures et trois mises en avant administratives sur l’ancien site uniquement. Relecture complète RPG1 de 845 à 868 ms. Huit lectures des trois collections de 108 à 125 ms via le RPC officiel. |
| Ventes | Une vente et une revente par type à 0,00001 ETH de test. Propriétaire final contrôlé. Frais et répartition Art et génératif contrôlés par événements. Répartition poésie et collaborateurs vérifiée par soldes en local. |
| Insectes | Évolutions manuelle et automatique par signataire relais des tokens 0 et 2, niveau 1. Premier délai raccourci à une seconde du bloc 72 916 936 au bloc 72 916 962, puis [restauré](https://sepolia.basescan.org/tx/0x1e2abee62cd8c42cec7c18765f3f9af88b2915585b34836d861fb06ead33661d) à 2 592 000 secondes et relu. [Renouvellement](https://sepolia.basescan.org/tx/0xff5c5c0c4dff49f591b10c7825032f8eba28f767982e281f2c678891b1cffd5b) du token 2 de 365 jours. |
| Rôles | Le premier stockage décalait les libellés de rôle et calculait l’année sur des années fixes de 365 jours. Source initiale conservée dans lab/season/InsectImageStorageV3.initial.txt. Deux images réimportées, quatre rôles vérifiés pour chaque clé puis [changement du stockage](https://sepolia.basescan.org/tx/0x355217a89316519c5528783ba622ec01d07b8770158580db8bfc6eaa82450f28). Les trois tokens conservent leurs images et leur rôle Artiste. Le champ activeStorage du relevé fait foi. |

## Décisions et écarts

- Ancien RESCOE uniquement pour publier dans les collections expérimentales. Le compte retenu pour la recette est le portefeuille connecté à RESCOE. Le signataire doit posséder une adhésion payée encore valide et être créateur de la collection active. Aucun compte Néo associé automatiquement. Le compte à lui seul, un cadeau, un œuf ou une édition d’art ne suffisent pas. L’essai payant ouvre ce droit pendant sa validité. Le renouvellement payé peut activer un don. Le transfert d’un titre expiré efface la preuve de paiement du détenteur précédent.
- Néo reste la galerie officielle sous curation des administrateurs. Le parcours de proposition libre ajouté le 17 a été retiré par le revert local 7b93d81, arbre suivi du commit identique à bab38b4. Aucun changement de base utilisateur. Écart préexistant à trancher avant de certifier la curation systématique : canPublishDirectly dans src/modules/identity/policy.ts et publishOwnArtwork dans src/modules/artworks/service.ts permettent SELF_PUBLISH aux adhérents autonomes. Vérifier également les rôles habilités à relire. Aucune suppression de ces permissions historiques dans ce lot.
- L’éditeur d’origine reste disponible côté Néo. L’ancien site importe son paquet sans exécuter le code. Éditeur complet sur l’ancien site à porter ultérieurement. Ni l’export ni le mint ne sélectionnent une œuvre pour Néo. La simulation en boucle locale de /playground avec acteur fictif ne doit jamais servir de service public.

## Pourquoi un déploiement distinct

Les noms des contrats ne garantissent pas la compatibilité. Les sources voisines, les interfaces du site et le code précédemment interrogé ne concordent pas sur les tarifs, les méthodes du registre et les fabriques. Une adresse ne change pas de code en remplaçant son ABI côté client. Le registre paginé candidat renvoie dix champs avec description, couverture et date. L’ancien lecteur en attend sept. Les poèmes numérotent les éditions à partir de zéro, les images à partir de un. Une œuvre poétique peut occuper plusieurs identifiants. Le lecteur de saison résout le premier token du poème avant de lire son texte.

Dans le laboratoire antérieur un destinataire qui refuse l’ETH fait échouer le mint entier malgré le bon tarif. Ce scénario ne prouve pas la cause du refus historique. Rejouer chaque paiement avec les destinataires de test retenus et vérifier soldes et reçus. Un nouveau déploiement ne supprime ni historique ni NFT antérieurs. Ne pas ajouter au nouveau registre un ancien contrat dépourvu de paid et getRemainingMembershipTime.

## Candidat de test

Sources isolées dans lab/season avec provenance upstream.json, plus RescoeFileStore du dépôt voisin. HardhatRescoe conservé. Compilation Solidity 0.8.30 via IR, Shanghai, optimisation 1. Neuf contrats compilés, sept déployés à l’installation locale, deux instanciés par les fabriques. AdhesionRescoe atteint 24 402 octets sur 24 576. Recompiler à chaque changement. Le candidat d’adhésion neuf n’embarque pas la compatibilité des anciens URI. Ne pas remplacer un contrat en place avec cette version.

- Essai 0,0046 ETH, année 0,0058 ETH, année automatique 0,0077 ETH en test. Année de 365 jours. Paliers 30, 60, 90 et 185 jours. Deux mints par période de 365 jours calculée depuis l’époque Unix, sans promesse de remise à zéro au 1er janvier. Les points et les collections déjà créées restent comptés. 15 points à l’adhésion donnent trois collections à raison de cinq points par collection. La création administrative dérogatoire reste distincte de la publication.
- Répartition adhésion sur 100 000 parts, association 92 128, artiste 1 990, relais 5 882. Le propriétaire du contrat d’adhésion reçoit la part associative. Le propriétaire du registre peut retirer les recettes de points vers lui-même sur ce candidat. Garder les adresses de test séparées des comptes réels.
- **Arbitrage à confirmer avant production.** La source Art V2 et les règles Art V1 / poésie divergent. Le candidat applique aux trois pratiques la règle V1 / poésie. Première vente 10 % association et 90 % création. Revente 90 % vendeur, 3 % association et 7 % création. Avec un collaborateur à 20 % de la part création, la première vente donne 72 % au créateur et 18 % au collaborateur, puis 5,6 % et 1,4 % en revente. Ces paiements concernent la place de marché interne. L’écran de recette crée sans collaborateur et sans vente.
- /saison répond 404 sans RESCOE_TEST_CHAIN (31337 ou 84532) et RESCOE_TEST_REGISTRY valides côté serveur. Les paramètres du lecteur historique sont distincts, NEXT_PUBLIC_CHAIN_ID et NEXT_PUBLIC_RESCOE_SEASON=2027, avec adresses de test cohérentes. Ne pas faire pointer les anciens écrans vers des contrats arbitraires. Pas de modification des fichiers de secrets.
- Le portefeuille relit chaîne, compte, tarifs et habilitation. La création demande configuration puis création. Le stockage précède le mint. En cas d’interruption relire les reçus et actualiser avant de relancer. Les fragments présents sont réutilisés. Ne jamais transmettre de données personnelles. Images PNG/JPEG limitées à 8 Kio dans cet écran, poésie en texte, génératif au format RPG1. La vérification du paquet côté navigateur ne prouve ni paternité, ni innocuité. Le magasin de fichiers public n’est pas un droit de publication. Ne jamais exécuter une archive non fiable dans la page.

## Reproduire sans réseau public

Depuis Rescoe avec les dépendances des deux dépôts et du lab installées, sous PowerShell. Le build séparé évite les fichiers .env de l’application. Les commandes de test ne publient rien.

```powershell
npm.cmd run typecheck
npm.cmd test
npm.cmd run check:secrets
node lab/build.cjs
Set-Location lab
# Historique suspendu — ces scénarios créent des insectes locaux.
# npm.cmd run test:season
# npm.cmd run test:season:browser
```

Le navigateur requiert le build terminé, Chrome et le port local 3227 libre. Le laboratoire fournit un portefeuille éphémère, des images fictives et un relais simulé par un signataire local. Aucun service périodique d’évolution n’est démontré par l’appel de ce signataire.

## Résultats mesurés

- 189 tests RESCOE et 276 tests Néo réussis. TypeScript RESCOE, contrôle NEXT_PUBLIC, lint ciblé et build Next isolé réussis. Le profil isolé Base Sepolia utilise les adresses de lab/profile-season.cjs sans dépendance à une variable Moralis.
- Chaîne locale 31337, contrats réels sur Ganache. Les trois paiements donnent les écarts de solde attendus chez les trois destinataires. Refus de la clé inconnue, du tarif insuffisant, de la création gratuite, de la quatrième collection standard et de la publication expirée ou désactivée. Création dérogatoire, 6 achats et reventes, plafonds, points et retrait des recettes de points validés. Renouvellement, évolution manuelle et automatique par appel du relais, deux parents, éclosion unique, burn fictif, transfert et perte du droit vérifiés. Installation autour de 23,62 millions de gas. Archive RPG1 de 253 732 octets en 12 fragments, 57 262 015 gas, relecture identique.
- Chrome isolé, largeur 390 px, RPC local, API de navigation simulées et trafic extérieur bloqué. Mauvais réseau puis adhésion absente, paiement annuel, 3 collections, 3 publications, relecture de l’archive, 24 transactions. Zéro appel Moralis sur ce parcours. Route /saison 6,61 Kio et 433 Kio de JavaScript initial annoncé par Next. DOM prêt à 2,76 s puis 170 et 136 ms sans compilation simultanée. À froid sous charge jusqu’à 5,60 s. Douze lectures du registre local de quatre collections entre 92 et 201 ms, médiane 102 ms. Aucune mesure de LCP ni garantie sur mobile physique.

### Lecture du site depuis le poste local avec Base Sepolia

Le contrôle lab/serve-season.cjs --check du build de test a réussi avec un navigateur Chrome isolé et un fournisseur en lecture seule qui présente l’adresse publique du compte artiste. Les transactions publiques sont celles du script de recette. Le test Chrome avec transactions a utilisé Ganache. Les deux essais ne prouvent pas le comportement de la fenêtre de signature d’une extension installée ou du compte social.

| Lecture | Premier appel | Deuxième appel |
| --- | ---: | ---: |
| Membres | 478 ms | 6 ms |
| Insectes | 455 ms | 4 ms |
| Collections avec les trois œuvres | 1 567 ms | 5 ms |
| Métadonnées de l’image | 234 ms | 7 ms |
| Métadonnées génératives | 1 183 ms | 5 ms |
| État de l’adhésion | 452 ms | 337 ms |

Temps HTTP locaux sur une exécution, avec cache serveur quand disponible. Actualisation du compte depuis Chrome en 986 ms. Les six routes de lecture de pages/api/token concernées acceptent la configuration sans Moralis. Le lecteur du génératif vérifie le magasin du registre, le hash, les limites de décompression et le paquet avant de retourner seulement l’aperçu statique, les crédits, le titre et la licence. Le contrat Art de test retourne le dernier prix et le nombre de ventes. L’écran ne reconstruit pas l’historique complet à partir des événements. Les données agrégées mises en cache peuvent rester décalées pendant une heure. L’autorisation de publier est contrôlée par les contrats.

## Reprendre sur le déploiement existant

Réseau 84532. Solde de 0,05 ETH de test vérifié au bloc 72 915 723 sur 0x81919b8c62719B288D106946D4F3036A1f79C8d1 après le premier constat à zéro. Utiliser exclusivement des ETH de test. Ne jamais employer de fonds réels. Le script sepolia.cjs --deploy-store ne déploie que le magasin, il ne réalise pas la bascule.

Depuis Rescoe/lab, node --experimental-strip-types exercise-season.cjs --verify relit la chaîne avec les journaux locaux. node audit-season.cjs régénère le relevé depuis les reçus. Le contrôle doit être lancé avec les journaux de cette machine. Le JSON public reste consultable ailleurs. Ne pas rejouer le déploiement ni les étapes de transaction. Préserver les journaux private/season-84532.jsonl et private/recipe-84532.jsonl. En cas d’interruption rapprocher les hashes en attente des reçus avant toute nouvelle signature.

Pour ouvrir le site de recette depuis Rescoe/lab, node build.cjs --sepolia puis node serve-season.cjs. Ouvrir http://127.0.0.1:3228/saison et utiliser un portefeuille de test sur Base Sepolia. Les clés d’insectes fictives sont egg et wing. Le démarrage est isolé des secrets et du site normal. node serve-season.cjs --check lance et ferme sa propre instance sur le même port. Ne pas ouvrir les deux en même temps.

### Reste à éprouver avant l’ouverture

Valider la répartition des ventes et les bénéficiaires définitifs. L’automatisme vérifié est une transaction du relais de test. Le service périodique et son financement restent à contrôler. Les images fictives ne représentent pas la charge du catalogue réel. Reproduction, éclosion, expiration et exceptions de quota vérifiées localement. Pas de burn réel. Les écrans historiques ne sont pas tous raccordés au profil 2027, notamment les anciens flux Moralis et le compte social. Le parcours de test couvre les contrats et la page dédiée. Aucune ouverture mainnet, publication du site, suppression ni migration générale. Prévoir une revue indépendante avant manipulation de valeur réelle.

## Recette locale du parcours /adhesion · 18 décembre

`lab/check-adhesion.cjs` (chaîne Ganache locale, site en développement, Chrome, portefeuille de test, aucun réseau public) parcourt `/adhesion` : connexion, rôle, nom, biographie, tirage de trois insectes, choix, CGU, puis **une seule transaction signée par l'adhérent**. Le relais a payé l'image (deux morceaux, finalisation, enregistrement). Résultat : token 0 payé, annuel, expiration à un an, insecte enregistré, `tokenURI` restituant le GIF (41 Ko) on-chain. Aucun appel Moralis.

Corrections issues de cette recette :
- `/adhesion` n'est plus redirigée vers `/saison` (qui n'offrait que des insectes fictifs).
- La page lisait le stockage d'insectes V2 non configuré ; elle lit `NEXT_PUBLIC_INSECT_STORAGE_V3`.
- `finalizeImage` du relais était plafonné à 500 000 gas : toute vraie image échouait (le contrat relit tout le GIF). Limite proportionnelle à la taille. Les essais précédents n'utilisaient qu'un GIF d'un pixel.
- Le relais retombait sur des RPC publics de Base mainnet si son RPC échouait, y compris sur Sepolia ou en local. Les secours ne servent plus que sur mainnet, et chaque échec est journalisé.

À décider par le propriétaire avant tout essai sur Base Sepolia ou mainnet : le relais refuse tant que `RESCOE_SPONSORSHIP` n'est pas à `enabled` (503 « sponsorship_paused »), exige `RELAYER_PK` financé (au moins 0,0005 ETH) et, en production, `WALLET_SESSION_SECRET` (32 caractères minimum) pour les sessions de portefeuille. Ces variables ne figurent pas dans `.env` local. Aucune n'a été modifiée.
