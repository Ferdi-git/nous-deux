// Notre année : le bilan de l'année en plein écran, façon Spotify Wrapped. On touche à droite pour avancer, à gauche pour revenir.
// Rien n'est enregistré : tout est calculé à partir des restos, films, sorties, envies et tâches déjà dans l'app.
// Les cadeaux n'y sont jamais (certains sont secrets).
import { GRANDE } from "./tmdb.js";

let c = null;
const boite = document.querySelector("#annee");
export const init = (outils) => { c = outils; };

const virgule = (n) => n.toLocaleString("fr-FR", { maximumFractionDigits: 1 });
const anneeDuJour = (j) => Number((j || "").slice(0, 4));            // "AAAA-MM-JJ"
// L'année où on l'a vu, testé ou coché ; pour ce qui date d'avant ce repère, celle où on l'a ajouté.
const anneeDe = (i) => new Date(i.vuLe || i.cree || 0).getFullYear();
const notesDe = (i) => c.personnes().map((uid) => i.ratings?.[uid] || 0);
const moyenne = (i) => { const v = notesDe(i).filter(Boolean); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0; };
const nbNotes = (i) => notesDe(i).filter(Boolean).length;
// Même ordre sur les deux téléphones : la moyenne, puis ce que vous avez noté tous les deux, puis le titre.
const classer = (l) => l.filter(moyenne).sort((a, b) => moyenne(b) - moyenne(a) || nbNotes(b) - nbNotes(a) || (a.titre || "").localeCompare(b.titre || "", "fr"));
// Ce qui revient le plus dans une liste : [nom, nombre de fois], ou undefined.
function plusFrequent(l) {
  const n = new Map();
  for (const x of l) if (x) n.set(x, (n.get(x) || 0) + 1);
  return [...n].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "fr"))[0];
}

// La spécialité de quelqu'un : la tâche où il devance le plus l'autre. [tâche, nombre de fois], ou undefined.
function specialite(menage, uid) {
  const n = new Map();
  for (const t of menage) { const x = n.get(t.tache) || [0, 0]; x[t.qui === uid ? 0 : 1]++; n.set(t.tache, x); }
  const [tache, fois] = [...n].filter(([, [a, b]]) => a > b).sort(([ta, a], [tb, b]) => (b[0] - b[1]) - (a[0] - a[1]) || ta.localeCompare(tb, "fr"))[0] || [];
  return tache && [tache, fois[0]];
}

// Tous les chiffres d'une année.
export function bilan(an) {
  const d = c.donnees(), uids = c.personnes(), auj = c.aujourdhui();
  const vus = (l) => l.filter((i) => c.estVu(i) && anneeDe(i) === an);
  const restos = vus(d.restos), plats = vus(d.plats), films = vus(d.films), series = vus(d.series);
  const sorties = d.sorties.filter((s) => anneeDuJour(s.jour) === an && s.jour <= auj);
  const envies = d.envies.filter((i) => i.fait && anneeDe(i) === an);
  const menage = d.menage.filter((t) => anneeDuJour(t.jour) === an);
  // Goûts : seulement ce que vous avez noté tous les deux.
  const aDeux = uids.length === 2 ? [...restos, ...plats, ...films, ...series].filter((i) => nbNotes(i) === 2)
    .map((i) => { const [a, b] = notesDe(i); return { i, a, b, ecart: Math.abs(a - b) }; }) : [];
  return {
    an, restos, plats, films, series, sorties, envies, menage, aDeux,
    topRestos: classer(restos).slice(0, 5), topFilms: classer(films).slice(0, 5), topSeries: classer(series).slice(0, 5),
    cantine: plusFrequent(sorties.map((s) => s.resto)),
    genre: plusFrequent([...films, ...series].flatMap(c.genresDe)),
    cuisine: plusFrequent(restos.flatMap((r) => r.tags || [])),
    taches: uids.map((uid) => { const l = menage.filter((t) => t.qui === uid); return { uid, n: l.length, forte: specialite(menage, uid) }; }),
    accord: aDeux.length ? Math.round((1 - aDeux.reduce((s, x) => s + x.ecart, 0) / aDeux.length / 4) * 100) : null,
    desaccords: aDeux.filter((x) => x.ecart >= 1).sort((x, y) => y.ecart - x.ecart || x.i.titre.localeCompare(y.i.titre, "fr")).slice(0, 3),
    coupsDeCoeur: aDeux.filter((x) => x.a === 5 && x.b === 5).map((x) => x.i),
    total: restos.length + plats.length + films.length + series.length + sorties.length + envies.length + menage.length,
  };
}

