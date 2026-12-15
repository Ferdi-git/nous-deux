# Nous Deux

Notes partagées, restos et films notés par chacun, liste « à faire ».
HTML/CSS/JS sans compilation, Firebase pour les comptes et les données.

## Installation (une seule fois)

1. **Projet** : sur https://console.firebase.google.com, crée un projet (offre gratuite « Spark », Analytics inutile).
2. **Comptes** : Authentication > Commencer > activer « Adresse e-mail/Mot de passe ».
   Onglet Users > Ajouter un utilisateur : un pour toi, un pour ta copine. Note les deux « UID ».
3. **Config** : Paramètres du projet > Vos applications > icône Web `</>`.
   Copie les valeurs de `firebaseConfig` dans `firebase-config.js`.
4. **Base** : Firestore Database > Créer une base (région en Europe, mode production).
   Onglet Règles : colle le contenu de `firestore.rules`, remplace `UID_TOI` et `UID_COPINE`, publie.
5. **Mise en ligne** : crée un dépôt GitHub, envoie tous ces fichiers à la racine,
   puis Settings > Pages > « Deploy from a branch » > `main` / `/ (root)`.
6. **Sur les téléphones** : envoie-toi (et à ta copine) le lien `https://TON-PSEUDO-GITHUB.github.io/NOM-DU-DEPOT/installer.html`
   et ouvre-le : Chrome sur Android (bouton « Installer »), Safari sur iPhone (3 étapes illustrées).

Dans l'app, touche « 👤 Moi » en haut pour mettre ton prénom.

## Bon à savoir

- Dépôt public = code visible de tous. Vos données restent protégées par les règles : ne les ouvre jamais à tout le monde.
- Hors ligne, les modifications partent au retour du réseau.
- Si vous modifiez le même texte en même temps, le dernier enregistrement gagne.
- Nouvelle rubrique : une ligne dans `RUBRIQUES` (`app.js`) et un bloc dans `firestore.rules`.
