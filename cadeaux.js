// Onglet Cadeaux : des personnes, et pour chacune une liste d'idées.
// Collections Firestore : "personnes" et "idees" (voir firestore.rules).
import * as store from "./store.js";

let c = null;            // outils fournis par app.js (el, avatar, ouvrirFeuille…)
let personnes = [];
let idees = [];
let ouverte = null;      // id de la personne affichée, ou null pour la grille
let vue = 0;             // 0 = idées à offrir, 1 = coups de cœur, 2 = déjà achetées
let tableau = null;      // tableau ouvert (comme Pinterest) dans la personne, ou null = toutes les idées
let tri = localStorage.getItem("nous2-tri-cadeaux") || "envie";
let toutVoir = localStorage.getItem("nous2-cadeaux-tout") === "1";   // montrer aussi les idées rangées dans les tableaux
const TRIS = [["envie", "♥ Envie"], ["prix+", "Prix ↑"], ["prix-", "Prix ↓"], ["az", "A → Z"]];
const MAX_PHOTOS = 15;
const BUDGET_PHOTOS = 850000;   // en caractères, pour toutes les photos d'une idée (une fiche Firestore = 1 Mo max)

export const init = (outils) => { c = outils; };
export const setPersonnes = (l) => { personnes = l; };
export const setIdees = (l) => { idees = l; };
export const lesIdees = () => idees;
export const fermerPersonne = () => { ouverte = null; vue = 0; tableau = null; };
export const dansUnTableau = () => !!tableau && vue !== 1;
export const personneOuverte = () => personnes.find((p) => p.id === ouverte) || null;

const EMOJIS_PERSONNE = ["🌸", "💖", "🎮", "☕", "🐶", "🐱", "⚽", "🎨", "📚", "🎸", "👶", "👵", "👴", "🌟"];
const EMOJIS_IDEE = ["🎁", "💄", "🧣", "📚", "🌷", "🍫", "🎟️", "✈️", "👕", "💍", "🎮", "🍷", "🕯️", "🎧"];
const BUDGETS = ["< 20 €", "20–50 €", "50–100 €", "100 € +"];
const OCCASIONS = ["Anniversaire", "Noël", "Fête des mères", "Fête des pères", "Saint-Valentin", "Autre"];
const FONDS = ["#ffe3e8", "#e6ecff", "#fff1d6", "#e3f6ea", "#efe6ff", "#ffe9dc"];
const hache = (t) => [...(t || "")].reduce((h, x) => (h * 31 + x.charCodeAt(0)) >>> 0, 7);

// Prochaine date de l'occasion : « dans 12 j » ou « le 22 déc. ».
function prochaine(p) {
  let mmjj = p.date ? p.date.slice(5) : (p.occasion === "Noël" ? "12-25" : "");
  if (!mmjj) return "";
  const auj = new Date(); auj.setHours(0, 0, 0, 0);
  const [m, j] = mmjj.split("-").map(Number);
  let d = new Date(auj.getFullYear(), m - 1, j);
  if (d < auj) d = new Date(auj.getFullYear() + 1, m - 1, j);
  const jours = Math.round((d - auj) / 864e5);
  if (jours === 0) return "aujourd'hui !";
  if (jours <= 60) return `dans ${jours} j`;
  return "le " + d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}
const ICONES_OCC = { "Noël": "🎄", "Anniversaire": "🎂", "Saint-Valentin": "❤️", "Fête des mères": "💐", "Fête des pères": "👔" };
const icone = (p) => ICONES_OCC[p.occasion] || "🎉";
const etiquette = (p) => {
  const quand = prochaine(p);
  if (!p.occasion && !quand) return "";
  const nom = p.occasion === "Anniversaire" ? "Anniv" : (p.occasion || "");
  return `${icone(p)} ${nom}${quand ? " " + quand : ""}`.trim();
};

const ideesDe = (id) => idees.filter((i) => i.personne === id);

// Prix : « 45 » devient « 45 € » tout seul.
export function euros(v) {
  const t = (v || "").trim();
  const m = t.match(/^(\d+(?:[.,]\d{1,2})?)\s*(?:e|eur|euros?)?$/i);
  return m ? m[1] + " €" : t;
}
// Prix en nombre pour trier : le prix exact, sinon le milieu du budget, sinon rien.
function prixDe(i) {
  const m = (i.prix || "").replace(/\s/g, "").replace(",", ".").match(/\d+(\.\d+)?/);
  if (m) return parseFloat(m[0]);
  return [null, 10, 35, 75, 150][i.budget || 0] ?? null;
}
function trier(l) {
  const cmp = {
    envie: (a, b) => (b.envie || 0) - (a.envie || 0) || b.cree - a.cree,
    az: (a, b) => a.titre.localeCompare(b.titre, "fr", { numeric: true, sensitivity: "base" }),
    "prix+": (a, b) => (prixDe(a) ?? Infinity) - (prixDe(b) ?? Infinity) || a.titre.localeCompare(b.titre, "fr"),
    "prix-": (a, b) => (prixDe(b) ?? -Infinity) - (prixDe(a) ?? -Infinity) || a.titre.localeCompare(b.titre, "fr"),
  }[tri] || ((a, b) => b.cree - a.cree);
  return [...l].sort(cmp);
}