// Les années qui ont quelque chose à raconter, la plus récente d'abord.
export function annees() {
  const d = c.donnees(), cette = Number(c.aujourdhui().slice(0, 4));
  const toutes = [...[...d.restos, ...d.plats, ...d.films, ...d.series, ...d.envies].map(anneeDe), ...[...d.sorties, ...d.menage].map((x) => anneeDuJour(x.jour))];
  return [...new Set(toutes)].filter((an) => an > 2000 && an <= cette && bilan(an).total).sort((a, b) => b - a);
}
// L'année mise en avant sur le Carnet : du 15 décembre au 15 janvier, sinon rien.
export function duMoment() {
  const [an, mois, jour] = c.aujourdhui().split("-").map(Number);
  const choisie = mois === 12 && jour >= 15 ? an : mois === 1 && jour <= 15 ? an - 1 : null;
  return choisie && annees().includes(choisie) ? choisie : null;
}

// ---------- Les pages ----------
function image(i, grande) {
  const { el } = c;
  return i.poster ? el("img", { src: grande ? GRANDE(i.poster) : i.poster, alt: "" })
    : el("span", { className: "sans-image", textContent: i.emoji || (i.titre || "?").charAt(0).toUpperCase() });
}
const titre = (petit, grand) => [c.el("p", { className: "sur-annee", textContent: petit }), c.el("h2", { textContent: grand, tabIndex: -1 })];

// Le numéro 1 en grand, puis les suivants.
function podium(petit, grand, l, bas) {
  const { el } = c, [un, ...suite] = l;
  return ["", ...titre(petit, grand),
    el("div", { className: "premier-annee" }, image(un, true), el("b", { textContent: un.titre }), el("span", { textContent: virgule(moyenne(un)) + " ★" })),
    suite.length ? el("div", { className: "bloc-annee" }, ...suite.map((i, k) => el("div", { className: "rang-annee" },
      el("em", { textContent: k + 2 }), image(i), el("b", { textContent: i.titre }), el("span", { textContent: virgule(moyenne(i)) + " ★" })))) : null,
    bas ? el("p", { className: "note-annee", textContent: bas }) : null];
}

