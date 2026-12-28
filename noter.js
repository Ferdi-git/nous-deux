// Noter à la chaîne, façon Tinder : une pile de cartes avec tout ce que je n'ai pas encore noté.
// On glisse la carte (le côté et la distance choisissent la note) ou on touche les étoiles.
// Film ou série pas encore vu : les étoiles disent l'envie, comme dans sa fiche.
import * as store from "./store.js";
import { GRANDE } from "./tmdb.js";
import { vitesse, position, sens, envoler, revenir } from "./gestes.js";

let c = null;
const boite = document.querySelector("#noter");
export const init = (outils) => { c = outils; };

const SEUIL = 60, LOIN = 150;   // en pixels : au-delà de SEUIL la carte part, au-delà de LOIN c'est 1 ou 5 étoiles
// La note choisie par le glissement, ou 0 si la carte doit revenir au milieu.
export function noteDuGeste(dx, dy) {
  if (Math.abs(dx) >= Math.abs(dy)) return dx > LOIN ? 5 : dx > SEUIL ? 4 : dx < -LOIN ? 1 : dx < -SEUIL ? 2 : 0;
  return dy < -SEUIL ? 3 : 0;
}
// Au lâcher : la vitesse compte aussi. Un petit coup de doigt suffit (4, 2 ou 3 étoiles), un coup en sens inverse annule.
export function noteAuLacher(dx, dy, vx, vy) {
  const cote = Math.abs(dx) >= Math.abs(dy), note = noteDuGeste(dx, dy);
  const s = cote ? sens(dx, vx, SEUIL) : dy < 0 ? sens(dy, vy, SEUIL) : 0;
  return !s ? 0 : note || (cote ? (s > 0 ? 4 : 2) : 3);
}
const MOTS = { 1: "Pas du tout", 2: "Bof", 3: "Correct", 4: "J'aime", 5: "J'adore" };
const ENVIES = { 1: "Aucune envie", 2: "Bof", 3: "Pourquoi pas", 4: "J'ai envie", 5: "Trop envie" };

