// « Ce soir, on mange quoi ? » : notes d'envie secrètes par cuisine (0 à 3), pour commander (Uber Eats…).
// Un document par jour : repas/{jour Paris}, un champ par personne { notes: {cuisine: 0..3}, classement: [...] }.
// 0 = veto (la cuisine est éliminée). Sans note = 1 (bof). Égalité en tête : chacun classe les ex æquo.
import * as store from "./store.js";

// Cuisines proposées au départ dans le vote et comme tags des restos. Ceux déjà utilisés par un resto s'y ajoutent toujours.
export const CUISINES = ["burgers", "pizza", "italien", "sushi", "chinois", "thaï", "indien", "kebab", "tacos", "poulet frit"];
// Proposées avant (la liste en avait 22) : cachées, sauf si un resto les utilise ou si on les rajoute à la main.
export const ANCIENNES = ["japonais", "vietnamien", "coréen", "libanais", "mexicain", "poke", "salades", "sandwichs", "fast-food", "brunch", "desserts", "boulangerie"];
const LIBELLES = ["non", "bof", "oui", "trop"];

let c = null;
let jour = null, doc = {}, stop = null;
let zone = null;            // partie de la fiche à redessiner
let brouillon = null;       // mes notes pendant que je vote
let ordre = null;           // mon classement pendant le départage
export const init = (outils) => { c = outils; };

export function suivre() {
  const j = c.jourParis();
  if (j === jour && stop) return;
  stop?.();
  jour = j; doc = {};
  stop = store.ecouterDoc("repas", jour, (d) => { doc = d; c.rafraichir(); dessiner(); },
    (e) => c.toast("Notes d'envie : " + e.code));
}
export function arreter() { stop?.(); stop = null; jour = null; doc = {}; }

const moiUid = () => c.moi().uid;
const autreUid = () => Object.keys(doc).find((u) => u !== moiUid() && u !== "id") || c.autreUid();
const toutesLesCuisines = () => [...new Set(c.tags())].sort((a, b) => a.localeCompare(b, "fr"));
const noteDe = (v, cuisine) => (v?.notes?.[cuisine] ?? 1);

// Résultat quand les deux ont voté.
function calcul() {
  const a = doc[moiUid()], b = doc[autreUid()];
  const cuisines = [...new Set([...toutesLesCuisines(), ...Object.keys(a.notes || {}), ...Object.keys(b.notes || {})])];
  const lignes = cuisines.map((cu) => ({ cuisine: cu, moi: noteDe(a, cu), autre: noteDe(b, cu) }))
    .map((l) => ({ ...l, total: l.moi + l.autre, veto: l.moi === 0 || l.autre === 0 }))
    .sort((x, y) => x.veto - y.veto || y.total - x.total || x.cuisine.localeCompare(y.cuisine, "fr"));
  const restantes = lignes.filter((l) => !l.veto);
  const max = restantes[0]?.total ?? -1;
  const tete = restantes.filter((l) => l.total === max).map((l) => l.cuisine);
  return { lignes, restantes, tete };
}

// Départage : somme des rangs (1 = préféré), puis le meilleur « pire rang », puis la note la plus basse la plus haute,
// et seulement en dernier recours un tirage, le même sur les deux téléphones (il dépend du jour).
function departage(tete, lignes) {
  const ca = doc[moiUid()]?.classement, cb = doc[autreUid()]?.classement;
  const rang = (cl, cu) => cl.indexOf(cu) + 1;
  const hache = (t) => [...t].reduce((h, x) => (h * 31 + x.charCodeAt(0)) >>> 0, 7);
  const info = tete.map((cu) => {
    const l = lignes.find((x) => x.cuisine === cu);
    return { cuisine: cu, somme: rang(ca, cu) + rang(cb, cu), pire: Math.max(rang(ca, cu), rang(cb, cu)), mini: Math.min(l.moi, l.autre), sort: hache(jour + cu) };
  }).sort((x, y) => x.somme - y.somme || x.pire - y.pire || y.mini - x.mini || x.sort - y.sort);
  const a = info[0], b = info[1];
  const auSort = b && a.somme === b.somme && a.pire === b.pire && a.mini === b.mini;
  return { gagnante: a.cuisine, info, auSort };
}
const classementValide = (cl, tete) => Array.isArray(cl) && cl.length === tete.length && tete.every((t) => cl.includes(t));

