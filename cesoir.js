// « On regarde quoi ce soir ? » : chacun dit oui ou non aux films à voir, en les glissant. Le premier film voulu par vous deux gagne.
// Un document par soir : reglages/cesoir-AAAA-MM-JJ = { uid: { idDuFilm: true ou false } }.
import * as store from "./store.js";
import { GRANDE } from "./tmdb.js";
import { vitesse, position, sens, envoler, revenir } from "./gestes.js";

let c = null;            // outils fournis par app.js
let jour = null, doc = {}, stop = null, redessiner = null;
export const init = (outils) => { c = outils; };

const boite = Object.assign(document.createElement("dialog"), { className: "noter cesoir", ariaLabel: "On regarde quoi ce soir ?" });
boite.append(document.createElement("div"));
document.body.append(boite);
boite.addEventListener("close", () => { redessiner = null; });
export const fermer = () => boite.close();

export function suivre() {
  const j = c.jourParis();
  if (j === jour && stop) return;
  stop?.(); jour = j; doc = {};
  stop = store.ecouterDoc("reglages", "cesoir-" + j, (d) => { doc = d; c.rafraichir(); redessiner?.(); }, () => {});
}
export function arreter() { stop?.(); stop = null; jour = null; doc = {}; if (boite.open) boite.close(); }

const hache = (t) => [...t].reduce((h, x) => (h * 31 + x.charCodeAt(0)) >>> 0, 7);
// Le même ordre sur les deux téléphones, pour tomber vite d'accord : les plus grandes envies d'abord, puis au hasard du jour.
const envie = (f) => Object.values(f.envie || {}).reduce((a, b) => a + (b || 0), 0);
const films = () => c.films().sort((a, b) => envie(b) - envie(a) || hache(jour + a.id) - hache(jour + b.id) || (a.id < b.id ? -1 : 1));
const accords = () => { const moi = doc[c.moi().uid] || {}, lui = doc[c.autreUid()] || {}; return films().filter((f) => moi[f.id] === true && lui[f.id] === true); };

// La ligne sur « Aujourd'hui » et le bouton dans Films. null : pas assez de films à voir.
export function etat() {
  if (films().length < 2) return null;
  const moi = Object.keys(doc[c.moi().uid] || {}).length, lui = Object.keys(doc[c.autreUid()] || {}).length, [f] = accords();
  return { icone: "🍿", titre: "On regarde quoi ce soir ?", faire: ouvrir, point: !!lui && !moi,
    court: f ? `${f.titre} 🎉` : lui && !moi ? "À toi !" : moi ? `On attend ${c.autreUid() ? c.prenom(c.autreUid()) : "l'autre"}` : "Choisir un film",
    sous: f ? `Ce soir : ${f.titre} 🎉` : lui && !moi ? `${c.prenom(c.autreUid())} a déjà choisi, à toi !` : moi ? `Pas encore d'accord. En attente de ${c.autreUid() ? c.prenom(c.autreUid()) : "l'autre"}…` : "Glissez vos films à voir, je trouve celui qui plaît aux deux" };
}

