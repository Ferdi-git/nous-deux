// Humeur du jour : un emoji à côté de la photo de profil, qui s'efface tout seul à minuit (heure de Paris).
// Rangée dans la fiche de chacun, membres/{uid}.humeur = { emoji: "🥰", jour: "AAAA-MM-JJ" } :
// chacun n'écrit que dans SA fiche, l'autre la lit.
// Gardée aussi pour le calendrier (souvenirs.js) : reglages/humeurs-AAAA-MM = { uid: { "AAAA-MM-JJ": "🥰" } }.
import * as store from "./store.js";

let c = null;            // outils fournis par app.js
let humeurs = {};        // { uid: { emoji, jour } }
let redessiner = null;   // feuille ouverte : on la met à jour quand l'autre change d'humeur
export const init = (outils) => { c = outils; };

// Pour changer les humeurs proposées : modifier cette liste (emoji, petit nom, couleur dans le calendrier).
const HUMEURS = [["😊", "Bien", "#ffe08a"], ["🥰", "Love", "#ffb3c7"], ["🤩", "Au top", "#ffc46b"], ["😌", "Zen", "#b9e6c3"],
  ["🥺", "Câlin svp", "#f3c6f0"], ["😋", "Faim", "#ffcfa3"], ["😴", "Dodo", "#c9c6f5"], ["😐", "Bof", "#d9d5d6"],
  ["😔", "Triste", "#a9cdf5"], ["😰", "Stress", "#a5dfe6"], ["😤", "Grrr", "#ff9f94"], ["🤒", "Malade", "#cfdc9a"]];
const nomDe = (emoji) => HUMEURS.find(([e]) => e === emoji)?.[1] || "";
export const info = (emoji) => { const h = HUMEURS.find(([e]) => e === emoji); return h ? { nom: h[1], couleur: h[2] } : null; };

export function setMembres(liste) {
  humeurs = Object.fromEntries(liste.filter((m) => m.humeur).map((m) => [m.id, m.humeur]));
  redessiner?.();
}

// L'humeur d'aujourd'hui, ou "" (celle d'hier ne compte plus).
export const du = (uid) => {
  const h = humeurs[uid];
  return h && h.jour === c.jourParis() && nomDe(h.emoji) ? h.emoji : "";
};
export const texte = (uid) => { const e = du(uid); return e ? `${e} ${nomDe(e)}` : ""; };

// La petite bulle posée sur un rond de profil. vide : ce qu'on montre sans humeur (rien par défaut).
export const bulle = (uid, vide = "") => {
  const e = du(uid) || vide;
  return e ? c.el("i", { className: "bulle-humeur" + (du(uid) ? "" : " a-choisir"), textContent: e }) : null;
};

function choisir(emoji) {
  const h = { emoji, jour: c.jourParis() };
  humeurs[c.moi().uid] = h;                       // tout de suite à l'écran, même hors ligne
  c.ecrire(store.majMembre(c.moi().uid, { humeur: h }));
  c.ecrire(store.majChampJour("reglages", "humeurs-" + h.jour.slice(0, 7), c.moi().uid, { [h.jour]: emoji }));
  c.rafraichir();
}

export function ouvrir() {
  const { el } = c;
  const moi = c.moi().uid;
  const tous = el("div", { className: "scores" });
  const grille = el("div", { className: "humeurs" });
  const dessiner = () => {
    const autre = c.autreUid();
    tous.replaceChildren(...[autre, moi].filter(Boolean).map((uid) => el("div", { className: "score" },
      el("span", { className: "rond-humeur" }, c.avatar(uid), bulle(uid)),
      el("span", { textContent: uid === moi ? "Moi" : c.prenom(uid) }),
      el("small", { textContent: nomDe(du(uid)) || "Pas encore dit" }))));
    tous.classList.toggle("seul", !autre);
    const mienne = du(moi);
    grille.replaceChildren(...HUMEURS.map(([emoji, nom]) => el("button", { type: "button", className: emoji === mienne ? "on" : "", ariaPressed: String(emoji === mienne),
      onclick: () => { choisir(emoji === mienne ? "" : emoji); dessiner(); } }, el("span", { textContent: emoji }), nom)));
  };
  dessiner();
  redessiner = () => { if (tous.isConnected) dessiner(); else redessiner = null; };
  c.ouvrirFeuille([
    el("h3", { textContent: "Humeur du jour", tabIndex: -1, autofocus: true }),
    tous,
    el("div", { className: "groupe" }, "Et toi, comment tu te sens ?", grille),
    el("small", { className: "sous", textContent: "Elle s'efface toute seule à minuit." }),
    el("button", { className: "principal", textContent: "Terminé" }),
  ], c.fermerFiche);
}