// r : la rubrique ; col : sa collection ; ids : ce qu'il reste à noter, dans l'ordre.
export function ouvrir({ r, col, ids, trouver }) {
  const { el } = c, moi = c.moi().uid;
  const total = ids.length;
  let n = 0, notes = 0, dejaVu = false, occupe = false;
  const faits = [];             // pour « Annuler » : { n, defaire }
  const fermer = () => boite.close();

  function donner(item, note, dx = 0, dy = -1) {
    if (occupe) return;
    const envie = r.aVu && !c.estVu(item) && !dejaVu;
    let defaire = null;
    if (note) {
      if (envie) {
        c.ecrire(store.modifier(col, item.id, { [`envie.${moi}`]: note }));
        defaire = () => c.ecrire(store.modifier(col, item.id, { [`envie.${moi}`]: 0 }));
      } else {
        const change = r.aVu && !c.estVu(item);   // « Déjà vu » vient d'être coché ici
        c.ecrire(store.modifier(col, item.id, { ...(change ? { vu: true } : {}), ...(c.estVu(item) ? {} : { vuLe: Date.now() }) }, moi, note));   // vuLe : pour le bilan de l'année
        defaire = () => c.ecrire(store.modifier(col, item.id, change ? { vu: item.vu === undefined ? store.effacer() : item.vu } : {}, moi, 0));
      }
      notes++;
    }
    faits.push({ n, note, defaire });
    partir(dx, dy);
  }
  // La carte s'envole, puis la suivante arrive.
  function partir(dx, dy) {
    occupe = true;
    boite.querySelector(".tampon").hidden = true;
    const carte = boite.querySelector(".carte-noter.dessus");
    envoler(carte, dx, dy, () => { occupe = false; n++; dejaVu = false; dessiner(); });
  }
  function annuler() {
    const d = faits.pop();
    if (!d || occupe) return;
    d.defaire?.();
    if (d.note) notes--;
    n = d.n; dejaVu = false;
    dessiner();
  }

  function faireCarte(item, tampon) {   // tampon : seulement pour la carte du dessus
    const dessus = !!tampon;
    const envie = r.aVu && !c.estVu(item) && !dejaVu;
    const image = GRANDE(item.poster);
    const autre = Object.keys((envie ? item.envie : item.ratings) || {}).find((u) => u !== moi && ((envie ? item.envie : item.ratings)[u]));
    const infos = [item.details || item.annee, ...(item.genres ? c.genresDe(item) : item.tags || []).slice(0, 3)].filter(Boolean).join(" · ");
    const carte = el("div", { className: "carte-noter" + (dessus ? " dessus" : ""), ariaHidden: String(!dessus) },
      el("div", { className: "image-noter" }, image ? el("img", { src: image, alt: "", draggable: false }) : el("span", { textContent: item.emoji || item.titre.charAt(0).toUpperCase() })),
      el("div", { className: "texte-noter" }, el("h3", { textContent: item.titre }), infos ? el("p", { textContent: infos }) : null,
        autre ? el("p", { className: "deja" }, c.avatar(autre), `${c.prenom(autre)} a déjà ${envie ? "dit son envie" : "noté"}`) : null));
    if (dessus) glisser(carte, tampon, item, envie);
    return carte;
  }

  function glisser(carte, tampon, item, envie) {
    let x = 0, y = 0, actif = null;
    const v = vitesse();
    carte.addEventListener("pointerdown", (e) => {
      if (occupe || actif !== null || e.button) return;
      const ou = position(carte);                  // rattrapée pendant qu'elle revient
      actif = e.pointerId; x = e.clientX - ou.x; y = e.clientY - ou.y;
      v.debut(e.clientX, e.clientY, e.timeStamp);
      carte.setPointerCapture(actif); carte.style.transition = "none";
      carte.style.transform = `translate(${ou.x}px, ${ou.y}px) rotate(${ou.x / 18}deg)`;
    });
    carte.addEventListener("pointermove", (e) => {
      if (e.pointerId !== actif) return;
      v.bouge(e.clientX, e.clientY, e.timeStamp);
      const dx = e.clientX - x, dy = e.clientY - y, note = noteDuGeste(dx, dy);
      carte.style.transform = `translate(${dx}px, ${dy}px) rotate(${dx / 18}deg)`;
      tampon.hidden = !note;
      tampon.classList.toggle("non", note > 0 && note < 3);
      if (note) tampon.replaceChildren(el("b", { textContent: "★".repeat(note) }), (envie ? ENVIES : MOTS)[note]);
      allumer(note);
    });
    const lacher = (e) => {
      if (e.pointerId !== actif) return;
      actif = null;
      const dx = e.clientX - x, dy = e.clientY - y, { vx, vy } = v.fin(e.timeStamp);
      const note = e.type === "pointerup" ? noteAuLacher(dx, dy, vx, vy) : 0;   // geste interrompu par le téléphone : la carte revient
      if (note) { allumer(note); return donner(item, note, dx, dy); }
      revenir(carte);
      tampon.hidden = true; allumer(0);
    };
    carte.addEventListener("pointerup", lacher);
    carte.addEventListener("pointercancel", lacher);
  }
  const allumer = (note) => boite.querySelectorAll(".choix button").forEach((b, k) => b.classList.toggle("eteinte", k >= note));

  function dessiner() {
    while (n < total && !trouver(ids[n])) n++;       // supprimé entre-temps par l'autre
    const item = trouver(ids[n]);
    const haut = el("div", { className: "haut-noter" },
      el("button", { type: "button", ariaLabel: "Fermer", textContent: "✕", onclick: fermer }),
      el("b", { textContent: item ? `${n + 1} sur ${total}` : "Terminé" }),
      el("button", { type: "button", textContent: "↩ Annuler", disabled: !faits.length, onclick: annuler }));
    if (!item) {
      const passes = faits.filter((d) => !d.note).length;
      boite.firstElementChild.replaceChildren(haut, el("div", { className: "fin-noter" }, el("span", { textContent: "🎉" }),
        el("h3", { textContent: passes ? "Fini pour cette fois !" : "Tout est noté, bravo !" }),
        el("p", { textContent: `${notes} noté${notes > 1 ? "s" : ""}` + (passes ? `, ${passes} passé${passes > 1 ? "s" : ""} pour plus tard` : "") }),
        el("button", { type: "button", className: "principal", textContent: "Fermer", onclick: fermer })));
      return;
    }
    const vu = c.estVu(item) || dejaVu, envie = r.aVu && !vu;
    const suivant = trouver(ids[n + 1]);
    const tampon = el("span", { className: "tampon", hidden: true });   // reste au milieu, même quand la carte sort de l'écran
    const pile = el("div", { className: "pile-noter" }, suivant ? faireCarte(suivant) : null, faireCarte(item, tampon), tampon);
    const choix = el("div", { className: "choix" + (envie ? " rose" : "") }, ...[1, 2, 3, 4, 5].map((k) =>
      el("button", { type: "button", textContent: "★", className: "eteinte", ariaLabel: `${k} étoile${k > 1 ? "s" : ""}`,
        onclick: () => { if (occupe) return; allumer(k); donner(item, k, (k - 3) * 60, k === 3 ? -100 : -20); } })));
    const bas = el("div", { className: "bas-noter" },
      r.aVu && !c.estVu(item) ? el("button", { type: "button", className: dejaVu ? "on" : "", ariaPressed: String(dejaVu), textContent: "👀 Déjà vu",
        onclick: () => { if (!occupe) { dejaVu = !dejaVu; dessiner(); } } }) : null,
      el("button", { type: "button", textContent: r.aVu ? "Passer ›" : "Pas testé, passer ›", onclick: () => donner(item, 0, 0, 1) }));
    boite.firstElementChild.replaceChildren(haut, pile,
      el("p", { className: "consigne", textContent: envie ? "Ton envie de le voir" : "Ta note" }), choix,
      el("p", { className: "aide-noter", textContent: "Glisse à droite si tu aimes, à gauche sinon, en haut pour 3 ★. Plus loin = plus fort." }), bas);
  }
  dessiner();
  boite.showModal();
}