export function ouvrir() {
  const { el } = c, moi = c.moi().uid;
  const fetes = new Set(accords().map((f) => f.id));   // déjà annoncés
  let occupe = false, encore = !fetes.size, touche = false;
  const voter = (f, oui) => c.ecrire(store.majChampJour("reglages", "cesoir-" + jour, moi, { [f.id]: oui }));
  function partir(f, oui) {
    if (occupe) return;
    occupe = true;
    const carte = boite.querySelector(".dessus");
    envoler(carte, oui ? 1 : -1, 0, () => { occupe = false; touche = false; voter(f, oui); dessiner(); });
  }
  const faireCarte = (f, dessus, tampon) => {
    const image = GRANDE(f.poster);
    const carte = el("div", { className: "carte-noter" + (dessus ? " dessus" : ""), ariaHidden: String(!dessus) },
      el("div", { className: "image-noter" }, image ? el("img", { src: image, alt: "", draggable: false }) : el("span", { textContent: f.titre.charAt(0).toUpperCase() })),
      el("div", { className: "texte-noter" }, el("h3", { textContent: f.titre }), el("p", { textContent: [f.details || f.annee, ...c.genresDe(f).slice(0, 2)].filter(Boolean).join(" · ") })));
    if (!dessus) return carte;
    let x = 0, actif = null;
    const v = vitesse();
    carte.addEventListener("pointerdown", (e) => {
      if (occupe || actif !== null || e.button) return;
      const ou = position(carte).x;                // rattrapée pendant qu'elle revient
      actif = e.pointerId; x = e.clientX - ou; touche = true; v.debut(e.clientX, 0, e.timeStamp);
      carte.setPointerCapture(actif); carte.style.transition = "none"; carte.style.transform = `translateX(${ou}px) rotate(${ou / 18}deg)`;
    });
    carte.addEventListener("pointermove", (e) => {
      if (e.pointerId !== actif) return;
      v.bouge(e.clientX, 0, e.timeStamp);
      const dx = e.clientX - x;
      carte.style.transform = `translateX(${dx}px) rotate(${dx / 18}deg)`;
      tampon.hidden = Math.abs(dx) < 60; tampon.classList.toggle("non", dx < 0); tampon.textContent = dx > 0 ? "Oui !" : "Pas ce soir";
    });
    const lacher = (e) => {
      if (e.pointerId !== actif) return;
      actif = null;
      const choix = e.type === "pointerup" ? sens(e.clientX - x, v.fin(e.timeStamp).vx, 60) : 0;
      tampon.hidden = true;
      if (choix) return partir(f, choix > 0);
      touche = false; revenir(carte);
    };
    carte.addEventListener("pointerup", lacher); carte.addEventListener("pointercancel", lacher);
    return carte;
  };
  const haut = (t) => el("div", { className: "haut-noter" }, el("button", { type: "button", ariaLabel: "Fermer", textContent: "✕", onclick: fermer }), el("b", { textContent: t }),
    el("button", { type: "button", textContent: "↺", ariaLabel: "Refaire mes choix", disabled: !Object.keys(doc[moi] || {}).length, onclick: () => { encore = true; fetes.clear(); c.ecrire(store.majChampJour("reglages", "cesoir-" + jour, moi, null)); } }));
  function dessiner() {
    if (occupe || touche) return;                      // pas pendant un geste
    const l = accords(), nouveau = l.find((f) => !fetes.has(f.id)), miens = doc[moi] || {};
    if (nouveau || !encore) {
      const f = nouveau || l[0];
      if (f) {
        fetes.add(f.id); encore = false;
        const image = GRANDE(f.poster);
        boite.firstElementChild.replaceChildren(haut("Vous êtes d'accord !"), el("div", { className: "fin-noter accord" }, image ? el("img", { src: image, alt: "" }) : el("span", { textContent: "🍿" }),
          el("h3", { textContent: f.titre }), el("p", { textContent: l.length > 1 ? `Aussi d'accord pour : ${l.filter((x) => x !== f).map((x) => x.titre).join(", ")}` : "Vous le voulez tous les deux ce soir." }),
          el("button", { type: "button", className: "principal", textContent: "Où le regarder ?", onclick: () => { fermer(); c.agrandir(f); } }),
          el("button", { type: "button", textContent: "Continuer à chercher", onclick: () => { encore = true; dessiner(); } })));
        return;
      }
      encore = true;
    }
    const restants = films().filter((f) => miens[f.id] === undefined), [f, suivant] = restants;
    if (!f) {
      const lui = Object.keys(doc[c.autreUid()] || {}).length;
      boite.firstElementChild.replaceChildren(haut("Terminé"), el("div", { className: "fin-noter" }, el("span", { textContent: l.length ? "🍿" : "⏳" }), el("h3", { textContent: l.length ? `D'accord pour : ${l.map((x) => x.titre).join(", ")}` : "Tu as tout vu" }),
        el("p", { textContent: l.length ? "Bon film !" : lui ? "Pas encore de film en commun. ↺ pour refaire tes choix." : `Au tour de ${c.autreUid() ? c.prenom(c.autreUid()) : "l'autre"} de choisir.` }), el("button", { type: "button", className: "principal", textContent: "Fermer", onclick: fermer })));
      return;
    }
    const tampon = el("span", { className: "tampon", hidden: true });
    boite.firstElementChild.replaceChildren(haut(`Encore ${restants.length}`), el("div", { className: "pile-noter" }, suivant ? faireCarte(suivant) : null, faireCarte(f, true, tampon), tampon),
      el("div", { className: "bas-noter ouinon" }, el("button", { type: "button", textContent: "✕ Pas ce soir", onclick: () => partir(f, false) }), el("button", { type: "button", className: "principal", textContent: "♥ Oui", onclick: () => partir(f, true) })));
  }
  redessiner = dessiner;
  dessiner();
  if (!boite.open) boite.showModal();
}
