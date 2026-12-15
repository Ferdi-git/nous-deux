// Thèmes de couleur + écran « Je t'aime » (bouton rond au milieu de la barre).
import * as store from "./store.js";

// Les 5 thèmes. Les couleurs complètes sont dans style.css (html[data-t=...]).
export const THEMES = {
  rose:  { nom: "Rose",  emoji: "🌸", a: "#ff8a65", b: "#d6456f", barre: "#ffe3e8" },
  ocean: { nom: "Océan", emoji: "🌊", a: "#3fc1e0", b: "#2f6fdb", barre: "#d8eaff" },
  sauge: { nom: "Sauge", emoji: "🌿", a: "#a3c76b", b: "#3d8b5f", barre: "#dcefdf" },
  peche: { nom: "Pêche", emoji: "🍑", a: "#ffb347", b: "#e8662a", barre: "#ffe2cc" },
  nuit:  { nom: "Nuit",  emoji: "🌙", a: "#f472b6", b: "#a78bfa", barre: "#15122a" },
};
const valide = (t) => (THEMES[t] ? t : "rose");

export function appliquerTheme(t) {
  t = valide(t);
  document.documentElement.dataset.t = t;
  try { localStorage.setItem("nous2-theme", t); } catch {}
  // Couleur de la barre d'état (Android).
  for (const m of document.querySelectorAll('meta[name="theme-color"]')) m.content = t === "nuit" ? THEMES.nuit.barre : m.media.includes("dark") ? "#140f11" : THEMES[t].barre;
}
// Au démarrage : le dernier thème utilisé, pour ne pas voir l'app clignoter.
try { appliquerTheme(localStorage.getItem("nous2-theme")); } catch { appliquerTheme("rose"); }

// La journée change à minuit, heure de Paris.
export const jourParis = () => new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris" }).format(new Date());
// Heure d'un « je t'aime » : celle du serveur Firebase (la même pour les deux téléphones), sinon celle du téléphone.
const quand = (v) => v?.ts?.toMillis?.() ?? v?.t;
// Avec les secondes et millisecondes : « 22:13:05,123 ».
const heureFine = (ms) => new Date(ms).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: "Europe/Paris" })
  + "," + String(Math.floor(ms % 1000)).padStart(3, "0");
const heure = (ms) => new Date(ms).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" }).replace(":", " h ");

let c = null;              // outils fournis par app.js
let jour = null, aujourdhui = {}, stopJour = null;
let tousLesJours = [], stopTout = null;   // tout l'historique, pour le compteur
export const init = (outils) => { c = outils; };

// Écoute le document du jour, et se ré-abonne quand minuit passe.
export function suivreJour() {
  if (!stopTout) stopTout = store.ecouter("jetaime", (l) => { tousLesJours = l; c.rafraichir(); }, () => {});
  const j = jourParis();
  if (j === jour && stopJour) return;
  stopJour?.();
  jour = j; aujourdhui = {};
  stopJour = store.ecouterJour(jour, (d) => { aujourdhui = d; c.rafraichir(); }, (e) => c.toast("Je t'aime : " + (e.code === "permission-denied" ? "il faut publier les nouvelles règles Firestore." : e.code)));
}
export function arreter() { stopJour?.(); stopTout?.(); stopJour = stopTout = null; jour = null; aujourdhui = {}; tousLesJours = []; }
setInterval(() => { if (c?.moi()) suivreJour(); }, 60000);
document.addEventListener("visibilitychange", () => { if (!document.hidden && c?.moi()) suivreJour(); });

// Qui l'a dit en premier aujourd'hui (ou null).
function premier() {
  const l = Object.entries(aujourdhui).filter(([, v]) => v?.t).sort((x, y) => quand(x[1]) - quand(y[1]));
  return l.length ? { uid: l[0][0], ...l[0][1] } : null;
}

// Thème à afficher : celui du premier qui a dit « je t'aime » aujourd'hui, sinon le mien.
export function themeDuJour(monTheme) {
  const p = premier();
  return valide(p ? p.theme : monTheme);
}
export const themeImpose = () => { const p = premier(); return p && p.uid !== c.moi().uid ? p : null; };
// Point sur le cœur : l'autre l'a dit et pas encore moi.
export const pointCoeur = () => !aujourdhui[c.moi().uid] && Object.keys(aujourdhui).some((u) => u !== c.moi().uid);

