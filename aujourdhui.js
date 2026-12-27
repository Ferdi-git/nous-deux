// « Aujourd'hui » : la première page. Elle ne garde rien elle-même : elle réunit ce qui compte maintenant,
// et chaque ligne ouvre la rubrique d'où elle vient. Les lignes sont préparées dans app.js (lignes, cartes).
let c = null;            // outils fournis par app.js
export const init = (outils) => { c = outils; };

// Une ligne à toucher : un emoji, un titre, une précision. Sert aussi dans « Nos souvenirs ».
export function ligne({ icone, titre, sous, point, faire }) {
  const { el } = c;
  return el("button", { type: "button", className: "carte ligne-jour", onclick: faire },
    el("span", { textContent: icone }), el("span", {}, el("b", { textContent: titre }), sous ? el("small", { textContent: sous }) : null),
    point ? el("i", { className: "point-repas" }) : null);
}

export function afficher(liste, animer) {
  const { el } = c, lignes = c.lignes();
  const bloc = (l) => (l.length ? [el("section", { className: "carte lignes-jour" }, ...l.map(ligne))] : []);
  liste.classList.toggle("anim", !!animer);
  liste.replaceChildren(...c.arrivees(), c.photos({ humeur: c.humeur, ouvrirHumeur: c.ouvrirHumeur }), ...c.annonces(),
    ...bloc(lignes.filter((l) => l.soir)), ...c.cartes(), ...bloc(lignes.filter((l) => !l.soir)));
}
export const ajouter = () => c.ajouter();
