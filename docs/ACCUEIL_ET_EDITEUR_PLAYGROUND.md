# Accueil et éditeur de code du Playground

L’aperçu local utilise le profil Base Sepolia et le port 3238. Depuis `Rescoe/lab`, compiler avec `node build.cjs --sepolia --editor`, puis démarrer avec `node serve-season.cjs --editor`.

## Accueil

La une conserve les six études de Pylônes. Les deux présentations « En regard » montrent les images et les poèmes du catalogue. Chaque présentation avance toutes les douze secondes et dispose de commandes de défilement. Le survol suspend la rotation et le focus clavier la met en pause. Le réglage système de réduction des animations désactive le défilement automatique. Les collections se feuillettent manuellement. Les liens d’édition, le fil d’œuvres et les entrées vers les artistes, l’adhésion et les ateliers restent accessibles.

## Code

Sur `/playground`, modifier un croquis p5.js puis choisir « Lancer le dessin ». L’éditeur utilise le moteur 1.11.13 et les règles de rendu du projet Néo. Les ressources figées se trouvent dans `public/visuels/origine/code`. Le script `lab/prepare-code.cjs` les reconstitue à partir du dépôt voisin. L’iframe possède une origine opaque, le protocole de Néo et un identifiant par lancement. Seul le code source du croquis est mémorisé par le navigateur.

L’export prend l’image de la première frame, le code, la graine fixe `rescoe`, les crédits, le titre et la licence. Le paquet passe par `verifyPackage` avant son téléchargement et sa reprise dans le formulaire d’import existant. Ce parcours couvre les croquis p5.js à fichier unique. Le code importé via le formulaire JSON reste inactif. Les achats, l’adhésion et le mint restent dans leurs parcours existants.

Le contrôle `node check-editor.cjs` s’exécute depuis le dossier lab avec l’aperçu ouvert. Il couvre le rendu du code, l’export, les erreurs de syntaxe, les œuvres suivantes et la largeur de l’accueil dans les deux thèmes.