// ---------- Tableaux (comme Pinterest) ----------
// Gardés dans la personne : tableaux = [{ id, nom, parent }] ; chaque idée a un champ tableau (id ou "").
const tableauxDe = (p) => p.tableaux || [];
const existe = (p, id) => !!id && tableauxDe(p).some((t) => t.id === id);
const tableauDe = (p, i) => (existe(p, i.tableau) ? i.tableau : null);   // tableau supprimé = remis dans « toutes »
const parentDe = (p, t) => (existe(p, t.parent) ? t.parent : null);
const sousTableaux = (p, id) => tableauxDe(p).filter((t) => parentDe(p, t) === id).sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
const descendants = (p, id) => [id, ...sousTableaux(p, id).flatMap((t) => descendants(p, t.id))];
const nomComplet = (p, t) => { const par = tableauxDe(p).find((x) => x.id === parentDe(p, t)); return par ? nomComplet(p, par) + " › " + t.nom : t.nom; };
// Liste à plat dans l'ordre (parent puis ses sous-tableaux), pour le menu de la fiche.
const tousEnOrdre = (p, id = null) => sousTableaux(p, id).flatMap((t) => [t, ...tousEnOrdre(p, t.id)]);

// ---------- Affichage ----------
export function afficher(liste, animer) {
  const { el } = c;
  liste.classList.toggle("anim", animer);
  const p = personneOuverte();
  if (!p) { ouverte = null; return grille(liste); }

  if (tableau && !existe(p, tableau)) tableau = null;
  const toutes = ideesDe(p.id);
  const aOffrir = toutes.filter((i) => !i.achete), achetees = toutes.filter((i) => i.achete);
  // Coups de cœur : les idées étoilées, où qu'elles soient rangées (elles restent aussi dans leur tableau).
  const coups = aOffrir.filter((i) => i.coupDeCoeur);
  const deLaVue = [aOffrir, coups, achetees][vue];
  const aPlat = toutVoir || vue === 1;
  if (vue === 1) tableau = null;
  const montrees = trier(aPlat ? deLaVue : deLaVue.filter((i) => tableauDe(p, i) === tableau));

  const hero = el("div", { className: "hero" },
    el("span", { className: "pastille", textContent: p.emoji || "🎁", style: `background:${FONDS[hache(p.nom) % FONDS.length]}` }),
    el("h2", { textContent: p.nom }));
  const et = etiquette(p);
  if (et) hero.append(el("span", { className: "occasion", textContent: et }));

  const seg = el("div", { className: "filtres", style: `--pos:${vue}` },
    ...[["Idées", aOffrir.length], ["★ Coups de cœur", coups.length], ["Achetées", achetees.length]].map(([nom, n], v) =>
      el("button", { type: "button", className: v === vue ? "actif" : "", onclick: () => { vue = v; c.rafraichir(true); } },
        nom, el("span", { className: "compte", textContent: n }))));

  // Fil d'Ariane quand on est dans un tableau.
  const haut = [];
  const actuel = tableauxDe(p).find((t) => t.id === tableau);
  if (actuel) {
    const parent = tableauxDe(p).find((t) => t.id === parentDe(p, actuel));
    // Gros bouton retour vers le tableau d'avant (pas vers la page des cadeaux), tout en haut.
    haut.push(el("div", { className: "fil-tableau" },
      el("button", { type: "button", className: "retour gros-retour", textContent: "‹ " + (parent ? parent.nom : "Toutes les idées de " + p.nom),
        onclick: () => { tableau = parent ? parent.id : null; scrollTo(0, 0); c.rafraichir(true); } }),
      el("h3", { textContent: "📌 " + actuel.nom }),
      el("button", { type: "button", className: "gerer-tableau", ariaLabel: "Renommer ou supprimer le tableau", textContent: "•••", onclick: () => ficheTableau(p, actuel) }),
      // Petit ＋ discret pour un sous-tableau (à la place de la grosse carte).
      el("button", { type: "button", className: "petit-plus", textContent: "＋ sous-tableau", onclick: () => ficheTableau(p, null) })));
  }

  // Tableaux (et sous-tableaux) de ce niveau.
  const cartesT = sousTableaux(p, tableau).map((t) => {
    const dedans = deLaVue.filter((i) => descendants(p, t.id).includes(tableauDe(p, i)));
    const n = sousTableaux(p, t.id).length;
    const photos = dedans.flatMap((i) => i.photos || []).slice(0, 3);
    const couv = el("div", { className: "couverture" + (photos.length > 1 ? " mosaique" : "") },
      ...(photos.length ? photos.map((src) => el("img", { src, alt: "", loading: "lazy" })) : [el("span", { textContent: "📌" })]));
    return { vide: !dedans.length && !n, carte: el("button", { type: "button", className: "carte tableau", onclick: () => { tableau = t.id; scrollTo(0, 0); c.rafraichir(true); } },
      couv, el("b", { textContent: t.nom }),
      el("span", { className: "sous", textContent: [`${dedans.length} idée${dedans.length > 1 ? "s" : ""}`, n ? `${n} sous-tableau${n > 1 ? "x" : ""}` : ""].filter(Boolean).join(" · ") })) };
  }).filter((x) => !(vue === 2) || !x.vide).map((x) => x.carte);
  if (!(vue === 2) && !tableau) cartesT.push(el("button", { type: "button", className: "carte tableau ajout", onclick: () => ficheTableau(p, null) },
    el("span", { textContent: "＋" }), el("b", { textContent: tableau ? "Sous-tableau" : "Nouveau tableau" }), el("span", { className: "sous", textContent: "bijoux, vêtements…" })));
  const blocT = cartesT.length && !aPlat ? [el("div", { className: "grille-tableaux" }, ...cartesT)] : [];

  // Un seul bouton « Filtre » : le tri, et « Tout voir » (même les idées rangées dans les tableaux).
  const resume = [TRIS.find(([k]) => k === tri)?.[1], toutVoir ? "tout voir" : ""].filter(Boolean).join(" · ");
  const barreTri = deLaVue.length ? [el("div", { className: "tri" }, el("button", { type: "button", className: "bouton-filtre" + (toutVoir ? " on" : ""), onclick: ficheFiltre },
    el("span", { textContent: "⚙︎ Filtre" }), el("small", { textContent: resume })))] : [];

  const contenu = montrees.length ? montrees.map((i) => carteIdee(i, p))
    : actuel ? [el("p", { className: "rien", textContent: (vue === 2) ? "Rien d'acheté dans ce tableau." : "Aucune idée dans ce tableau. Ajoutez-en avec le bouton +" })]
    : vue === 1 ? [el("p", { className: "rien", textContent: "Pas encore de coup de cœur. Touche l'étoile ☆ d'une idée pour l'ajouter ici." })]
    : deLaVue.length && !toutVoir ? []
    : [el("p", { className: "rien", textContent: (vue === 2) ? "Rien d'acheté pour l'instant." : (toutes.length ? "Tout est acheté, bravo !" : `Aucune idée pour ${p.nom}. Ajoutez-en avec le bouton +`) })];
  liste.replaceChildren(...(actuel ? [...haut, seg] : [hero, seg]), ...blocT, ...barreTri, ...contenu);
  if (toutes.some((i) => i.secret && i.auteur === c.moi().uid))
    liste.append(el("p", { className: "astuce-secret", textContent: "🔒 Les idées secrètes ne sont visibles que par toi." }));
}

