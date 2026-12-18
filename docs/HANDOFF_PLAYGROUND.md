# RESCOE Playground · reprise du 16 décembre 2026

## Reprise prioritaire · retour adhérent du 17 décembre

Lire [la recette](RECETTE_2027.md) pour les reçus de Gyre, de la carte et de la préparation de TEST. La transaction de configuration a abouti. Ne pas répéter cette étape. L’adhérent reste seul signataire de la création. Utiliser désormais le même build sur les deux ports, profil --candidate. L’ancien état ci-dessous est historique.

## Reprise · écrans privés du 17 décembre

[Mon espace](http://127.0.0.1:3229/u/dashboard) sur le port 3229, [achats en cours de validation par le propriétaire](http://127.0.0.1:3228/editions) sur 3228. Utiliser le même portefeuille et Base Sepolia, puis Actualiser. Lire [le rapport](RECETTE_2027.md) avant de relancer. L’instance 3228 est antérieure aux écrans privés. Aucun chantier insecte à reprendre. Ne pas redéployer.

## Point précédent · Estuaire

Trois éditions disponibles à l’achat lors de la mise en vente sur Base Sepolia. Les 83 reçus incluent les 72 précédents. Consulter [la recette 2027](RECETTE_2027.md). Ne pas les acheter à la place du propriétaire. La dernière correction reporte les travaux sur les insectes et leur relais. Aucun pré-mint. L’adhérent signe et paie le mint avec l’adhésion.

## Rectification prioritaire du 17 décembre 2026

Lire [la recette 2027](RECETTE_2027.md) en premier. Publication sur l’ancien site réservée au compte signataire avec adhésion payée active. Néo reste sous curation. Proposition libre retirée au commit local 7b93d81. Attention à l’exception historique SELF_PUBLISH. La dernière instruction autorise la recette et la publication des contrats sur Base Sepolia uniquement. Déploiement 84532 effectué, trois adhésions et trois collections testées, 72 reçus contrôlés. Reprendre sur le registre 0x206dA2F7C84d74aC367E7DD3a683C1cF86A0D05E. Ne pas redéployer. Conserver les données antérieures.

## Historique du 17 décembre 2026 avant rectification

Le mandat du 17 décembre autorise la poursuite locale. Aucun effacement, paiement, signature de portefeuille, push ni déploiement public. Le propriétaire autorise un départ sans données de développement lors de la bascule finale seulement et garde la main sur les tokens réels. Les travaux locaux sont toujours nécessaires en plus des commits. Le rapport de proposition libre a été retiré avec la fonctionnalité.

**Résultats.** Depuis lab, npm.cmd test réussit les trois scénarios. Sur un nouveau déploiement de la source voisine AdhesionRescoe avec un destinataire artiste contractuel de test, le même appel annuel au montant exact échoue avec TransferFailed lorsque le destinataire refuse l’ETH puis réussit quand il l’accepte. Un mint local séparé avec 123 wei de surplus vérifie par différences de soldes le remboursement après frais, les parts association, artiste et relais (92 128, 1 990 et 5 882 sur 100 000), le solde nul du contrat et l’unique token reçu. Il s’agit des paramètres de cette source. Aucun tarif commercial n’en découle.

**Hypothèse ouverte.** Cette expérience isole un mécanisme possible. Elle ne prouve ni le rôle défaillant ni la cause sur la copie du bloc 71 132 761. Le contrat local à deux tarifs diffère du contrat observé avec trois lectures. Aucune nouvelle interrogation publique le 17. Les hypothèses EIP-7702, adresses et ABI restent à contrôler sur traces compatibles. Pour le futur contrat, tester préalablement chaque destination finale et chaque mode. Le registre historique, ses quinze sélecteurs non retrouvés et le compteur local du pilote ne sont toujours pas équivalents. Aucun renouvellement annuel du quota de collections présumé.

**Pont et reçus.** Dans lab/studio.cjs, vérifier un seul événement Published du fichier et de l’artiste, le statut du reçu, l’émetteur, le contrat, le hash de bloc relu et le contenu du token. Le statut renvoie aussi le bloc et les frais en wei. Depuis lab, node --experimental-strip-types browser.cjs --atelier a retrouvé une preuve identique après rechargement et restitué l’archive de 256 190 octets à l’identique. Décision simulée distincte. La preuve lie le compte de laboratoire à l’édition. Elle n’authentifie pas l’auteur humain du fichier et n’accorde aucun droit de représentation. Les 183 tests RESCOE et le lint ciblé du laboratoire passent. Pas de nouveau build Next du Playground, le navigateur réutilise le build isolé existant.

**Suite.** Le premier parcours sans crypto est dans Néo. Aucune publication ou ingestion automatique. Préparer l’autorisation d’usage et l’accrochage avant d’envisager une liaison au reçu du Playground. Les remarques de décembre ci-dessous sur l’inventaire et l’état initial restent datées du 16.

**Décision de recette** — validation locale possible, ouverture financière suspendue. Dépense réelle 0 ETH, 0 USD, aucun service payant engagé, aucune transaction publique, aucun push. Ne jamais utiliser un compte de production pour ces essais. Lire aussi le [dossier technique et financier](RECETTE_PLAYGROUND.md).

## État de travail

Commencer par `git status --short` dans chaque dépôt. RESCOE part de cee6f6a sur fix/client-rpc-boucle. README modifié, AGENTS, état des lieux, principes et prompt non suivis sont antérieurs. Néo part de eeaf9b1 sur main. Les cinq documents suivis modifiés, AGENTS, notes juridiques, diagnostic, scripts pylônes et tmp existaient déjà. L’export seul a été commité localement dans Néo en bab38b4. HardhatRescoe sans Git est resté en lecture seule. La note de principes du vault et sa copie déposée avaient la même empreinte. Ne pas nettoyer les répertoires ni ajouter globalement les changements.

Travaux récupérés par différence depuis 15ae685 vers a0be53e hors documents, avec adaptation manuelle de Faucet et token/insects, puis intégration des lectures groupées de 0dab798. Une intégration complète de 96d4a7d aurait réintroduit des providers par requête. Les artefacts de ce0afca servent à comparer les sources. Aucune fusion globale. Les anciennes routes JS remplacées par TS gardent leur URL.

## Reproduire sur Windows

Node 22.19.0, npm 10.9.3 et Chrome installé. Les trois dossiers doivent rester voisins. Utiliser une copie de travail sans fichiers d’environnement réels. Les dépendances de Néo doivent être installées pour le montage de son atelier. Au départ les dépendances RESCOE manquaient, lint impossible, aucun Vitest configuré. Première installation par npm ci puis mise à jour des dépendances après intégration. Le typage de référence était vert. Dans un clone propre, depuis Rescoe, utiliser les verrous fournis.

```powershell
npm.cmd ci --legacy-peer-deps --ignore-scripts --no-audit --no-fund
npm.cmd test
npm.cmd run typecheck
npm.cmd run check:secrets
git diff --check
node ../Neo-Rescoe/node_modules/eslint/bin/eslint.js --config lab/eslint.config.cjs "lab/*.cjs" "src/lib/*.ts" pages/playground.tsx src/server/security "tests/**/*.ts" pages/api
node lab/build.cjs --before
node lab/build.cjs
Set-Location lab
npm.cmd ci --ignore-scripts --no-audit --no-fund
npm.cmd test
node --experimental-strip-types browser.cjs --atelier
```

Le build appelle directement Next dans isolated-build sans recopier de .env et sans accepter un manifeste périmé comme preuve de succès. Le dossier before provient de git archive cee6f6a. Seuls public/faq et public/config sont copiés sous public. Les avertissements de configuration manquante et les pages sans données réelles sont attendus. Pour une nouvelle référence, utiliser un dossier de travail vierge afin d’écarter les reliquats de copie. Logs locaux dans isolated-build/{before,after}/build.log. Ne pas déployer ces copies.

Le banc compile solc 0.8.30, viaIR, optimiseur 1, Shanghai, OpenZeppelin 4.9.6. Hardhat EDR refusé par Windows (ERR_DLOPEN_FAILED), remplacement par Ganache 7.9.2 en mémoire, repli JS si µWS absent. SHA-256 des entrées extérieures utilisées, à comparer avec Get-FileHash avant de reprendre.

|Source|SHA-256|
|---|---|
|HardhatRescoe/contracts/AdhesionRescoe.sol|7594534F2CD32722EF45C8CBC56EBAC7F53F56F6FBE8AD2C79EC42986C6C94CD|
|HardhatRescoe/contracts/IReward.sol|BB41B4E9ABF7B6B91108A981C5F61841A104033BC747533C5FABCA99F9FA7D30|
|Neo-Rescoe/contracts/src/RescoeFileStore.sol|6076C6420A3BB425062A563738A643E555CDD82E7291465FCBD55275237EC70B|

## Résultats et reprise manuelle

- RESCOE, 174 tests récupérés puis **183 réussis sur 17 fichiers**. Typage, contrôle NEXT_PUBLIC et git diff --check réussis après correction d’un contrat manquant dans useUserCollections. Le lint historique `npm.cmd run lint` échoue car Next demande de créer une configuration interactive. Le contrôle ESLint ciblé ci-dessus passe après correction de trois constructeurs de promesses. Il utilise le parseur de Néo et 16 règles explicites. Il ne couvre pas l’ensemble du front.
- Laboratoire, **3 scénarios réussis** incluant compilation, refus des réseaux, chaîne, conservation des fonds, quota, transfert d’administration, panne, rejeu, réorganisation et export des ventes. Néo, **74 tests atelier**, types et ESLint ciblé réussis, voir [le rapport](../../Neo-Rescoe/docs/reports/PLAYGROUND_2026-12-16.md). Pas de build applicatif complet de Néo.
- Next 15.5.7, accueil First Load JS 1,39 Mo → 1,02 Mo, partagé 795 → 357 ko, _app 713 → 275 ko. /playground 360 ko. Builds 252 028 ms puis 128 710 ms avec caches différents. Ces mesures n’établissent pas un gain de latence réseau.
- Chrome sans extension, profil éphémère, requêtes externes bloquées. API de galerie simulée sur données de test. Mobile 390 × 844, 6 premières cartes, bouton au clavier, fiche réelle de l’œuvre 6, retour avec focus et écart corrigé de 2 762 à 0 px. Bureau 1280 × 840, défilement automatique, 14 liens distincts sur 15 entrées, une requête collections et fin sans boucle. Test de navigation ciblé, audit lecteur d’écran, contrastes et appareils physiques à faire. Le fil présente progressivement le lot disponible des collections mises en avant, limité en amont aux premiers tokens d’art et de poésie. Il manque la pagination de tout le catalogue.
- `browser.cjs --atelier` monte Atelier et son moteur réel sur localhost:3212 et 127.0.0.1:3213 avec actions serveur inaccessibles. Le sandbox interdit service worker et accéléromètre. Export Mon croquis, refus de modification, rechargement du brouillon, édition locale confirmée, lecture complète identique, reprise, proposition puis acceptation simulée. La base Néo et la galerie officielle ne sont jamais alimentées. Les décisions positives et négatives sont testées sur contrat. Pas de test d’un refus de signature dans un vrai wallet, de sélection d’insecte dans le profil connecté ou de paiement réel.

Pour la démonstration après build, ouvrir deux consoles depuis Rescoe, sans configuration réelle.

```powershell
Set-Location isolated-build/after
node ../../node_modules/next/dist/bin/next start -H 127.0.0.1 -p 3210
```

```powershell
Set-Location lab
node --experimental-strip-types -e "require('./publication.cjs').fixture().then(s=>require('node:fs').writeFileSync('private/demo.json',s,{flag:'wx'}))"
node --experimental-strip-types studio.cjs
```

Créer le dossier ignoré lab/private s’il manque. Importer demo.json dans http://127.0.0.1:3210/playground puis confirmer, proposer et saisir `oui 1` ou `non 1` dans la seconde console. Vérifier le statut. Le service local 3211 utilise des comptes jetables. Garder les ports privés. Hors origine locale exacte, seul le brouillon est proposé. Après un délai, vérifier le statut avant de relancer. Le fichier et la session permettent de reprendre le brouillon. Arrêter les deux processus avec Ctrl+C efface la chaîne en mémoire, conserver le paquet original.

## Prochaine intervention

1. Reconstituer la source exacte et le bloc de déploiement de chaque adresse active. Rejouer l’adhésion dans une VM compatible avec les délégations EIP-7702. Avant toute opération financière, résoudre les écarts et faire valider les bénéficiaires.
2. Relier la publication au vrai registre et à ses quotas cumulés, traiter la preuve d’auteur, puis répéter la recette sur une chaîne persistante isolée. Compléter le rapprochement des reçus et la sélection explicite côté Néo. Garder le relais fermé.
3. Seulement sur nouveau mandat, passer à un réseau public d’essai selon le dossier technique. Aucun mandat de dépense déduit de cette recette.

### Texte prêt pour le vault hors racines inscriptibles

> 2026-12-16 · Dans 01 - Projets/Rescoe, relier la décision du 16 décembre à Rescoe/docs/HANDOFF_PLAYGROUND.md et RECETTE_PLAYGROUND.md. La découverte reste libre. L’atelier Néo exporte sur demande, le Playground publie en simulation et la curation reste distincte. Le compteur historique de collections dépend des points divisés par cinq et d’une adhésion active selon la source candidate. Aucun reset annuel de ce compteur démontré. Registre du manifeste vide au bloc 71132761, adhésion configurée différente du manifeste, prix lus séparément et transfert à expliquer sur fork. Ne pas activer les paiements. Conservation RPG1 vérifiée en local. Anciens contenus IPFS à préserver. Multisig différé, aucune ouverture après cent ans. Dépense 0, aucune transaction publique.
