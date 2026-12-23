// « Nos souvenirs » : tout ce qui regarde en arrière, réuni dans une feuille. Et le calendrier des humeurs.
// Humeurs : un document par mois, reglages/humeurs-AAAA-MM = { uid: { "AAAA-MM-JJ": "🥰" } }, écrit par humeur.js.
import * as store from "./store.js";
import * as film from "./film.js";

let c = null;            // outils fournis par app.js
export const init = (outils) => { c = outils; };

export function ouvrir() {
  const { el } = c, mois = c.jourParis().slice(0, 7);
  const vers = (faire) => () => { c.fermerFiche(); faire(); };
  const films = el("div", { className: "choix-tags" }, ...[0, 1, 2, 3, 4, 5].map((n) => film.moisAvant(mois, n)).map((m) =>
    el("button", { type: "button", textContent: film.nomMois(m), onclick: vers(() => film.ouvrir(m)) })));
  c.ouvrirFeuille([el("h3", { textContent: "Nos souvenirs", tabIndex: -1, autofocus: true }),
    c.ligne({ icone: "🎨", titre: "Calendrier des humeurs", sous: "Une couleur par jour, côte à côte", faire: vers(() => humeurs()) }),
    ...c.liens().map((l) => c.ligne({ ...l, faire: vers(l.faire) })),
    el("div", { className: "groupe" }, "🎞️ Le film du mois", films),
    el("button", { type: "button", textContent: "Fermer", onclick: c.fermerFiche })], c.fermerFiche);
}

let stop = null;
function humeurs() {
  const { el } = c, cette = c.jourParis().slice(0, 7);
  let mois = cette, donnees = {};
  const corps = el("div", { className: "calendrier-humeurs" });
  const dessiner = () => {
    const [a, m] = mois.split("-").map(Number), nb = new Date(a, m, 0).getDate(), decalage = (new Date(a, m - 1, 1).getDay() + 6) % 7;
    const aller = (n) => { mois = film.moisAvant(mois, n); suivre(); };
    const compte = new Map();
    const grille = (uid) => {
      const jours = donnees[uid] || {};
      return el("section", {}, el("div", { className: "qui-humeurs" }, c.avatar(uid), el("b", { textContent: uid === c.moi().uid ? "Toi" : c.prenom(uid) })),
        el("div", { className: "grille-humeurs" }, ...["L", "M", "M", "J", "V", "S", "D"].map((j) => el("small", { textContent: j })), ...Array.from({ length: decalage }, () => el("i")),
          ...Array.from({ length: nb }, (_, i) => {
            const e = jours[`${mois}-${String(i + 1).padStart(2, "0")}`], h = c.infoHumeur(e);
            if (h) compte.set(e, (compte.get(e) || 0) + 1);
            return el("span", { textContent: h ? e : i + 1, className: h ? "dit" : "", style: h ? `background:${h.couleur}` : "", title: h ? `${i + 1} : ${h.nom}` : "" });
          })));
    };
    const grilles = [c.autreUid(), c.moi().uid].filter(Boolean).map(grille);
    const plus = [...compte].sort((x, y) => y[1] - x[1])[0];
    corps.replaceChildren(el("div", { className: "mois-nav" }, el("button", { type: "button", ariaLabel: "Mois précédent", textContent: "‹", onclick: () => aller(1) }), el("b", { textContent: film.nomMois(mois) }),
      el("button", { type: "button", ariaLabel: "Mois suivant", textContent: "›", disabled: mois >= cette, onclick: () => aller(-1) })), ...grilles,
      el("p", { className: "sous", textContent: plus ? `Le plus souvent ce mois-ci : ${plus[0]} ${c.infoHumeur(plus[0]).nom}` : "Aucune humeur gardée ce mois-ci. Elles s'ajoutent ici chaque jour où vous la donnez." }));
  };
  const suivre = () => { stop?.(); stop = store.ecouterDoc("reglages", "humeurs-" + mois, (d) => { donnees = d; if (corps.isConnected || !corps.childElementCount) dessiner(); else { stop?.(); stop = null; } }, () => {}); donnees = {}; dessiner(); };
  c.ouvrirFeuille([el("h3", { textContent: "Nos humeurs", tabIndex: -1, autofocus: true }), corps, el("button", { className: "principal", textContent: "Fermer" })], c.fermerFiche);
  suivre();
}