function grille(liste) {
  const { el } = c;
  if (!personnes.length) {
    liste.replaceChildren(el("div", { className: "vide" }, c.dessin(c.DESSIN_CADEAU),
      el("b", { textContent: "Pas encore d'idées cadeaux" }),
      el("p", { textContent: "Ajoutez les gens à qui vous offrez des cadeaux, puis notez les idées dès qu'elles vous viennent." }),
      el("button", { type: "button", className: "principal", textContent: "Ajouter une personne", onclick: () => fichePersonne() })));
    return;
  }
  const tri = [...personnes].sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
  const cartes = tri.map((p) => {
    const lui = ideesDe(p.id).filter((i) => !i.achete);
    const b = el("button", { type: "button", className: "carte personne", onclick: () => { ouverte = p.id; vue = 0; scrollTo(0, 0); c.rafraichir(true); } },
      el("span", { className: "pastille", textContent: p.emoji || "🎁", style: `background:${FONDS[hache(p.nom) % FONDS.length]}` }),
      el("b", { textContent: p.nom }),
      el("span", { className: "sous", textContent: lui.length ? `${lui.length} idée${lui.length > 1 ? "s" : ""}` : "aucune idée" }));
    const et = etiquette(p);
    if (et) b.append(el("span", { className: "occasion", textContent: et }));
    if (c.estNouveau(p) || ideesDe(p.id).some(c.estNouveau)) {
      b.classList.add("nouvelle");
      b.append(el("span", { className: "nouveau", textContent: "nouveau" }));
    }
    return b;
  });
  cartes.push(el("button", { type: "button", className: "carte personne ajout", textContent: "+ Nouvelle personne", onclick: () => fichePersonne() }));
  liste.replaceChildren(el("div", { className: "grille" }, ...cartes));
}

