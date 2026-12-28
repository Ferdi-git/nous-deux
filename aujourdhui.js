// « Aujourd'hui » : la première page. Elle ne garde rien elle-même : elle réunit ce qui compte maintenant,
// et chaque ligne ouvre la rubrique d'où elle vient. Les lignes sont préparées dans app.js (lignes, cartes).
let c = null;            // outils fournis par app.js
export const init = (outils) => { c = outils; };

// Une ligne à toucher : un emoji (ou un petit bloc déjà dessiné), un titre, une précision. Sert aussi dans « Nos souvenirs ».
export function ligne({ icone, titre, sous, point, faire }) {
  const { el } = c;
  return el("button", { type: "button", className: "carte ligne-jour", onclick: faire },
    el("span", {}, icone), el("span", {}, el("b", { textContent: titre }), sous ? el("small", { textContent: sous }) : null),
    point ? el("i", { className: "point-repas" }) : null);
}

// Un raccourci en forme de case : l'emoji, le titre, et où on en est (court ; le texte complet est lu par les lecteurs d'écran).
// point : c'est à moi de jouer, la case se remplit de couleur.
export function tuile({ icone, titre, court, sous, point, faire }) {
  const { el } = c;
  return el("button", { type: "button", className: "tuile" + (point ? " a-toi" : ""), ariaLabel: `${titre}, ${sous || court}`, onclick: faire },
    el("span", { textContent: icone }), el("span", {}, el("b", { textContent: titre }), el("small", { textContent: court || sous })));
}

export function afficher(liste, animer) {
  const { el } = c, lignes = c.lignes(), soir = lignes.filter((l) => l.soir);
  const bloc = (l) => (l.length ? [el("section", { className: "carte lignes-jour" }, ...l.map(ligne))] : []);
  liste.classList.toggle("anim", !!animer);
  liste.replaceChildren(...c.arrivees(), c.photos({ humeur: c.humeur, ouvrirHumeur: c.ouvrirHumeur }), ...c.annonces(),
    ...(soir.length ? [el("section", { className: "ce-soir" }, el("h2", { textContent: "Ce soir" }), el("div", { className: "tuiles debout" }, ...soir.map(tuile)))] : []), ...c.cartes(), ...bloc(lignes.filter((l) => !l.soir)));
}
export const ajouter = () => c.ajouter();
