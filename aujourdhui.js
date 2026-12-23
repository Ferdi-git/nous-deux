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

function humeurs() {
  const { el } = c, moi = c.moi().uid, autre = c.autreUid();
  const une = (uid) => el("span", { className: "humeur-jour" }, el("span", { className: "rond-humeur" }, c.avatar(uid), c.bulle(uid, uid === moi ? "+" : "")),
    el("span", {}, el("b", { textContent: uid === moi ? "Toi" : c.prenom(uid) }), el("small", { textContent: c.humeur(uid) || (uid === moi ? "Ton humeur ?" : "Pas encore dit") })));
  return el("button", { type: "button", className: "carte humeurs-jour", ariaLabel: "Humeur du jour", onclick: c.ouvrirHumeur }, ...[autre, moi].filter(Boolean).map(une));
}

export function afficher(liste, animer) {
  const { el } = c;
  liste.classList.toggle("anim", !!animer);
  liste.replaceChildren(
    el("button", { type: "button", className: "chercher-partout", textContent: "Rechercher partout…", onclick: c.rechercher }),
    ...c.arrivees(), ...c.annonces(), humeurs(), c.photos(), ...c.cartes(), ...c.lignes().map(ligne));
}
export const ajouter = () => c.ajouter();