// Fiche « Filtre » des cadeaux.
function ficheFiltre() {
  const { el } = c;
  const corps = el("div", { className: "corps-filtre" });
  const dessiner = () => {
    const puce = (texte, on, faire) => el("button", { type: "button", textContent: texte, className: on ? "on" : "", ariaPressed: String(on),
      onclick: () => { faire(); localStorage.setItem("nous2-tri-cadeaux", tri); localStorage.setItem("nous2-cadeaux-tout", toutVoir ? "1" : "0"); dessiner(); c.rafraichir(); } });
    corps.replaceChildren(
      el("div", { className: "groupe" }, "Trier par", el("div", { className: "puces" }, ...TRIS.map(([k, nom]) => puce(nom, k === tri, () => { tri = k; })))),
      el("div", { className: "groupe" }, "Afficher", el("div", { className: "puces" },
        puce("📌 Par tableaux", !toutVoir, () => { toutVoir = false; }),
        puce("👀 Tout voir", toutVoir, () => { toutVoir = true; tableau = null; }))),
      el("p", { className: "sous", textContent: "« Tout voir » montre toutes les idées d'un coup, même celles rangées dans les tableaux." }));
  };
  dessiner();
  c.ouvrirFeuille([el("h3", { textContent: "Filtre", tabIndex: -1, autofocus: true }), corps,
    el("div", { className: "actions" }, el("button", { className: "principal", textContent: "Voir" }))], () => { c.fermerFiche(); c.rafraichir(true); });
}

// Petite fiche pour ranger une idée dans un tableau en un toucher.
function ficheRanger(i, p) {
  const { el } = c;
  const actuel = tableauDe(p, i);
  const choix = (id, texte, niveau = 0) => el("button", { type: "button", className: "choix-tableau" + (id === actuel ? " on" : ""), style: `--niveau:${niveau}`,
    textContent: texte, onclick: () => {
      if (id !== actuel) c.ecrire(store.modifier("idees", i.id, { tableau: id || "" }));
      c.fermerFiche();
      c.toast(id ? `Rangé dans « ${tableauxDe(p).find((t) => t.id === id).nom} » 📌` : "Retiré des tableaux");
    } });
  const niveau = (t) => (parentDe(p, t) ? 1 + niveau(tableauxDe(p).find((x) => x.id === parentDe(p, t))) : 0);
  const liste = tousEnOrdre(p);
  c.ouvrirFeuille([
    el("h3", { textContent: `Ranger « ${i.titre} »`, tabIndex: -1, autofocus: true }),
    ...(liste.length ? [el("div", { className: "liste-tableaux" }, choix(null, "Aucun tableau (toutes les idées)"), ...liste.map((t) => choix(t.id, "📌 " + t.nom, niveau(t))))]
      : [el("p", { className: "sous", textContent: "Pas encore de tableau. Crée-en un avec « ＋ Nouveau tableau », en haut de la liste." })]),
    el("div", { className: "actions" }, el("button", { type: "button", textContent: "Fermer", onclick: c.fermerFiche })),
  ], () => c.fermerFiche());
}

