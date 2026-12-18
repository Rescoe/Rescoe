# RESCOE — Réseau Expérimental Solidaire de Crypto‑Œuvres Émergentes

**RESCOE** est une association artistique et technique dédiée à l’exploration des croisements entre **art numérique**, **génératif**, **poésie**, **blockchain** et **pédagogie**.  
Le projet développe une infrastructure hybride mêlant œuvres on‑chain, objets physiques, expositions, formations et expérimentations économiques alternatives.

> RESCOE n’est pas une plateforme NFT classique.  
> C’est un **laboratoire vivant** où le code, l’art et le collectif co‑évoluent.

---

## 🌐 Vision

RESCOE vise à :
- Créer des **ponts durables entre artistes, développeurs et publics**
- Démocratiser l’usage de la **blockchain comme médium artistique**, pas comme simple marché
- Soutenir les **artistes émergents** par des outils concrets, sobres et maîtrisables
- Explorer des **économies hybrides** (association + structure commerciale)
- Maintenir un **ancrage physique** (ateliers, fanzines, expositions) tout en exploitant le potentiel du Web3

---

## 🧬 Axes artistiques

### 🎨 Art numérique & génératif
- Œuvres génératives (p5.js, JS, Python)
- Séries évolutives (stades, mutations, variations)
- Logique de **collections vivantes**, non figées

### 🪲 NFT évolutifs
- Œuvres organisées par **familles**
- Niveaux d’évolution (larve → imago, etc.)
- Métadatas dynamiques (lore, attributs, rareté)
- Ponts conceptuels entre **biologie, réseau et technologie**

### ✍️ Poésie & édition
- Poèmes tokenisés ou associés aux œuvres
- Fanzines physiques ↔ versions numériques
- Curation poétique humaine (pas générée automatiquement)

### 🖼️ Phygital
- Œuvres numériques exposées physiquement
- Impression, installation, projection
- QR / lien blockchain comme extension, pas substitution

---

## 🧠 Architecture technique (vue d’ensemble)

> État vérifié dans l'arbre local le **11 novembre 2026**. Le dépôt contient l'application, les ABI, des sources/outils Solidity sous `Hardhat Solidity Deploy/` et les pipelines associés. Cela ne signifie pas que chaque contrat présent est encore déployé ou canonique : les adresses et versions actives doivent être vérifiées avant toute opération on-chain.

### Stack principale
- **Application** : Next.js 15, React 18 et TypeScript
- **UI** : Chakra UI
- **Web3** : ethers.js, Web3.js, Moralis et appels RPC directs
- **Réseau actif de l'application** : Base mainnet (`chainId` 8453)
- **Données** : architecture hybride — adhésions et évolution des insectes largement on-chain ; IPFS/Pinata encore utilisés par certaines collections, œuvres et fonctions héritées
- **Indexation et services** : Moralis pour certains flux/NFT, routes API Next.js mises en cache, RPC Base avec fallback
- **Hébergement** : Vercel

Des chemins Base Sepolia et des composants plus anciens subsistent encore dans le dépôt. Ils doivent être considérés comme hérités tant qu'ils n'ont pas été requalifiés explicitement ; ne pas déduire le réseau actif du seul nom d'une variable ou d'un ancien bouton.

### Wallets
- MetaMask (par défaut)
- Connexion email / custodial (onboarding simplifié)

---

## 🔗 Architecture blockchain (conceptuelle)

Le dépôt contient des sources et des outils Solidity. L’architecture décrite comprend les modules suivants :

1. **Membership Contract**
   - Gestion des rôles et droits
   - Points, badges, accès

2. **Rescollection Manager**
   - Vérifie les droits de création
   - Autorise les collections selon le statut membre

3. **MasterFactory**
   - Déploie dynamiquement des collections
   - Supporte plusieurs types d’œuvres

4. **Collection Contracts**
   - NFT standards ou évolutifs
   - Métadatas enrichies (lore, niveaux, familles)