// Petit cœur (barre du bas) et grand cœur dégradé (écran Je t'aime). Dessins fixes.
export const ICONE_COEUR = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>';
const FORME = "M50 90C47 88 4 62 4 30 4 15 15 4 29 4c10 0 17 6 21 14 4-8 11-14 21-14 14 0 25 11 25 26 0 32-43 58-46 60z";
const GRAND_COEUR = `<svg class="forme" viewBox="0 0 100 94" aria-hidden="true">
  <defs>
    <linearGradient id="gc-degrade" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:var(--accent2)"/><stop offset="1" style="stop-color:var(--accent)"/></linearGradient>
    <radialGradient id="gc-reflet" cx=".3" cy=".25" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
  </defs>
  <path d="${FORME}" fill="url(#gc-degrade)"/>
  <path d="${FORME}" fill="url(#gc-reflet)"/>
  <path d="M20 22c3-6 9-9 15-8" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="3.5" stroke-linecap="round"/>
</svg>`;

function pluie(depuis) {
  const r = depuis.getBoundingClientRect();
  for (let i = 0; i < 24; i++) {
    const h = c.el("i", { className: "coeur pluie", textContent: "♥" });
    const x = (Math.random() - 0.5) * 260, y = 120 + Math.random() * 260;
    h.style.cssText = `left:${r.left + r.width / 2 - 8}px;top:${r.top + r.height / 2}px;--x:${x}px;--y:-${y}px;font-size:${14 + Math.random() * 18}px;animation-delay:${Math.random() * 300}ms`;
    document.body.append(h);
    setTimeout(() => h.remove(), 2200);
  }
}

// Horloge en direct, avec les millisecondes (heure de Paris). Tourne seulement quand elle est à l'écran.
let horlogeEnCours = false;
function lancerHorloge() {
  if (horlogeEnCours) return;
  horlogeEnCours = true;
  const tic = () => {
    const h = document.querySelector(".horloge");
    if (!h) { horlogeEnCours = false; return; }
    if (!document.hidden) h.textContent = heureFine(Date.now());
    requestAnimationFrame(tic);
  };
  requestAnimationFrame(tic);
}

export function afficher(liste) {
  const { el, moi, prenom, monTheme } = c;
  const moiUid = moi().uid;
  const autre = Object.keys(aujourdhui).find((u) => u !== moiUid) || c.autreUid();
  const leMien = aujourdhui[moiUid];
  const lAutre = autre ? aujourdhui[autre] : null;
  const p = premier();
  const nomAutre = autre ? prenom(autre) : "L'autre";
  const t = THEMES[themeDuJour(monTheme())];

  const date = new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Paris" });
  const ecran = el("div", { className: "accueil" }, el("p", { className: "date", textContent: date.charAt(0).toUpperCase() + date.slice(1) }),
    el("p", { className: "horloge", textContent: heureFine(Date.now()) }));
  lancerHorloge();

  if (!leMien) {
    if (lAutre) {
      ecran.append(el("h2", { textContent: `${nomAutre} t'a dit je t'aime ❤️` }),
        el("p", { className: "sous", textContent: `à ${heure(quand(lAutre))} · tu as son thème ${t.emoji} ${t.nom} jusqu'à minuit` }));
    } else {
      ecran.append(el("h2", { textContent: `Bonjour ${prenom(moiUid)}` }),
        el("span", { className: "bandeau", textContent: `Ton thème : ${t.emoji} ${t.nom}` }));
    }
    const bouton = el("button", { type: "button", className: "gros-coeur" });
    bouton.innerHTML = GRAND_COEUR;
    bouton.append(el("span", { textContent: lAutre ? "Moi aussi" : "Je t'aime" }));
    bouton.onclick = () => {
      bouton.disabled = true;
      pluie(bouton);
      c.ecrire(store.direJeTaime(jour, moiUid, valide(monTheme())));
    };
    ecran.append(bouton, el("p", { className: "sous explication", textContent: lAutre
      ? "Ton tour ! (ça ne change plus le thème aujourd'hui)"
      : "Une fois par jour. Le premier qui le dit impose son thème à l'autre jusqu'à minuit." }));
  } else {
    ecran.append(el("h2", { textContent: "Tu lui as dit ❤️" }));
    if (p?.uid === moiUid && !lAutre) ecran.append(el("span", { className: "bandeau", textContent: `${t.emoji} Ton thème pour ${nomAutre} aujourd'hui` }));
    const fait = el("div", { className: "gros-coeur fait" });
    fait.innerHTML = GRAND_COEUR;
    // L'heure exacte, à la milliseconde.
    fait.append(el("span", { className: "heure-exacte", textContent: "Dit à\n" + heureFine(quand(leMien)) }));
    ecran.append(fait);
    const carte = el("div", { className: "carte message" }, autre ? c.avatar(autre) : el("span", { textContent: "💌" }));
    if (lAutre) {
      // Les deux heures à la milliseconde près, pour départager.
      const ecart = Math.abs(quand(leMien) - quand(lAutre));
      carte.append(el("div", {}, el("b", { textContent: `${nomAutre} te l'a dit aussi` + (p?.uid === autre ? ", en premier 😉" : "") }),
        el("span", { className: "sous heures-fines", textContent: `${nomAutre} : ${heureFine(quand(lAutre))}\nToi : ${heureFine(quand(leMien))}` }),
        el("small", { className: "ecart", textContent: ecart < 60000 ? `À ${(ecart / 1000).toLocaleString("fr-FR", { maximumFractionDigits: 3 })} s près ! 😱` : "" })));
    }
    else carte.append(el("div", {}, el("b", { textContent: `${nomAutre} ne te l'a pas encore dit` }), el("span", { className: "sous", textContent: p?.uid === moiUid ? "Ton thème lui est imposé jusqu'à minuit 😏" : "" })));
    ecran.append(carte);
  }
  ecran.append(compteur(moiUid, autre));
  liste.classList.remove("anim");
  liste.replaceChildren(ecran);
}