function carteIdee(i, p) {
  const { el } = c;
  const carte = el("div", { className: "carte idee" + (i.achete ? " achetee" : ""), role: "button", tabIndex: 0, onclick: () => ficheIdee(i) },
    el("span", { className: "emoji", textContent: i.emoji || "🎁" }),
    el("b", { textContent: i.titre }),
    el("span", { className: "coin" }, el("span", { className: "prix", textContent: euros(i.prix) || (i.budget ? BUDGETS[i.budget - 1] : "") }),
      // Étoile « coup de cœur » à cocher / décocher.
      el("button", { type: "button", className: "etoile-cdc" + (i.coupDeCoeur ? " on" : ""), ariaLabel: i.coupDeCoeur ? "Retirer des coups de cœur" : "Ajouter aux coups de cœur",
        ariaPressed: String(!!i.coupDeCoeur), textContent: i.coupDeCoeur ? "★" : "☆",
        onclick: (e) => { e.stopPropagation(); c.ecrire(store.modifier("idees", i.id, { coupDeCoeur: !i.coupDeCoeur })); if (!i.coupDeCoeur) c.toast("Ajouté aux coups de cœur ★"); } })));
  const meta = el("div", { className: "meta" }, c.avatar(i.auteur));
  if (i.lieu) meta.append(el("span", { textContent: "📍 " + i.lieu }));
  if (i.taille) meta.append(el("span", { textContent: i.taille }));
  if (i.lien && /^https?:\/\//i.test(i.lien)) {
    meta.append(el("a", { href: i.lien, target: "_blank", rel: "noopener", className: "lien", textContent: "🔗 lien", onclick: (e) => e.stopPropagation() }));
  }
  if (i.envie) meta.append(el("span", { className: "coeurs", textContent: "♥".repeat(i.envie) }));
  if (i.secret) meta.append(el("span", { className: "tag secret", textContent: "🔒 secret" }));
  // 📌 Ranger : déplacer l'idée dans un tableau en un toucher.
  const sonTableau = tableauxDe(p).find((t) => t.id === tableauDe(p, i));
  meta.append(el("button", { type: "button", className: "ranger", textContent: "📌 " + (sonTableau ? sonTableau.nom : "Ranger"),
    onclick: (e) => { e.stopPropagation(); ficheRanger(i, p); } }));
  if (i.achete) meta.append(el("span", { className: "tag achete", textContent: "✓ acheté" + (i.achete !== true ? " par " + c.prenom(i.achete) : "") }));
  carte.append(meta);
  // Photos : les 3 premières bien visibles, les autres regroupées dans « +N ». Un toucher les montre toutes en grand.
  if (i.photos?.length) {
    const voir = (n) => (e) => { e.stopPropagation(); c.agrandir({ photos: i.photos, depart: n, titre: i.titre }); };
    const vign = i.photos.slice(0, 3).map((src, n) => el("img", { src, alt: "Photo de " + i.titre, loading: "lazy", onclick: voir(n) }));
    if (i.photos.length > 3) vign.push(el("button", { type: "button", className: "plus-photos", onclick: voir(3), ariaLabel: "Voir toutes les photos" },
      el("img", { src: i.photos[3], alt: "", loading: "lazy" }), el("span", { textContent: "+" + (i.photos.length - 3) })));
    carte.append(el("div", { className: "photos-idee" }, ...vign));
  }
  // Note : repliée sur une ligne, avec un petit bouton pour la dérouler.
  if (i.note) {
    const p = el("p", { className: "sous note-idee" + (i.note.length > 60 || i.note.includes("\n") ? " repliee" : ""), textContent: i.note });
    carte.append(p);
    if (p.classList.contains("repliee")) {
      const b = el("button", { type: "button", className: "derouler", textContent: "Lire la suite ▾", onclick: (e) => {
        e.stopPropagation();
        const ouvert = p.classList.toggle("ouverte");
        b.textContent = ouvert ? "Réduire ▴" : "Lire la suite ▾";
      } });
      carte.append(b);
    }
  }
  if (c.estNouveau(i)) { carte.classList.add("nouvelle"); carte.append(el("span", { className: "nouveau", textContent: "nouveau" })); }
  return carte;
}

// ---------- Fiches ----------
export function ajouter() { const p = personneOuverte(); p ? ficheIdee(null, p) : fichePersonne(); }
export function modifierPersonne() { const p = personneOuverte(); if (p) fichePersonne(p); }

// Rangée d'emojis + une case où taper n'importe quel emoji.
export function choixEmoji(liste, valeur, grille = false) {
  const { el } = c;
  // La grande case : on peut y taper n'importe quel emoji avec le clavier.
  const saisie = el("input", { className: "emoji-saisie", value: valeur, ariaLabel: "Emoji : touche pour taper le tien",
    autocomplete: "off", autocorrect: "off", spellcheck: false, enterKeyHint: "done" });
  const aide = el("p", { className: "aide-emoji", hidden: true, textContent: "Tape un emoji avec la touche 😀 (ou 🌐) en bas du clavier." });
  const rangee = el("div", { className: "emojis" + (grille ? " grille-emojis" : "") });
  // On ne garde que le dernier emoji tapé (sinon ils s'ajoutent les uns aux autres).
  const dernier = (t) => {
    const morceaux = typeof Intl.Segmenter === "function"
      ? [...new Intl.Segmenter("fr", { granularity: "grapheme" }).segment(t)].map((x) => x.segment) : Array.from(t);
    return (morceaux.filter((x) => x.trim()).pop() || "");
  };
  const dessiner = () => {
    const v = saisie.value;
    const tous = v && !liste.includes(v) ? [v, ...liste] : liste;   // l'emoji perso apparaît en premier
    const plus = el("button", { type: "button", className: "plus-emoji", ariaLabel: "Choisir un autre emoji", textContent: "＋", onclick: () => {
      aide.hidden = false;
      saisie.focus();
      saisie.select();
    } });
    // Le ＋ en premier : la rangée défile sur le côté, il reste toujours visible.
    rangee.replaceChildren(plus, ...tous.map((e) =>
      el("button", { type: "button", textContent: e, className: e === v ? "on" : "", onclick: () => { saisie.value = e; aide.hidden = true; dessiner(); } })));
  };
  saisie.onfocus = () => { saisie.select(); aide.hidden = false; };
  saisie.onblur = () => { aide.hidden = true; if (!saisie.value.trim()) { saisie.value = valeur; dessiner(); } };
  saisie.oninput = () => { saisie.value = dernier(saisie.value); dessiner(); };
  saisie.onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); saisie.blur(); } };
  dessiner();
  return { saisie, rangee: el("div", { className: "bloc-emojis" }, rangee, aide) };
}

function interrupteur(libelle, aide, coche) {
  const { el } = c;
  const caseC = el("input", { type: "checkbox", checked: !!coche, className: "switch" });
  return { caseC, ligne: el("label", { className: "bascule" }, el("span", {}, libelle, el("small", { textContent: aide })), caseC) };
}