function pages(b) {
  const { el } = c, uids = c.personnes(), l = [];
  const visages = () => el("div", { className: "visages-annee" }, ...uids.map((uid) => c.avatar(uid)));
  const chiffre = (n, nom) => (n ? el("div", { className: "chiffre-annee" }, el("b", { textContent: n }), el("span", { textContent: nom })) : null);

  l.push(["centre", visages(), ...titre(uids.map(c.prenom).join(" et "), `Votre année ${b.an}`),
    el("p", { className: "note-annee", textContent: "Touche l'écran pour la découvrir." })]);

  l.push(["", ...titre("En chiffres", "Tout ce que vous avez fait"), el("div", { className: "chiffres-annee" },
    chiffre(b.restos.length, b.restos.length > 1 ? "restos testés" : "resto testé"),
    chiffre(b.sorties.length, b.sorties.length > 1 ? "sorties" : "sortie"),
    chiffre(b.films.length, b.films.length > 1 ? "films vus" : "film vu"),
    chiffre(b.series.length, b.series.length > 1 ? "séries vues" : "série vue"),
    chiffre(b.plats.length, b.plats.length > 1 ? "plats maison goûtés" : "plat maison goûté"),
    chiffre(b.envies.length, b.envies.length > 1 ? "envies réalisées" : "envie réalisée"),
    chiffre(b.menage.length, b.menage.length > 1 ? "tâches ménagères" : "tâche ménagère"))]);

  if (b.topRestos.length) l.push(podium("À table", b.topRestos.length > 1 ? "Vos restos préférés" : "Votre resto préféré", b.topRestos,
    b.cantine?.[1] > 1 ? `Votre cantine : ${b.cantine[0]}, ${b.cantine[1]} sorties.` : ""));
  if (b.topFilms.length) l.push(podium("Au ciné, ou sous le plaid", b.topFilms.length > 1 ? "Vos films préférés" : "Votre film préféré", b.topFilms));
  if (b.topSeries.length) l.push(podium("Encore un épisode ?", b.topSeries.length > 1 ? "Vos séries préférées" : "Votre série préférée", b.topSeries));

  if (b.genre?.[1] > 1 || b.cuisine?.[1] > 1) {
    const gout = (nom, [quoi, n], sous) => el("div", { className: "bloc-annee gout-annee" }, el("span", { textContent: nom }), el("b", { textContent: quoi }), el("small", { textContent: sous(n) }));
    l.push(["", ...titre("Vos habitudes", "Ce qui revient toujours"),
      b.genre?.[1] > 1 ? gout("À l'écran", b.genre, (n) => `${n} films ou séries`) : null,
      b.cuisine?.[1] > 1 ? gout("Dans l'assiette", b.cuisine, (n) => `${n} restos`) : null]);
  }

  if (b.menage.length) {
    const max = Math.max(...b.taches.map((t) => t.n)), seul = b.taches.filter((t) => t.n === max).length === 1;
    const roi = b.taches.find((t) => t.n === max);
    l.push(["", ...titre("Côté ménage", seul ? `${c.prenom(roi.uid)} prend la couronne` : "Égalité parfaite !"),
      el("div", { className: "deux-annee" }, ...b.taches.map((t) => el("div", { className: "bloc-annee score-annee" },
        el("i", { className: "couronne", textContent: seul && t === roi ? "👑" : "" }), c.avatar(t.uid), el("b", { textContent: t.n }), el("span", { textContent: c.prenom(t.uid) })))),
      ...b.taches.filter((t) => t.forte).map((t) => el("p", { className: "note-annee", textContent: `La spécialité de ${c.prenom(t.uid)} : ${t.forte[0]}${t.forte[1] > 1 ? ` (${t.forte[1]} fois)` : ""}` }))]);
  }

  if (b.desaccords.length) l.push(["", ...titre("Chacun ses goûts", "Là, vous n'étiez pas d'accord"),
    ...b.desaccords.map(({ i, a, b: autre }) => el("div", { className: "bloc-annee desaccord-annee" }, image(i), el("div", {}, el("b", { textContent: i.titre }),
      ...uids.map((uid, k) => el("span", {}, c.avatar(uid), c.etoiles([a, autre][k]))))))]);

  if (b.accord !== null) l.push(["centre", ...titre("Au final", "Vos goûts se ressemblent à"), el("strong", { className: "geant-annee", textContent: b.accord + " %" }),
    el("p", { className: "note-annee", textContent: `D'après ${b.aDeux.length > 1 ? `les ${b.aDeux.length} choses que vous avez notées` : "la seule chose que vous avez notée"} tous les deux.` }),
    b.coupsDeCoeur.length ? el("p", { className: "note-annee", textContent: `5 ★ de vous deux : ${b.coupsDeCoeur.slice(0, 3).map((i) => i.titre).join(", ")}${b.coupsDeCoeur.length > 3 ? "…" : ""}` }) : null]);

  const ligne = (nom, valeur) => (valeur ? el("div", { className: "ligne-annee" }, el("span", { textContent: nom }), el("b", { textContent: valeur })) : null);
  const enCours = Number(c.aujourdhui().slice(0, 4)) === b.an;
  l.push(["centre", visages(), ...titre(`Nous deux, ${b.an}`, enCours ? "Et ce n'est pas fini ♥" : "Merci pour cette année ♥"),
    el("div", { className: "bloc-annee" }, ligne("Resto", b.topRestos[0]?.titre), ligne("Film", b.topFilms[0]?.titre), ligne("Série", b.topSeries[0]?.titre),
      ligne("Sorties", b.sorties.length), ligne("Tâches", b.menage.length), ligne("Goûts en commun", b.accord !== null && b.accord + " %")),
    enCours ? el("p", { className: "note-annee", textContent: "Le bilan se met à jour jusqu'au 31 décembre." }) : null]);
  return l;
}

export function ouvrir(an) {
  const { el } = c, toutes = pages(bilan(an));
  let n = 0;
  const fermer = () => boite.close();
  const aller = (pas) => { if (n + pas >= toutes.length) return fermer(); n = Math.max(0, n + pas); dessiner(); };
  function dessiner() {
    const [style, ...contenu] = toutes[n];
    const derniere = n === toutes.length - 1;
    boite.dataset.fond = n % 4;
    const page = el("div", { className: "page-annee " + style }, ...contenu);
    boite.firstElementChild.replaceChildren(
      el("div", { className: "traits-annee", ariaHidden: "true" }, ...toutes.map((_, k) => el("i", { className: k <= n ? "on" : "" }))),
      el("div", { className: "haut-annee" }, el("span", { textContent: `${n + 1} sur ${toutes.length}` }), el("button", { type: "button", ariaLabel: "Fermer", textContent: "✕", onclick: fermer })),
      page,
      el("div", { className: "bas-annee" }, el("button", { type: "button", textContent: "‹ Retour", disabled: !n, onclick: () => aller(-1) }),
        derniere ? el("button", { type: "button", textContent: "↺ Revoir", onclick: () => aller(-n) }) : null,
        el("button", { type: "button", className: "suite", textContent: derniere ? "Fermer" : "Suite ›", onclick: () => aller(1) })));
    // Toucher la page : le tiers gauche revient, le reste avance. Pas sur la dernière, pour pouvoir la garder à l'écran.
    page.onclick = (e) => { if (e.clientX < innerWidth / 3) aller(-1); else if (!derniere) aller(1); };
    page.querySelector("h2")?.focus({ preventScroll: true });
  }
  boite.onkeydown = (e) => { if (e.key === "ArrowRight") aller(1); else if (e.key === "ArrowLeft") aller(-1); };
  dessiner();
  boite.showModal();
}
export const fermer = () => boite.close();
