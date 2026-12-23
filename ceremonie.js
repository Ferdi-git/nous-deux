// Notre cérémonie : du 15 décembre au 15 janvier, chacun vote en secret pour le resto, le film… de l'année. Résultats à partir du 31 décembre.
// Un document par an : reglages/ceremonie-AAAA = { uid: { restos: "id", films: "id"… } }. Les nommés viennent de vos notes de l'année.
import * as store from "./store.js";
import { GRANDE } from "./tmdb.js";

let c = null;            // outils fournis par app.js
let an = null, doc = {}, stop = null, redessiner = null;
export const init = (outils) => { c = outils; };

const boite = Object.assign(document.createElement("dialog"), { className: "annee ceremonie", ariaLabel: "Notre cérémonie" });
boite.append(document.createElement("div"));
document.body.append(boite);
boite.addEventListener("close", () => { redessiner = null; });

// L'année en jeu aujourd'hui, ou null hors saison.
export const saison = (jour) => { const [a, m, j] = jour.split("-").map(Number); return m === 12 && j >= 15 ? a : m === 1 && j <= 15 ? a - 1 : null; };
const ouverts = () => c.jourParis() >= `${an}-12-31`;

export function suivre() {
  const a = saison(c.jourParis());
  if (a === an) return;
  stop?.(); stop = null; an = a; doc = {};
  if (an) stop = store.ecouterDoc("reglages", "ceremonie-" + an, (d) => { doc = d; c.rafraichir(); redessiner?.(); }, () => {});
}
export function arreter() { stop?.(); stop = null; an = null; doc = {}; if (boite.open) boite.close(); }

// Les catégories où il y a un vrai choix (au moins 2 nommés). « tous » : toute l'année, car les 5 nommés peuvent changer après un vote.
const prix = () => c.nommes(an).filter((p) => p.nommes.length > 1);
const aVote = (uid, l) => !!uid && l.every((p) => doc[uid]?.[p.cle]);

export function etat() {
  if (!an) return null;
  const l = prix(), moi = c.moi().uid, autre = c.autreUid();
  if (!l.length) return null;
  const fini = aVote(moi, l) && aVote(autre, l);
  return { icone: "🏆", titre: `La cérémonie ${an}`, faire: ouvrir, point: !aVote(moi, l),
    sous: !aVote(moi, l) ? `${l.length} prix à remettre, vote en secret` : !fini ? `En attente du vote de ${autre ? c.prenom(autre) : "l'autre"}…` : ouverts() ? "Les résultats sont là !" : "Tout le monde a voté. Résultats le 31 décembre." };
}

function ouvrir() {
  const { el } = c, moi = c.moi().uid;
  let n = null;                                          // null : à choisir selon ce qui est déjà fait
  const fermer = () => boite.close();
  const image = (i) => (i.poster ? el("img", { src: GRANDE(i.poster), alt: "" }) : el("span", { className: "sans-image", textContent: i.emoji || (i.titre || "?").charAt(0).toUpperCase() }));
  const cadre = (titre, page, bas) => boite.firstElementChild.replaceChildren(el("div", { className: "haut-annee" }, el("span", { textContent: titre }), el("button", { type: "button", ariaLabel: "Fermer", textContent: "✕", onclick: fermer })), page, el("div", { className: "bas-annee" }, ...bas));
  const bouton = (t, faire, suite, off) => el("button", { type: "button", textContent: t, onclick: faire, className: suite ? "suite" : "", disabled: !!off });
  const aller = (k) => { n = k; dessiner(); };

  function voter(l) {
    const p = l[n], choix = doc[moi]?.[p.cle];
    cadre(`Prix ${n + 1} sur ${l.length}`, el("div", { className: "page-annee vote-prix" }, el("p", { className: "sur-annee", textContent: "Et le prix est pour…" }), el("h2", { textContent: p.nom, tabIndex: -1 }),
      ...p.nommes.map((i) => el("button", { type: "button", className: "nomme" + (choix === i.id ? " on" : ""), ariaPressed: String(choix === i.id), onclick: () => c.ecrire(store.majChampJour("reglages", "ceremonie-" + an, moi, { [p.cle]: i.id })) }, image(i), el("b", { textContent: i.titre }), el("span", { textContent: choix === i.id ? "✓" : "" })))),
    [bouton("‹ Retour", () => aller(n - 1), false, !n), bouton(n === l.length - 1 ? "Terminer" : "Suite ›", () => aller(n + 1), true, !choix)]);
  }
  function attendre(l) {
    const autre = c.autreUid();
    cadre("Vote enregistré", el("div", { className: "page-annee centre" }, el("p", { className: "geant-prix", textContent: "✉️" }), el("h2", { textContent: "L'enveloppe est fermée" }),
      el("p", { className: "note-annee", textContent: aVote(autre, l) ? "Vous avez voté tous les deux. Résultats le 31 décembre !" : `On attend le vote de ${autre ? c.prenom(autre) : "l'autre"}. Résultats ${ouverts() ? "juste après" : "à partir du 31 décembre"}.` })),
    [bouton("Changer mon vote", () => aller(0)), bouton("Fermer", fermer, true)]);
  }
  function resultats(l) {
    const p = l[n], autre = c.autreUid(), a = p.tous.find((i) => i.id === doc[moi][p.cle]), b = p.tous.find((i) => i.id === doc[autre][p.cle]);
    const gagnants = [...new Set([b, a])].filter(Boolean);
    boite.dataset.fond = n % 4;
    cadre(`Prix ${n + 1} sur ${l.length}`, el("div", { className: "page-annee centre" }, el("p", { className: "geant-prix", textContent: "🏆" }), el("p", { className: "sur-annee", textContent: p.nom }),
      ...(gagnants.length ? gagnants : [{ titre: "Le jury s'est perdu en route" }]).map((g) => el("div", { className: "premier-annee" }, image(g), el("b", { textContent: g.titre }), gagnants.length > 1 ? c.avatar(g === a ? moi : autre) : null)),
      el("p", { className: "note-annee", textContent: gagnants.length > 1 ? "Ex æquo : chacun son gagnant." : "À l'unanimité ♥" })),
    [bouton("‹ Retour", () => aller(n - 1), false, !n), bouton(n === l.length - 1 ? "Fermer" : "Prix suivant ›", () => (n === l.length - 1 ? fermer() : aller(n + 1)), true)]);
  }
  let mode = "";
  function dessiner() {
    const l = prix();
    if (!an || !l.length) return fermer();
    // Votes finis des deux côtés et date passée : on remet les prix. (Pas de retour en arrière une fois les résultats montrés.)
    const m = ouverts() && aVote(moi, l) && aVote(c.autreUid(), l) ? "resultats" : "vote";
    if (m !== mode) { mode = m; n = m === "resultats" ? 0 : aVote(moi, l) ? l.length : Math.max(0, l.findIndex((p) => !doc[moi]?.[p.cle])); }
    boite.dataset.fond = Math.min(n, l.length - 1) % 4;
    if (mode === "resultats") resultats(l); else if (n >= l.length) attendre(l); else voter(l);
  }
  redessiner = dessiner;
  dessiner();
  if (!boite.open) boite.showModal();
}