function fichePersonne(p) {
  const { el } = c;
  const nom = el("input", { value: p?.nom || "", required: true, maxLength: 40, placeholder: "Prénom" });
  const { saisie, rangee } = choixEmoji(EMOJIS_PERSONNE, p?.emoji || "🎁");
  const occ = el("select", {}, el("option", { value: "", textContent: "—" }), ...OCCASIONS.map((o) => el("option", { value: o, textContent: o })));
  occ.value = p?.occasion || "";
  const date = el("input", { type: "date", value: p?.date || "" });
  const contenu = [
    el("h3", { textContent: p ? "Modifier " + p.nom : "Nouvelle personne", tabIndex: -1, autofocus: !!p }),
    el("div", { className: "tete-emoji" }, saisie, el("label", { style: "flex:1" }, "Prénom", nom)),
    el("div", { className: "groupe" }, "Une petite icône", rangee), // div et pas label : bug iPhone
    el("div", { className: "deux-col" }, el("label", {}, "Occasion", occ), el("label", {}, "Date (facultatif)", date)),
    el("div", { className: "actions" },
      el("button", { type: "button", textContent: "Annuler", onclick: c.fermerFiche }),
      el("button", { className: "principal", textContent: p ? "Enregistrer" : "Créer" })),
  ];
  if (p) contenu.push(el("button", { type: "button", className: "supprimer", textContent: "Supprimer " + p.nom, onclick: async () => {
    const n = ideesDe(p.id).length;
    const ok = await c.demander({ titre: `Supprimer ${p.nom} ?`, texte: n ? `Ses ${n} idée${n > 1 ? "s" : ""} seront supprimées aussi.` : "Pour vous deux.", oui: "Supprimer", non: "Garder" });
    if (!ok) return;
    for (const i of ideesDe(p.id)) c.ecrire(store.supprimer("idees", i.id));
    c.ecrire(store.supprimer("personnes", p.id));
    ouverte = null; c.fermerFiche(); c.rafraichir(true);
  } }));
  c.ouvrirFeuille(contenu, () => {
    const v = { nom: nom.value.trim(), emoji: saisie.value.trim() || "🎁", occasion: occ.value, date: date.value };
    if (!v.nom) return c.toast("Il faut un prénom.");
    if (p) c.ecrire(store.modifier("personnes", p.id, v));
    else c.ecrire(store.creer("personnes", { ...v, cree: Date.now(), auteur: c.moi().uid }));
    c.fermerFiche();
  });
}

