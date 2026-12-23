// Photo du jour : une photo par personne et par jour. Celle de l'autre s'affiche en grand à l'ouverture de l'app.
// Rangée dans la collection "reglages" :
// un document "photo-<jour>-<uid>" { type: "photo", photoJour: "AAAA-MM-JJ", image: "data:image/jpeg…", auteur, cree }.
// On n'écoute qu'aujourd'hui et hier (pour une photo postée tard le soir) : les plus anciennes restent sur
// le serveur mais ne sont pas téléchargées (voir « ancienne » dans store.js).
import * as store from "./store.js";
import { compresser } from "./cadeaux.js";
import * as appareil from "./appareil.js";

let c = null;
let jour = null, stop = null;
let photos = [];              // celles d'aujourd'hui et d'hier
let ouverture = 0;            // moment où l'app a été ouverte (ou est revenue à l'écran)
const DELAI = 8000;           // pendant ce temps, une photo qui arrive s'affiche en grand ; ensuite, un simple message
export const init = (outils) => { c = outils; };

const veille = (j) => { const d = new Date(j + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10); };

export function suivre() {
  const j = c.jourParis();
  if (j === jour) return;
  arreter();
  jour = j;
  // Une seule écoute pour les deux jours : les photos pas encore vues arrivent ensemble.
  stop = store.ecouterParmi("reglages", "photoJour", [j, veille(j)], (l) => {
    photos = l.filter((p) => c.estPhoto(p.image));
    c.rafraichir();
    accueillir();
  }, (e) => c.toast("Photo du jour : " + e.code));
}
export function arreter() { stop?.(); stop = null; jour = null; photos = []; }
// L'app vient de s'ouvrir ou de revenir à l'écran.
export function ouvrirApp() { ouverture = Date.now(); suivre(); accueillir(); }

const celleDe = (uid) => photos.find((p) => p.photoJour === jour && p.auteur === uid);
const heure = (p) => new Date(p.cree).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

// Ce que j'ai déjà regardé : l'heure de la dernière photo vue, gardée sur le téléphone.
const cleVue = () => "nous2-photo-vue-" + c.moi().uid;
const estVue = (p) => p.cree <= (Number(localStorage.getItem(cleVue())) || 0);
const marquerVue = (p) => { if (!estVue(p)) localStorage.setItem(cleVue(), p.cree); };

const pasVues = () => photos.filter((p) => p.auteur !== c.moi().uid && !estVue(p)).sort((a, b) => a.cree - b.cree);

let annoncee = 0;             // une photo n'est annoncée par un message qu'une fois
let enChoix = false;          // l'appareil photo ou la galerie est ouvert : l'accueil en grand gênerait
function accueillir() {
  if (document.hidden || !c.moi()) return;
  const nouvelles = pasVues();
  if (!nouvelles.length) return;
  const occupe = enChoix || document.querySelector("dialog[open]") || document.activeElement?.matches("input, textarea");
  if (!occupe && Date.now() - ouverture < DELAI) return voir(nouvelles);
  const derniere = nouvelles.at(-1);
  if (derniere.cree <= annoncee) return;
  annoncee = derniere.cree;
  c.toast(`📷 Nouvelle photo de ${c.prenom(derniere.auteur)}`, () => voir(nouvelles));
}

// Une ou plusieurs photos en grand.
function voir(choisies) {
  const { el } = c, moi = c.moi().uid;
  const corps = choisies.flatMap((p) => [
    el("div", { className: "qui-photo", tabIndex: -1, autofocus: true }, c.avatar(p.auteur), el("span", {},
      el("b", { textContent: p.auteur === moi ? "Ta photo du jour" : `La photo de ${c.prenom(p.auteur)}` }),
      el("small", { textContent: `${p.photoJour === jour ? "Aujourd'hui" : "Hier"} à ${heure(p)}` }))),
    el("img", { className: "grande-image", src: p.image, alt: p.auteur === moi ? "Ta photo du jour" : `Photo de ${c.prenom(p.auteur)}` })]);
  if (choisies[0].auteur === moi) {
    corps.push(el("div", { className: "actions" },
      el("button", { type: "button", className: "danger-doux", textContent: "Retirer", onclick: () => retirer(choisies[0]) }),
      el("button", { type: "button", textContent: "📷 Changer", onclick: choisir })));
  } else {
    choisies.forEach(marquerVue);
    if (!celleDe(moi)) corps.push(el("button", { type: "button", className: "principal", textContent: "📷 Poster la mienne", onclick: choisir }));
    c.rafraichir();
  }
  c.ouvrirGrand(corps);
}