> Cette modularité permet à RESCOE d’expérimenter sans verrouiller les artistes dans un modèle unique.

---

## 🧪 Pipelines & automatisation

### Génération d’œuvres (exemple : insectes NFT)
- Analyse de couleur dominante
- Génération de familles
- Nommage unique et déterministe
- Génération de lore narratif
- Métadatas compatibles OpenSea / IPFS

📄 Voir : `RESCOE_Pipeline_v4.2.md`

### Métadatas
- Normalisation robuste
- Fallback automatique
- Historique de traitement
- Versionnement de pipeline

---

## 🏛️ Fonctionnalités applicatives

### 👤 Comptes & membres
- Inscription
- Attribution de rôles
- Accès conditionné aux outils

### 🖼️ Œuvres
- Consultation des collections
- Visualisation des familles
- Évolution dans le temps

### 📅 Ateliers & formations
- Réservation d’ateliers
- Sessions pédagogiques Web3
- Initiation artistes / associations

### 📖 Poésie & éditions
- Accès aux œuvres textuelles
- Fanzines numériques
- Liens vers éditions physiques

---

## 🧩 Modèle économique hybride

L’association RESCOE est déclarée. Le volet commercial ci-dessous décrit un projet de partenariat ; l’identité d’une SAS et ses liens avec l’association restent à justifier.

### 🟢 Association (RESCOE)
- Vitrine artistique
- Expérimentation
- Médiation culturelle
- Accès ouvert et pédagogique

### 🔵 SAS partenaire envisagée
- Développement Web3 sur mesure
- Vente de modules techniques
- Prestations artistes / structures
- Soutien financier à l’association

> Objectif : **pérennité sans dépendance**, expérimentation sans spéculation.

---

## 🧑‍💻 Équipe

- **Thibault** — Développeur principal & co‑fondateur  
  Art génératif, blockchain, architecture, pédagogie

- **Présidence / Administration** — Gestion associative

- **Poète curateur** — Sélection poétique & éditoriale

---

## 🚧 État du projet

- ✅ Application et pipeline de build opérationnels localement au 11/11/2026
- ✅ Adhésions et évolution des insectes migrées vers un stockage largement on-chain sur Base
- ✅ Garde-fous RPC serveur et client ajoutés les 10–11/11/2026 pour éviter les pages blanches et la boucle `failed to detect network`
- 🚧 Branche `fix/client-rpc-boucle` à fusionner ou valider avant de la considérer comme état principal
- 🚧 Usages IPFS/Pinata, chemins Base Sepolia et modules hérités encore à inventorier fonction par fonction
- 🚧 Galerie physique, nouveaux modules de réservation/curation et développements artistiques : état produit à confirmer séparément

### État Git de référence au 11/11/2026

- branche auditée : `fix/client-rpc-boucle` ;
- commit : `cee6f6a` ;
- working tree propre et branche synchronisée avec son upstream au moment de l'audit ;
- `npm run build` réussi. Le wrapper `scripts/build.js` traite un défaut connu de cleanup Next.js 15 sur Windows/NTFS après vérification des manifests produits.

La photographie détaillée et les limites de preuve sont conservées dans le vault Obsidian, note `Audit documentaire et état de reprise — 2026-11-11`.

---

## 🤝 Contribuer

RESCOE est ouvert :
- aux artistes numériques
- aux développeurs Web / Web3
- aux poètes et éditeurs indépendants
- aux structures culturelles

📬 Contact, collaborations, ateliers :  
→ via le site ou les réseaux officiels (à venir)

---

## 📜 Licence & esprit

Le code publié ici vise la **transparence, la pédagogie et la reproductibilité**.  
Les œuvres, elles, restent protégées par leurs auteurs.

> RESCOE est un espace d’expérimentation.  
> Le code est un outil, pas une fin.

---

**RESCOE — Art, code et communauté, en réseau.**  
Version documentation : 11 novembre 2026