// Compteur : combien de jours chacun a dit « je t'aime » EN PREMIER,
// et, en petit, combien de jours il ou elle l'a dit tout court.
function compteur(moiUid, autre) {
  const { el, prenom, avatar } = c;
  const jours = {}, premiers = {};
  for (const d of tousLesJours) {
    const l = Object.entries(d).filter(([k, v]) => k !== "id" && v?.t).sort((x, y) => quand(x[1]) - quand(y[1]));
    for (const [u] of l) jours[u] = (jours[u] || 0) + 1;
    if (l.length) premiers[l[0][0]] = (premiers[l[0][0]] || 0) + 1;
  }
  const gens = [moiUid, autre].filter(Boolean);
  const nb = (u) => premiers[u] || 0;
  const max = Math.max(0, ...gens.map(nb));
  const meneurs = gens.filter((u) => nb(u) === max);
  const colonnes = gens.map((u) => el("div", { className: "score" + (max && meneurs.length === 1 && meneurs[0] === u ? " meneur" : "") },
    avatar(u), el("b", { className: "nombre", textContent: nb(u) }), el("span", { textContent: prenom(u) }),
    el("small", { textContent: `fois en premier · l'a dit ${jours[u] || 0} jour${(jours[u] || 0) > 1 ? "s" : ""}` })));
  let phrase = "Personne ne l'a encore dit… à vous de jouer ❤️";
  if (max) phrase = meneurs.length > 1 ? "Égalité parfaite, vous êtes trop mignons 🥹"
    : `${prenom(meneurs[0])} le dit en premier le plus souvent 💁‍♀️ (${max - Math.min(...gens.map(nb))} de plus)`;
  // Total des « je t'aime » GAGNANTS (dits en premier), vous deux ensemble : un par jour au plus.
  const ensemble = Object.values(premiers).reduce((x, y) => x + y, 0);
  return el("div", { className: "carte compteur" },
    el("div", { className: "total-jetaime" }, el("b", { textContent: ensemble }), el("span", { textContent: `« je t'aime » gagnants au total, à vous deux ❤️` })),
    el("p", { className: "titre-compteur", textContent: "Qui dit « je t'aime » en premier ?" }),
    el("div", { className: "scores" }, ...colonnes),
    el("p", { className: "sous", textContent: phrase }));
}