async function retirer(p) {
  c.fermerGrand();
  if (await c.demander({ titre: "Retirer ta photo ?", texte: "Elle disparaîtra aussi chez l'autre.", oui: "Retirer", non: "Garder" }))
    c.ecrire(store.supprimer("reglages", p.id));
}

// Prendre une photo dans l'app (ou en choisir une dans la galerie), la regarder, puis l'envoyer.
const fichier = Object.assign(document.createElement("input"), { type: "file", accept: "image/*", className: "cache-fichier", tabIndex: -1, ariaLabel: "Photo du jour" });
document.body.append(fichier);
const galerie = () => { enChoix = true; fichier.click(); };
const choisir = () => (navigator.mediaDevices?.getUserMedia ? appareil.ouvrir({ surPhoto: proposer, surGalerie: galerie }) : galerie());
fichier.oncancel = () => { enChoix = false; };
fichier.onchange = () => {
  const f = fichier.files?.[0];
  fichier.value = "";
  if (f) proposer(f); else enChoix = false;
};
async function proposer(source) {
  let image = "";
  enChoix = true;
  try { image = await compresser(source); } catch {}
  enChoix = false;
  if (!c.moi()) return;
  if (!c.estPhoto(image)) return c.toast("Impossible de lire cette photo. Essaie avec une autre.");
  const { el } = c;
  c.fermerGrand();
  if (document.querySelector("#fiche[open]")) c.fermerFiche();
  c.ouvrirFeuille([
    el("h3", { textContent: "Ta photo du jour", tabIndex: -1, autofocus: true }),
    el("img", { className: "grande-image", src: image, alt: "Aperçu de ta photo" }),
    el("div", { className: "actions" },
      el("button", { type: "button", textContent: "Une autre", onclick: choisir }),
      el("button", { className: "principal", textContent: "Envoyer ♥" }))],
  () => {
    const uid = c.moi().uid, j = c.jourParis();
    c.ecrire(store.ecrireDoc("reglages", `photo-${j}-${uid}`, { type: "photo", photoJour: j, image, auteur: uid, cree: Date.now() }));
    c.fermerFiche();
    c.toast("Photo envoyée ♥");
  });
}

// Les deux photos du jour côte à côte, dans « Aujourd'hui ».
export function bloc() {
  const { el } = c, moi = c.moi().uid;
  const tuile = (uid) => {
    const p = celleDe(uid), aMoi = uid === moi, nom = aMoi ? "Toi" : c.prenom(uid);
    if (!p) return aMoi
      ? el("button", { type: "button", className: "tuile-photo a-poster", onclick: choisir }, el("span", { textContent: "📷" }), el("b", { textContent: "Ta photo du jour" }))
      : el("div", { className: "tuile-photo attente" }, el("span", { textContent: "💤" }), el("small", { textContent: `Pas encore de photo de ${nom}` }));
    const b = el("button", { type: "button", className: "tuile-photo", ariaLabel: aMoi ? "Voir ta photo du jour" : `Voir la photo de ${nom}`, onclick: () => voir(aMoi || estVue(p) ? [p] : pasVues()) },
      el("img", { src: p.image, alt: "" }), el("span", { className: "legende-photo" }, c.avatar(uid), `${nom} · ${heure(p)}`));
    if (!aMoi && !estVue(p)) b.append(el("span", { className: "nouveau", textContent: "nouveau" }));
    return b;
  };
  const autre = c.autreUid();
  return el("section", { className: "photos-jour", ariaLabel: "Photos du jour" }, ...(autre ? [tuile(autre)] : []), tuile(moi));
}
