# Design et cohérence · 18 décembre 2026

**Palette (identité d'origine du site)** : bleu nuit `#011C39`, bleu profond `#00416A`, or `#FFEDA6`, crème `#FFFBE8`. Mode sombre par défaut, comme à l'origine. Le rouge/rose de la refonte précédente est retiré.

**Changer de couleur d'accent en un endroit** : `src/styles/site.css`, variables `--accent` (fonds de boutons), `--ember` (texte et traits d'accent), `--paper`, `--ink`, `--wash`, `--quiet`, `--rule` ; et `src/styles/theme.ts`, objet `colors.brand` plus `blueScale` / `goldScale`. Les teintes décoratives de Chakra (rose, violet, turquoise, cyan) sont ramenées à `blueScale`, orange et jaune à `goldScale`. Rouge et vert restent pour erreurs et succès.

**Accueil** : toutes les sections d'origine sont de retour (introduction, œuvre et poème du jour, bénéfices, carrousel, collections avec mix d'œuvres et poèmes, artistes en résidence, derniers adhérents, appel à adhérer). Ajouts conservés de la refonte précédente : la série à la une, l'accès à l'atelier, le fil d'œuvres. `PortfolioShelf` n'est plus utilisé sur l'accueil (le fichier reste).

**Sobriété** : plus d'apparition au défilement, de halo pulsé, de survol qui déplace ou agrandit, de flou sur les cartes, de dégradés de couleur ni de bordures animées. Conservés : l'insecte de l'en-tête, les écrans de chargement, l'animation d'évolution des insectes.

**Menus, listes, champs, fenêtres, tiroirs, bulles** : un seul style défini dans `theme.ts` (fond `--paper`, trait `--rule`, survol `--wash`, angles quasi droits, sans ombre).

**Menu du compte** : un seul menu « Mon espace » (`src/lib/accountMenu.ts`, testé).

**Erreur « Runtime AbiError » sur toutes les pages** : la lecture du rôle passait par le réseau du portefeuille ; un portefeuille sur un autre réseau (Base Sepolia, par exemple) renvoyait des données vides et déclenchait l'erreur partout. Elle passe maintenant par le RPC du site, réseau fixé.