function ficheIdee(i, pers) {
  const { el } = c;
  const p = pers || personnes.find((x) => x.id === i.personne);
  const moi = c.moi().uid;
  const peutSecret = !i || i.auteur === moi;
  const { saisie, rangee } = choixEmoji(EMOJIS_IDEE, i?.emoji || "🎁");
  saisie.classList.add("grand");
  const champ = (cle, libelle, attrs = {}) => {
    const s = el(attrs.multi ? "textarea" : "input", { value: i?.[cle] || "", ...attrs });
    if (attrs.multi) s.rows = 2;
    return [s, el("label", {}, libelle, s)];
  };
  const [titre, lTitre] = champ("titre", "Idée", { required: true, maxLength: 80, placeholder: "Écharpe en cachemire" });
  const [prix, lPrix] = champ("prix", "Prix exact", { placeholder: "45 €", maxLength: 20, inputMode: "decimal" });
  prix.value = euros(prix.value);
  prix.onfocus = () => { prix.value = prix.value.replace(/\s*€$/, ""); };   // on tape juste le nombre
  prix.onblur = () => { prix.value = euros(prix.value); };                  // le « € » s'ajoute tout seul
  const [lieu, lLieu] = champ("lieu", "📍 Où l'acheter", { placeholder: "Magasin, ville…", maxLength: 60 });
  const [lien, lLien] = champ("lien", "🔗 Lien", { type: "url", placeholder: "https://…", inputMode: "url" });
  const [taille, lTaille] = champ("taille", "Taille / couleur", { maxLength: 40 });
  const [pour, lPour] = champ("pour", "Pour", { placeholder: p?.occasion || "Noël, anniv…", maxLength: 40 });
  const [note, lNote] = champ("note", "Note", { multi: true, maxLength: 5000 });
  note.rows = 4;

  // Tableau où ranger l'idée (comme Pinterest).
  const choixTableau = el("select", {}, el("option", { value: "", textContent: "— Aucun (toutes les idées)" }),
    ...tousEnOrdre(p).map((t) => el("option", { value: t.id, textContent: nomComplet(p, t) })));
  choixTableau.value = (i ? tableauDe(p, i) : tableau) || "";
  const lTableau = el("label", {}, "📌 Tableau", choixTableau);

  let budget = i?.budget || 0;
  const budgets = el("div", { className: "puces" });
  const dessinerB = () => budgets.replaceChildren(...BUDGETS.map((b, n) =>
    el("button", { type: "button", textContent: b, className: budget === n + 1 ? "on" : "", onclick: () => { budget = budget === n + 1 ? 0 : n + 1; dessinerB(); } })));
  dessinerB();

  let envie = i?.envie || 0;
  const coeurs = el("span", { className: "choix-coeurs" });
  const dessinerC = () => coeurs.replaceChildren(...[1, 2, 3].map((n) =>
    el("button", { type: "button", textContent: "♥", className: n <= envie ? "on" : "", ariaLabel: `Envie ${n} sur 3`, onclick: (e) => { e.preventDefault(); envie = envie === n ? 0 : n; dessinerC(); } })));
  dessinerC();

  // Photos (15 au plus) : réduites sur le téléphone puis gardées dans Firestore, sans Firebase Storage (payant).
  // Plus il y a de photos, plus chacune est réduite, pour que l'idée tienne dans 1 Mo.
  let photos = [...(i?.photos || [])];
  let enCours = 0;
  const vignettes = el("div", { className: "photos-fiche" });
  const fichier = el("input", { type: "file", accept: "image/*", multiple: true, className: "cache-fichier", tabIndex: -1 });
  fichier.onchange = async () => {
    const fichiers = [...(fichier.files || [])].slice(0, MAX_PHOTOS - photos.length);
    fichier.value = "";
    if (!fichiers.length) return;
    enCours++; dessinerP();
    try {
      for (const f of fichiers) {
        try { photos.push(await compresser(f, BUDGET_PHOTOS / Math.max(photos.length + 1, 3))); }
        catch { c.toast("Impossible de lire une des photos."); }
      }
      const limite = BUDGET_PHOTOS / Math.max(photos.length, 3);
      for (let n = 0; n < photos.length; n++) if (photos[n].length > limite) photos[n] = await compresser(photos[n], limite);
    } finally { enCours--; dessinerP(); }
  };
  const dessinerP = () => {
    vignettes.replaceChildren(...photos.map((src, n) => el("div", { className: "photo" },
      el("img", { src, alt: "", onclick: () => c.agrandir({ photo: src, titre: titre.value }) }),
      el("button", { type: "button", className: "retirer", ariaLabel: "Retirer la photo", textContent: "✕", onclick: () => { photos.splice(n, 1); dessinerP(); } }))));
    if (enCours) vignettes.append(el("div", { className: "ajout-photo" }, "⏳", el("small", { textContent: "Réduction…" })));
    else if (photos.length < MAX_PHOTOS) vignettes.append(el("button", { type: "button", className: "ajout-photo", onclick: () => fichier.click() }, "📷", el("small", { textContent: "Ajouter" })));
    nbPhotos.textContent = `${photos.length} / ${MAX_PHOTOS}`;
  };
  const nbPhotos = el("small", {});
  dessinerP();
  const blocPhotos = el("div", { className: "groupe" }, el("span", {}, "Photos (pour montrer exactement ce que tu veux) ", nbPhotos), vignettes, fichier);

  const secret = interrupteur("🔒 Garder secret", "Visible seulement par toi", i?.secret);
  const achete = interrupteur("🛍️ Déjà acheté", "Passe dans « Achetées »", !!i?.achete);

  const contenu = [
    el("h3", { textContent: i ? i.titre : `Nouvelle idée pour ${p.nom}`, tabIndex: -1, autofocus: !!i }),
    el("div", { className: "tete-emoji" }, saisie, el("div", { style: "flex:1" }, lTitre)),
    rangee,
    lTableau,
    el("div", { className: "groupe" }, "Budget", budgets),
    el("div", { className: "deux-col" }, lPrix, lLieu),
    lLien,
    blocPhotos,
    el("div", { className: "deux-col" }, lTaille, lPour),
    el("div", { className: "bascule" }, el("span", {}, "Envie", el("small", { textContent: "À quel point ça plairait" })), coeurs),
    lNote,
  ];
  if (peutSecret) contenu.push(secret.ligne);
  if (i) contenu.push(achete.ligne);
  contenu.push(el("div", { className: "actions" },
    el("button", { type: "button", textContent: "Annuler", onclick: c.fermerFiche }),
    el("button", { className: "principal", textContent: i ? "Enregistrer" : "Ajouter" })));
  if (i) contenu.push(el("button", { type: "button", className: "supprimer", textContent: "Supprimer cette idée", onclick: async () => {
    if (!(await c.demander({ titre: `Supprimer « ${i.titre} » ?`, texte: i.secret ? "Elle n'était visible que par toi." : "Pour vous deux.", oui: "Supprimer", non: "Garder" }))) return;
    c.ecrire(store.supprimer("idees", i.id)); c.fermerFiche();
  } }));

  c.ouvrirFeuille(contenu, () => {
    const v = {
      titre: titre.value.trim(), emoji: saisie.value.trim() || "🎁", budget, envie,
      prix: euros(prix.value), lieu: lieu.value.trim(), tableau: choixTableau.value, lien: lien.value.trim(), taille: taille.value.trim(),
      pour: pour.value.trim(), note: note.value.trim(),
    };
    if (!v.titre) return c.toast("Il faut une idée.");
    if (enCours) return c.toast("Attends une seconde, les photos se préparent…");
    if (peutSecret) v.secret = secret.caseC.checked;
    if (i) {
      v.achete = achete.caseC.checked ? (i.achete || moi) : null;
      const changes = Object.fromEntries(Object.entries(v).filter(([k, x]) => x !== (i[k] ?? (typeof x === "number" ? 0 : typeof x === "boolean" ? false : x === null ? null : ""))));
      if (JSON.stringify(photos) !== JSON.stringify(i.photos || [])) changes.photos = photos;
      if (Object.keys(changes).length) c.ecrire(store.modifier("idees", i.id, changes));
    } else {
      c.ecrire(store.creer("idees", { ...v, photos, secret: !!v.secret, achete: null, personne: p.id, auteur: moi, cree: Date.now() }));
    }
    c.fermerFiche();
  });
}

