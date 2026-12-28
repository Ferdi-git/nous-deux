// « J'arrive » : prévenir l'autre qu'on est en route, avec une heure d'arrivée et un petit mot. L'autre répond d'un toucher.
// Un document par personne : reglages/arrive-<uid> = { type: "arrive", minutes, message, cree, reponse: { texte, cree } }.
// L'autre reçoit une notification, et la réponse aussi (déclencheur push_prevenir, dossier supabase/).
import * as store from "./store.js";

let c = null;            // outils fournis par app.js
let trajets = [];        // ceux de nous deux
let stop = null, minuteur = null;
export const init = (outils) => { c = outils; };

const MOTS = ["Je prends du pain ?", "Il faut quelque chose ?", "J'ai faim !", "Mets l'eau à chauffer", "♥"];
const REPONSES = ["Oui ♥", "Non merci", "À tout de suite", "Du lait stp"];
const RESTE = 30 * 60000;          // la carte reste affichée une demi-heure après l'heure prévue

const arrivee = (t) => t.cree + t.minutes * 60000;
const enCours = (t) => !!t && Number.isFinite(arrivee(t)) && Date.now() < arrivee(t) + RESTE;
const de = (uid) => { const t = trajets.find((x) => x.id === "arrive-" + uid); return enCours(t) ? t : null; };
const heure = (ms) => new Date(ms).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

export function suivre() {
  stop?.();
  stop = store.ecouterSi("reglages", "type", "arrive", (l) => { trajets = l; c.rafraichir(); }, () => {});
  clearInterval(minuteur);
  minuteur = setInterval(() => { if (!document.hidden && trajets.some(enCours)) c.rafraichir(); }, 30000);   // « dans 12 min » avance tout seul
}
export function arreter() { stop?.(); stop = null; clearInterval(minuteur); trajets = []; }
// L'autre est en route et je n'ai pas répondu.
export const aMoi = () => { const t = c.autreUid() && de(c.autreUid()); return !!t && !t.reponse; };

const dans = (t) => { const m = Math.round((arrivee(t) - Date.now()) / 60000); return m > 0 ? `dans ${m} min` : "d'une minute à l'autre"; };

// Les cartes en haut d'« Aujourd'hui » : l'autre arrive, et moi si je l'ai dit.
export function cartes() {
  const { el } = c, moi = c.moi().uid, autre = c.autreUid(), l = [];
  const t = autre && de(autre), m = de(moi);
  if (t) l.push(el("section", { className: "carte arrive" },
    el("div", { className: "tete-arrive" }, c.avatar(autre), el("span", {}, el("b", { textContent: `${c.prenom(autre)} arrive ${dans(t)}` }), el("small", { textContent: `Vers ${heure(arrivee(t))}` }))),
    t.message ? el("p", { textContent: `« ${t.message} »` }) : null,
    t.reponse ? el("small", { textContent: `Ta réponse : ${t.reponse.texte}` })
      : el("div", { className: "choix-tags" }, ...REPONSES.map((r) => el("button", { type: "button", textContent: r, onclick: () => { c.ecrire(store.modifier("reglages", t.id, { reponse: { texte: r, cree: Date.now() } })); c.toast("Réponse envoyée ♥"); } })))));
  if (m) l.push(el("section", { className: "carte arrive" },
    el("div", { className: "tete-arrive" }, c.avatar(moi), el("span", {}, el("b", { textContent: `Tu arrives ${dans(m)}` }),
      el("small", { textContent: m.reponse ? `${autre ? c.prenom(autre) : "L'autre"} : « ${m.reponse.texte} »` : `${autre ? c.prenom(autre) : "L'autre"} est au courant` })),
    el("button", { type: "button", textContent: "Je suis là", onclick: () => c.ecrire(store.supprimer("reglages", m.id)) }))));
  return l;
}
export const ligne = () => (de(c.moi().uid) ? null : { icone: "🏠", titre: "J'arrive", sous: "Prévenir que tu es en route", court: "Prévenir", faire: ouvrir });

export function ouvrir() {
  const { el } = c;
  let minutes = 15;
  const mot = el("input", { placeholder: "Un petit mot (facultatif)", maxLength: 80, autocomplete: "off", enterKeyHint: "send", ariaLabel: "Un petit mot" });
  const durees = el("div", { className: "choix-tags" }), bouton = el("button", { className: "principal" });
  const dessiner = () => {
    durees.replaceChildren(...[5, 10, 15, 20, 30, 45, 60, 90].map((n) => el("button", { type: "button", textContent: n < 60 ? `${n} min` : n === 60 ? "1 h" : "1 h 30", className: n === minutes ? "on" : "", ariaPressed: String(n === minutes), onclick: () => { minutes = n; dessiner(); } })));
    bouton.textContent = `Prévenir : vers ${heure(Date.now() + minutes * 60000)}`;
  };
  dessiner();
  c.ouvrirFeuille([el("h3", { textContent: "J'arrive", tabIndex: -1, autofocus: true }), el("div", { className: "groupe" }, "Dans combien de temps ?", durees),
    el("div", { className: "groupe" }, "Un petit mot", el("div", { className: "choix-tags" }, ...MOTS.map((t) => el("button", { type: "button", textContent: t, onclick: () => { mot.value = t; } }))), mot),
    el("div", { className: "actions" }, el("button", { type: "button", textContent: "Annuler", onclick: c.fermerFiche }), bouton)], () => {
    c.ecrire(store.ecrireDoc("reglages", "arrive-" + c.moi().uid, { type: "arrive", minutes, message: mot.value.trim(), cree: Date.now() }));
    c.fermerFiche(); c.toast("C'est envoyé ♥");
  });
}
