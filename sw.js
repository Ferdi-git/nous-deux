// Garde l'app disponible hors ligne. Réseau d'abord, pour recevoir les mises à jour.
const CACHE = "nous2-v44";
const SDK = "https://www.gstatic.com/firebasejs/13.5.0";
const FICHIERS = ["./", "index.html", "style.css", "app.js", "cadeaux.js", "tmdb.js", "lieux.js", "sorties.js", "menage.js", "noter.js", "notifs.js", "annee.js", "coeur.js", "repas.js", "store.js", "firebase-config.js",
  "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png", "badge.png",
  "installer.html", "installer.js",
  `${SDK}/firebase-app.js`, `${SDK}/firebase-auth.js`, `${SDK}/firebase-firestore.js`];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS)).then(() => self.skipWaiting()));
});

// Supprime les anciennes versions du cache, puis prend la main sur les pages ouvertes.
self.addEventListener("activate", (e) => e.waitUntil(
  caches.keys()
    .then((cles) => Promise.all(cles.filter((c) => c !== CACHE).map((c) => caches.delete(c))))
    .then(() => self.clients.claim()),
));

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  const aNous = url.origin === location.origin || e.request.url.startsWith(SDK);
  if (e.request.method !== "GET" || !aNous) return;
  e.respondWith(
    // "no-cache" : on redemande toujours au serveur la dernière version (GitHub garde sinon une copie 10 minutes).
    fetch(e.request, { cache: "no-cache" })
      .then((rep) => {
        if (rep.ok) { const copie = rep.clone(); caches.open(CACHE).then((c) => c.put(e.request, copie)); }
        return rep;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true })),
  );
});

// Notifications (voir notifs.js). Le tag remplace la précédente du même genre au lieu de les empiler ;
// une humeur changée plusieurs fois ne fait vibrer le téléphone qu'une fois.
self.addEventListener("push", (e) => {
  let m = {};
  try { m = e.data?.json() || {}; } catch { /* message illisible : on affiche quand même quelque chose */ }
  const type = m.type || "divers";
  e.waitUntil(self.registration.showNotification(m.titre || "Nous Deux ♥", {
    body: m.texte || "", icon: "icon-192.png", badge: "badge.png", lang: "fr", tag: type, renotify: type !== "humeur",
  }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((l) => {
    const ouverte = l.find((w) => w.url.startsWith(self.registration.scope) && !w.url.includes("installer.html"));
    return ouverte ? ouverte.focus() : self.clients.openWindow("./");
  }));
});
