// Le film du mois : les photos du jour du mois, l'une après l'autre, en plein écran. Rien n'est enregistré : les photos sont déjà gardées.
import * as store from "./store.js";

let c = null;            // outils fournis par app.js
export const init = (outils) => { c = outils; };
const DUREE = 2600;      // millisecondes par photo

const boite = Object.assign(document.createElement("dialog"), { className: "film", ariaLabel: "Le film du mois" });
document.body.append(boite);
let minuteur = null, seance = 0;
const arreter = () => { seance++; clearTimeout(minuteur); };
boite.addEventListener("close", () => { arreter(); boite.replaceChildren(); });
export const fermer = () => boite.close();

export const nomMois = (m) => new Date(m + "-15T12:00:00").toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
export const moisAvant = (m, n = 1) => { const d = new Date(m + "-15T12:00:00Z"); d.setUTCMonth(d.getUTCMonth() - n); return d.toISOString().slice(0, 7); };
// Le mois à fêter aujourd'hui : le dernier jour du mois et les 6 premiers du suivant. Sinon null.
export function duMoment(jour) {
  const demain = new Date(jour + "T12:00:00Z"); demain.setUTCDate(demain.getUTCDate() + 1);
  if (demain.getUTCDate() === 1) return jour.slice(0, 7);
  return Number(jour.slice(8)) <= 6 ? moisAvant(jour.slice(0, 7)) : null;
}

export async function ouvrir(mois) {
  const { el } = c;
  arreter();
  const n0 = seance;
  const quitter = el("button", { type: "button", className: "fermer-film", ariaLabel: "Fermer", textContent: "✕", onclick: fermer });
  const message = (t, attente) => boite.replaceChildren(quitter, el("p", { className: "etat-film" + (attente ? " chargeur" : ""), textContent: t }));
  message("Je prépare le film…", true);
  if (!boite.open) boite.showModal();
  let photos;
  try { photos = (await store.photosPassees(`${mois}-01`, `${mois}-31`, (n, t) => { if (n0 === seance) message(`Je prépare le film… ${n} sur ${t}`, true); })).filter((p) => c.estPhoto(p.image)); }
  catch { if (n0 === seance) message("Il faut du réseau pour récupérer les photos."); return; }
  if (n0 !== seance) return;
  if (!photos.length) return message(`Pas de photo du jour en ${nomMois(mois)}.`);

  const traits = el("div", { className: "traits-annee" }, ...photos.map(() => el("i")));
  const scene = el("div", { className: "scene-film" }), date = el("b"), qui = el("span");
  const pause = el("button", { type: "button", className: "pause-film", textContent: "❚❚", ariaLabel: "Pause" });
  boite.replaceChildren(scene, el("div", { className: "haut-film" }, traits, el("b", { textContent: "Notre mois de " + nomMois(mois) })),
    el("div", { className: "bas-film" }, el("div", {}, date, qui), pause), quitter);
  let n = -1, enPause = false;
  const montrer = (k) => {
    clearTimeout(minuteur);
    n = Math.max(0, k);
    if (n >= photos.length) return fin();
    const p = photos[n], image = el("img", { src: p.image, alt: `Photo de ${c.prenom(p.auteur)}` });
    scene.append(image);
    while (scene.childElementCount > 2) scene.firstChild.remove();   // l'ancienne reste dessous pendant le fondu
    [...traits.children].forEach((x, i) => x.classList.toggle("on", i <= n));
    date.textContent = new Date(p.photoJour + "T12:00:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
    qui.replaceChildren(c.avatar(p.auteur), c.prenom(p.auteur));
    if (!enPause) minuteur = setTimeout(() => montrer(n + 1), DUREE);
  };
  const fin = () => {
    n = photos.length;
    const revoir = el("button", { type: "button", className: "fin-film", onclick: (e) => { e.stopPropagation(); revoir.remove(); montrer(0); } }, el("b", { textContent: `${photos.length} photo${photos.length > 1 ? "s" : ""} ♥` }), "↺ Revoir");
    scene.append(revoir);
  };
  pause.onclick = () => { if (n >= photos.length) return; enPause = !enPause; pause.textContent = enPause ? "▶" : "❚❚"; pause.ariaLabel = enPause ? "Lecture" : "Pause"; montrer(enPause ? n : n + 1); };
  // Toucher le tiers gauche revient, le reste avance.
  scene.onclick = (e) => { if (n < photos.length) montrer(e.clientX < innerWidth / 3 ? n - 1 : n + 1); };
  montrer(0);
}