// État pour le bouton dans Restos.
export function etat() {
  if (!c?.moi() || !jour) return { texte: "Chacun note les cuisines en secret", court: "Vote secret", tour: false };
  const a = doc[moiUid()], b = doc[autreUid()];
  const nom = c.prenom(autreUid());
  if (!a?.notes) return { texte: b?.notes ? `${nom} a déjà voté, à toi !` : "Chacun note les cuisines en secret", court: b?.notes ? "À toi !" : "Vote secret", tour: !!b?.notes };
  if (!b?.notes) return { texte: `En attente du vote de ${nom}…`, court: `On attend ${nom}`, tour: false };
  const { tete, lignes } = calcul();
  if (!tete.length) return { texte: "Aucune cuisine ne plaît aux deux, revotez !", court: "Revotez !", tour: false };
  if (tete.length === 1) return { texte: `Ce soir : ${tete[0]} 🎉`, court: `${tete[0]} 🎉`, tour: false };
  if (!classementValide(a.classement, tete)) return { texte: `Égalité ! Classe ${tete.length} cuisines pour départager`, court: "Égalité, à toi !", tour: true };
  if (!classementValide(b.classement, tete)) return { texte: `Départage : en attente de ${nom}…`, court: `On attend ${nom}`, tour: false };
  const { gagnante } = departage(tete, lignes);
  return { texte: `Ce soir : ${gagnante} 🎉`, court: `${gagnante} 🎉`, tour: false };
}
export const aMoiDeVoter = () => etat().tour;

// ---------- Fiche ----------
export function ouvrir() {
  const { el } = c;
  brouillon = null; ordre = null;
  zone = el("div", { className: "repas" });
  c.ouvrirFeuille([zone], () => {});
  dessiner();
}

function ecrireMoi(champs) {
  c.ecrire(store.majChampJour("repas", jour, moiUid(), champs));
}
function revoter() { brouillon = null; ordre = null; ecrireMoi(null); }

