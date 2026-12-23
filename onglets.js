// Choisir ses onglets : l'ordre et ceux qu'on cache. Chacun le sien, rangé dans sa fiche : membres/{uid}.onglets = { ordre: [], caches: [] }.
// « Aujourd'hui » reste toujours en premier.
import * as store from "./store.js";

let c = null;            // outils fournis par app.js
let choix = {};
export const init = (outils) => { c = outils; };
export const setMembres = (liste) => { choix = liste.find((m) => m.id === c.moi()?.uid)?.onglets || {}; };

const listeDe = (x) => (Array.isArray(x) ? x : []);
// Un onglet ajouté plus tard dans l'app se met à la fin.
const ordonner = (tous, ordre) => [...listeDe(ordre).filter((x) => tous.includes(x)), ...tous.filter((x) => !listeDe(ordre).includes(x))];
export const visibles = (tous) => ordonner(tous, choix.ordre).filter((x) => !listeDe(choix.caches).includes(x));

export function ouvrir() {
  const { el } = c;
  let ordre = ordonner(c.tous().map((o) => o.cle), choix.ordre), caches = new Set(listeDe(choix.caches));
  const liste = el("div", { className: "liste-onglets" });
  const bouger = (n, pas) => { [ordre[n], ordre[n + pas]] = [ordre[n + pas], ordre[n]]; dessiner(); };
  const dessiner = () => liste.replaceChildren(...ordre.map((cle, n) => {
    const { nom, icone } = c.tous().find((o) => o.cle === cle);
    return el("div", { className: "ligne-onglet" + (caches.has(cle) ? " cache" : "") }, icone(), el("b", { textContent: nom }),
      el("button", { type: "button", ariaLabel: `Monter ${nom}`, textContent: "↑", disabled: !n, onclick: () => bouger(n, -1) }),
      el("button", { type: "button", ariaLabel: `Descendre ${nom}`, textContent: "↓", disabled: n === ordre.length - 1, onclick: () => bouger(n, 1) }),
      el("input", { type: "checkbox", className: "switch", checked: !caches.has(cle), ariaLabel: `Montrer ${nom}`, onchange: (e) => { e.target.checked ? caches.delete(cle) : caches.add(cle); dessiner(); } }));
  }));
  dessiner();
  c.ouvrirFeuille([el("h3", { textContent: "Mes onglets", tabIndex: -1, autofocus: true }),
    el("p", { className: "sous", textContent: "Garde ce que tu utilises, dans ton ordre. Rien n'est effacé, et ça ne change que chez toi." }), liste,
    el("div", { className: "actions" }, el("button", { type: "button", textContent: "Annuler", onclick: c.fermerFiche }), el("button", { className: "principal", textContent: "Enregistrer" }))], () => {
    choix = { ordre, caches: [...caches] };
    c.ecrire(store.majMembre(c.moi().uid, { onglets: choix }));
    c.fermerFiche(); c.rafraichir();
  });
}