// Réduit une photo (JPEG) pour qu'elle tienne dans Firestore (max ~1 Mo par fiche).
// source : un fichier, ou une photo déjà gardée (qu'on réduit encore quand il y en a beaucoup).
async function compresser(source, max = 250000) {
  max = Math.min(250000, Math.floor(max));
  const url = typeof source === "string" ? source : URL.createObjectURL(source);
  try {
    const img = await new Promise((ok, ko) => { const im = new Image(); im.onload = () => ok(im); im.onerror = ko; im.src = url; });
    let cote = 1000, qualite = 0.75, sortie = "";
    for (let essai = 0; essai < 12; essai++) {
      const k = Math.min(1, cote / Math.max(img.naturalWidth, img.naturalHeight));
      const canvas = Object.assign(document.createElement("canvas"), { width: Math.round(img.naturalWidth * k), height: Math.round(img.naturalHeight * k) });
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      sortie = canvas.toDataURL("image/jpeg", qualite);
      if (sortie.length <= max) return sortie;
      cote *= 0.82; qualite = Math.max(0.45, qualite - 0.06);
    }
    return sortie;
  } finally { if (typeof source !== "string") URL.revokeObjectURL(url); }
}

// Créer (t = null, dans le tableau ouvert) ou renommer / supprimer un tableau.
function ficheTableau(p, t) {
  const { el } = c;
  const nom = el("input", { value: t?.nom || "", required: true, maxLength: 40, placeholder: "Bijoux, vêtements, peluches…" });
  const parent = t ? parentDe(p, t) : tableau;
  const nomParent = tableauxDe(p).find((x) => x.id === parent)?.nom;
  const contenu = [
    el("h3", { textContent: t ? "Tableau « " + t.nom + " »" : (nomParent ? `Sous-tableau dans « ${nomParent} »` : "Nouveau tableau"), tabIndex: -1, autofocus: !!t }),
    el("p", { className: "sous", textContent: "Pour ranger les idées par thème, comme sur Pinterest. On peut aussi faire des sous-tableaux." }),
    el("label", {}, "Nom du tableau", nom),
    el("div", { className: "actions" },
      el("button", { type: "button", textContent: "Annuler", onclick: c.fermerFiche }),
      el("button", { className: "principal", textContent: t ? "Renommer" : "Créer" })),
  ];
  if (t) contenu.push(el("button", { type: "button", className: "supprimer", textContent: "Supprimer ce tableau", onclick: async () => {
    const ok = await c.demander({ titre: `Supprimer « ${t.nom} » ?`, texte: "Les idées et sous-tableaux qu'il contient ne sont pas supprimés : ils remontent d'un cran.", oui: "Supprimer", non: "Garder" });
    if (!ok) return;
    const liste = tableauxDe(p).filter((x) => x.id !== t.id).map((x) => (x.parent === t.id ? { ...x, parent } : x));
    for (const i of ideesDe(p.id).filter((i) => i.tableau === t.id)) c.ecrire(store.modifier("idees", i.id, { tableau: parent || "" }));
    c.ecrire(store.modifier("personnes", p.id, { tableaux: liste }));
    if (tableau === t.id) tableau = parent;
    c.fermerFiche(); c.rafraichir(true);
  } }));
  c.ouvrirFeuille(contenu, () => {
    const v = nom.value.trim();
    if (!v) return c.toast("Donne un nom au tableau.");
    const liste = t ? tableauxDe(p).map((x) => (x.id === t.id ? { ...x, nom: v } : x))
      : [...tableauxDe(p), { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), nom: v, parent: parent || null }];
    c.ecrire(store.modifier("personnes", p.id, { tableaux: liste }));
    c.fermerFiche();
  });
}