function dessiner() {
  if (!zone?.isConnected) { zone = null; return; }
  const { el } = c;
  const a = doc[moiUid()], b = doc[autreUid()];
  const nom = c.prenom(autreUid());
  const entete = (titre, sous) => [
    el("span", { className: "pastille-repas", textContent: "Vote secret · jusqu'à minuit" }),
    el("h3", { textContent: titre, tabIndex: -1, autofocus: true }),
    el("p", { className: "sous", textContent: sous })];

  // 1. Je vote (ou je modifie mon vote).
  if (!a?.notes || brouillon) {
    brouillon ||= { ...(a?.notes || {}) };
    const lignes = toutesLesCuisines().map((cu) => {
      const boutons = el("div", { className: "notes-envie" });
      const peindre = () => boutons.replaceChildren(...[0, 1, 2, 3].map((v) => el("button", { type: "button", textContent: v,
        className: brouillon[cu] === v ? "on" : "", ariaLabel: `${cu} : ${v} (${LIBELLES[v]})`,
        onclick: () => { brouillon[cu] = brouillon[cu] === v ? undefined : v; if (brouillon[cu] === undefined) delete brouillon[cu]; peindre(); } })));
      peindre();
      return el("div", { className: "ligne-envie" }, el("b", { textContent: cu }), boutons);
    });
    zone.replaceChildren(...entete("Ce soir, on mange quoi ?", `Note chaque cuisine. ${nom} ne verra pas tes notes, seulement le résultat.`),
      el("div", { className: "legende-envie" }, ...LIBELLES.map((l, v) => el("span", { textContent: `${v} ${l}` }))),
      ...lignes,
      el("p", { className: "sous petit", textContent: "0 = veto : la cuisine est éliminée. Sans note, elle compte 1 (bof). Les tags des restos apparaissent ici." }),
      el("div", { className: "actions" },
        el("button", { type: "button", textContent: a?.notes ? "Annuler" : "Fermer", onclick: () => { if (a?.notes) { brouillon = null; dessiner(); } else c.fermerFiche(); } }),
        el("button", { type: "button", className: "principal", textContent: "Valider mon vote", onclick: () => {
          const notes = brouillon; brouillon = null;
          ecrireMoi({ notes, t: Date.now() });
        } })));
    return;
  }

  // 2. J'attends l'autre.
  if (!b?.notes) {
    zone.replaceChildren(...entete("Ton vote est enregistré", `Le résultat s'affiche dès que ${nom} a voté. Ses notes restent cachées jusque-là.`),
      qui(a, b),
      el("button", { type: "button", textContent: "Modifier mon vote", onclick: () => { brouillon = { ...a.notes }; dessiner(); } }),
      el("button", { type: "button", className: "supprimer", textContent: "Retirer mon vote", onclick: revoter }));
    return;
  }

  const { lignes, restantes, tete } = calcul();
  if (!tete.length) {
    zone.replaceChildren(...entete("Aucune cuisine commune 😅", "Chaque cuisine a reçu au moins un veto (0). Revotez en étant un peu moins difficiles !"),
      el("button", { type: "button", className: "principal", textContent: "Revoter", onclick: revoter }));
    return;
  }

  // 3. Égalité en tête : chacun classe les cuisines ex æquo.
  let gagnante = tete[0], detail = null;
  if (tete.length > 1) {
    if (!classementValide(a.classement, tete) || ordre) {
      ordre ||= [];
      const reste = tete.filter((t) => !ordre.includes(t));
      zone.replaceChildren(...entete(`Égalité entre ${tete.length} cuisines !`, `Touche-les dans ton ordre de préférence : la 1re, puis la 2e… ${nom} fait pareil, en secret.`),
        el("div", { className: "classement" },
          ...ordre.map((t, i) => el("div", { className: "rang on" }, el("b", { textContent: i + 1 }), t)),
          ...reste.map((t) => el("button", { type: "button", className: "rang", onclick: () => { ordre.push(t); dessiner(); } }, el("b", { textContent: "?" }), t))),
        el("div", { className: "actions" },
          el("button", { type: "button", textContent: "Recommencer", onclick: () => { ordre = []; dessiner(); } }),
          el("button", { type: "button", className: "principal", textContent: "Valider mon classement", disabled: reste.length > 0, onclick: () => {
            const cl = ordre; ordre = null; ecrireMoi({ ...a, classement: cl });
          } })));
      return;
    }
    if (!classementValide(b.classement, tete)) {
      zone.replaceChildren(...entete("Ton classement est enregistré", `On attend celui de ${nom} pour départager : ${tete.join(", ")}.`),
        el("button", { type: "button", textContent: "Modifier mon classement", onclick: () => { ordre = []; dessiner(); } }));
      return;
    }
    detail = departage(tete, lignes);
    gagnante = detail.gagnante;
  }

  // 4. Résultat.
  const g = lignes.find((l) => l.cuisine === gagnante);
  // Classement : seulement les cuisines que l'un de vous a vraiment notées.
  const notee = (l) => l.cuisine in (a.notes || {}) || l.cuisine in (b.notes || {});
  const restos = c.restosAvecTag(gagnante);
  const carteG = el("div", { className: "gagnante" },
    el("span", { textContent: "Ce soir, c'est…" }), el("h2", { textContent: gagnante }),
    el("div", {}, el("span", { className: "score-g", textContent: `${g.total} / 6` }),
      `${c.prenom(moiUid())} ${g.moi} · ${nom} ${g.autre}`));
  if (detail) carteG.append(el("small", { textContent: detail.auSort
    ? `Égalité parfaite même après vos classements : le hasard a tranché entre ${tete.join(", ")}.`
    : `Gagnée au départage (vos classements).` }));
  const contenu = [carteG];
  if (restos.length) contenu.push(el("p", { className: "sous", textContent: `Vos restos « ${gagnante} » : ${restos.join(", ")}` }));
  contenu.push(el("b", { className: "libelle-classement", textContent: "Le classement" }),
    el("div", { className: "carte classement-final" }, ...[...restantes, ...lignes.filter((l) => l.veto)].filter(notee).slice(0, 12).map((l, i) =>
      el("div", { className: "ligne-classement" + (l.veto ? " veto" : "") },
        el("span", { className: "place", textContent: l.veto ? "✕" : i + 1 }), el("span", { className: "nom", textContent: l.cuisine }),
        el("small", { textContent: l.veto ? "veto" : `${l.moi} + ${l.autre}` }),
        el("i", { className: "barre-envie" }, el("i", { style: `width:${l.veto ? 0 : (l.total / 6) * 100}%` })),
        el("b", { textContent: l.veto ? "" : l.total })))),
    el("div", { className: "actions" },
      el("button", { type: "button", textContent: "Revoter", onclick: revoter }),
      el("button", { type: "button", className: "principal", textContent: "C'est parti !", onclick: c.fermerFiche })));
  zone.replaceChildren(...contenu);
}

function qui(a, b) {
  const { el } = c;
  const bloc = (uid, fait) => el("div", { className: "qui" }, c.avatar(uid), el("b", { textContent: c.prenom(uid) }),
    el("span", { className: fait ? "fait-vote" : "attend-vote", textContent: fait ? "A voté" : "En train de choisir…" }));
  return el("div", { className: "qui-a-vote" }, bloc(moiUid(), !!a?.notes), bloc(autreUid(), !!b?.notes));
}
