# Nous Deux

Notes partagées, restos et films notés par chacun, liste « à faire ».
HTML/CSS/JS sans compilation, Supabase pour les comptes et les données, GitHub Pages pour la mise en ligne.

## Où est quoi

- `store.js` : tout ce qui parle à Supabase (lecture, écriture, mode hors ligne, connexion).
- `supabase-config.js` : l'adresse du projet Supabase et sa clé publique.
- `supabase.js` : la bibliothèque officielle, copiée telle quelle (@supabase/supabase-js 2.121.0, `dist/umd/supabase.js`).
- `supabase/migrations/` : la base et ses règles d'accès. `supabase/functions/` : le code qui tourne chez Supabase.
- `aujourdhui.js` : la première page. Elle réunit le reste ; ses lignes sont préparées dans `app.js` (`lignesDuJour`).
- `recherche.js` : « Rechercher partout », « Ajouter n'importe quoi » et ce qui arrive du bouton « Partager » d'une autre app (Android).
- `souvenirs.js`, `film.js`, `livre.js`, `ceremonie.js` : calendrier des humeurs, film du mois, livre de l'année en PDF, cérémonie de fin d'année.
- `prefere.js` (les questions sont dans la liste `QUESTIONS`), `cesoir.js`, `arrive.js` : tu préfères, quel film ce soir, j'arrive.
- `onglets.js`, `copie.js` : choisir ses onglets, garder une copie de tout dans un fichier.
- `supabase/functions/recette/` : lit les ingrédients d'une recette à partir de son lien.
- `endroits.js`, `carte.js` : la page « Endroits » et son fond de carte (OpenFreeMap, gratuit et sans clé). `maplibre.js` et `maplibre.css` : la bibliothèque officielle (maplibre-gl 5.24.2, licence BSD-3).
- `demenagement.js` et `supabase/functions/demenagement/` : passage depuis Firebase, à retirer quand vous l'aurez fait tous les deux.
- `notifs.js` et `supabase/functions/notifier/` : les notifications sur les téléphones. La base les déclenche (trigger `push_prevenir`) ; pour tout couper : `update push_reglages set actif = false`.
- `.github/workflows/visite.yml` : une petite visite par jour, pour que le projet Supabase gratuit ne se mette pas en pause.
- `android/` : la petite app Android du widget d'écran d'accueil : humeur, photo du jour et « J'arrive » de l'autre. Elle lit seulement. `android/construire.sh` fabrique le fichier à installer ; la clé de signature est gardée hors du dépôt.

## Bon à savoir

- Dépôt public = code visible de tous. Vos données restent protégées par les règles de la base : ne les ouvre jamais à tout le monde.
- Hors ligne, les modifications partent au retour du réseau.
- Si vous modifiez le même texte en même temps, le dernier enregistrement gagne.
- Nouvelle rubrique : une ligne dans `RUBRIQUES` (`app.js`) et son nom dans la liste `col` de la table `documents`.
- Un fichier changé : monter la version dans `sw.js`.
- Sur les téléphones : ouvre `https://ferdi-git.github.io/nous-deux/installer.html`.
