// Onglet Cadeaux : des personnes, et pour chacune un classement d'idées (1, 2, 3…).
// Collections "personnes" et "idees" (règles d'accès : dossier supabase/).
import * as store from "./store.js";

let c = null;            // outils fournis par app.js (el, avatar, ouvrirFeuille…)
let personnes = [];
let idees = [];
let ouverte = null;      // id de la personne affichée, ou null pour la grille
let vue = 0;             // 0 = idées à offrir, 1 = coups de cœur, 2 = déjà achetées
let glisse = false;      // une idée est en train d'être déplacée du doigt : on ne redessine pas l'écran
let tri = localStorage.getItem("nous2-ordre-cadeaux") || "rang";
const TRIS = [["rang", "🏆 Classement"], ["envie", "♥ Envie"], ["prix+", "Prix ↑"], ["prix-", "Prix ↓"], ["az", "A → Z"]];
const MAX_PHOTOS = 15;
const BUDGET_PHOTOS = 850000;   // en caractères, pour toutes les photos d'une idée (pour que les fiches restent légères)

export const init = (outils) => { c = outils; };
export const setPersonnes = (l) => { personnes = l; };
export const setIdees = (l) => { idees = l; };
export const lesIdees = () => idees;
export const fermerPersonne = () => { ouverte = null; vue = 0; };
export const ouvrirPersonne = (id) => { ouverte = id; vue = 0; };
export const personneOuverte = () => personnes.find((p) => p.id === ouverte) || null;

const EMOJIS_PERSONNE = ["🌸", "💖", "🎮", "☕", "🐶", "🐱", "⚽", "🎨", "📚", "🎸", "👶", "👵", "👴", "🌟"];
const EMOJIS_IDEE = ["🎁", "💄", "🧣", "📚", "🌷", "🍫", "🎟️", "✈️", "👕", "💍", "🎮", "🍷", "🕯️", "🎧"];
const BUDGETS = ["< 20 €", "20–50 €", "50–100 €", "100 € +"];
const FONDS = ["#ffe3e8", "#e6ecff", "#fff1d6", "#e3f6ea", "#efe6ff", "#ffe9dc"];
const hache = (t) => [...(t || "")].reduce((h, x) => (h * 31 + x.charCodeAt(0)) >>> 0, 7);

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
    rang: parRang,
    envie: (a, b) => (b.envie || 0) - (a.envie || 0) || b.cree - a.cree,
    az: (a, b) => a.titre.localeCompare(b.titre, "fr", { numeric: true, sensitivity: "base" }),
    "prix+": (a, b) => (prixDe(a) ?? Infinity) - (prixDe(b) ?? Infinity) || a.titre.localeCompare(b.titre, "fr"),
    "prix-": (a, b) => (prixDe(b) ?? -Infinity) - (prixDe(a) ?? -Infinity) || a.titre.localeCompare(b.titre, "fr"),
  }[tri] || parRang;
  return [...l].sort(cmp);
}

// ---------- Classement ----------
// Chaque idée garde sa place dans son champ « rang » (un nombre, pas forcément entier : entre 1 et 2, on met 1,5).
// Le numéro affiché est sa position dans la liste. Une idée jamais classée vient après les autres, selon l'envie.
// (Les anciens tableaux sont restés dans la base, champs « tableaux » et « tableau », mais ne servent plus.)
const classee = (i) => typeof i.rang === "number";
function parRang(a, b) {
  if (classee(a) !== classee(b)) return classee(a) ? -1 : 1;
  return (classee(a) ? a.rang - b.rang : (b.envie || 0) - (a.envie || 0)) || a.cree - b.cree || (a.id < b.id ? -1 : 1);
}
const classement = (p) => ideesDe(p.id).filter((i) => !i.achete).sort(parRang);

// Met une idée à la place n (0 = première), en changeant le moins d'idées possible.
function placer(p, i, n) {
  const avant = classement(p);
  i = avant.find((x) => x.id === i.id);   // la version à jour : elle a pu changer entre-temps
  if (!i || avant.indexOf(i) === n) return;
  const l = avant.filter((x) => x !== i);
  l.splice(n, 0, i);
  const rangs = new Map();
  let dernier = 0;
  for (const x of l.slice(0, n)) {
    if (!classee(x)) rangs.set(x, dernier + 1);
    dernier = rangs.get(x) ?? x.rang;
  }
  const suivant = l[n + 1];
  if (!suivant || !classee(suivant)) rangs.set(i, dernier + 1);
  else {
    const bas = n ? dernier : suivant.rang - 2;
    if (suivant.rang - bas > 1e-6) rangs.set(i, (bas + suivant.rang) / 2);
    else l.forEach((x, k) => { if (x === i || classee(x)) rangs.set(x, k + 1); });   // plus de place entre les deux : on renumérote
  }
  for (const [x, rang] of rangs) if (x.rang !== rang) c.ecrire(store.modifier("idees", x.id, { rang }));
}

// Glisser le numéro vers le haut ou le bas déplace toute la carte.
function rendreGlissable(poignee, carte, i, p) {
  let depart = null, y = 0, image = 0, aGlisse = false;
  const cartes = () => [...carte.parentNode.querySelectorAll(":scope > .idee")];
  const suivre = () => {
    if (y < 90) scrollBy(0, -9); else if (y > innerHeight - 130) scrollBy(0, 9);
    const haut = y + scrollY - depart.prise;
    // On déplace les voisines autour de la carte, jamais la carte : sinon le téléphone perd le doigt.
    for (let v; (v = carte.nextElementSibling)?.matches(".idee") && haut + carte.offsetHeight > v.offsetTop + v.offsetHeight / 2;) carte.before(v);
    for (let v; (v = carte.previousElementSibling)?.matches(".idee") && haut < v.offsetTop + v.offsetHeight / 2;) carte.after(v);
    carte.style.transform = `translateY(${haut - carte.offsetTop}px)`;
    cartes().forEach((x, k) => numeroter(x.querySelector(".numero"), k + 1));
    image = requestAnimationFrame(suivre);
  };
  const finir = (garder) => {
    if (!depart) return;
    depart = null;
    if (!glisse) return;
    cancelAnimationFrame(image);
    glisse = false;
    if (garder) placer(p, i, cartes().indexOf(carte));
    c.rafraichir();
  };
  poignee.onpointerdown = (e) => {
    if (e.button || glisse) return;
    aGlisse = false; y = e.clientY;
    depart = { y, prise: y + scrollY - carte.offsetTop };
    poignee.setPointerCapture(e.pointerId);
  };
  poignee.onpointermove = (e) => {
    if (!depart) return;
    y = e.clientY;
    if (glisse || Math.abs(y - depart.y) < 6) return;
    glisse = aGlisse = true;
    carte.parentNode.classList.remove("anim");
    carte.classList.add("tenue");
    suivre();
  };
  poignee.onpointerup = () => finir(true);
  poignee.onpointercancel = () => finir(false);
  return () => aGlisse;
}
const numeroter = (b, n) => { b.firstChild.textContent = n; b.dataset.n = n; b.ariaLabel = `Numéro ${n}, changer sa place`; };

// Toucher le numéro : choisir la place dans la liste.
function fichePlace(i, p) {
  const { el } = c;
  const l = classement(p);
  c.ouvrirFeuille([
    el("h3", { textContent: `Quelle place pour « ${i.titre} » ?`, tabIndex: -1, autofocus: true }),
    el("div", { className: "liste-places" }, ...l.map((x, n) => el("button", { type: "button", className: "choix-place" + (x === i ? " on" : ""),
      onclick: () => { c.fermerFiche(); placer(p, i, n); if (x !== i) c.toast(`« ${i.titre} » est numéro ${n + 1}`); } },
      el("b", { textContent: n + 1 }), el("span", { textContent: `${x.emoji || "🎁"} ${x.titre}` })))),
    el("div", { className: "actions" }, el("button", { type: "button", textContent: "Fermer", onclick: c.fermerFiche })),
  ], () => c.fermerFiche());
}

// ---------- Affichage ----------
export function afficher(liste, animer) {
  if (glisse) return;
  const { el } = c;
  liste.classList.toggle("anim", animer);
  const p = personneOuverte();
  if (!p) { ouverte = null; return grille(liste); }

  const toutes = ideesDe(p.id);
  const aOffrir = toutes.filter((i) => !i.achete), achetees = toutes.filter((i) => i.achete);
  // Coups de cœur : les idées étoilées, avec leur numéro du classement.
  const coups = aOffrir.filter((i) => i.coupDeCoeur);
  const deLaVue = [aOffrir, coups, achetees][vue];
  const montrees = trier(deLaVue);
  const numeros = new Map(classement(p).map((i, n) => [i.id, n + 1]));
  const deplacable = vue === 0 && tri === "rang" && aOffrir.length > 1;

  const hero = el("div", { className: "hero" },
    el("span", { className: "pastille", textContent: p.emoji || "🎁", style: `background:${FONDS[hache(p.nom) % FONDS.length]}` }),
    el("h2", { textContent: p.nom }));

  const seg = el("div", { className: "filtres", style: `--pos:${vue}` },
    ...[["Idées", aOffrir.length], ["★ Coups de cœur", coups.length], ["Achetées", achetees.length]].map(([nom, n], v) =>
      el("button", { type: "button", className: v === vue ? "actif" : "", onclick: () => { vue = v; c.rafraichir(true); } },
        nom, el("span", { className: "compte", textContent: n }))));

  const barreTri = deLaVue.length ? [el("div", { className: "tri" }, el("button", { type: "button", className: "bouton-filtre", onclick: ficheFiltre },
    el("span", { textContent: "⚙︎ Trier" }), el("small", { textContent: TRIS.find(([k]) => k === tri)?.[1] })))] : [];
  const aide = deplacable ? [el("p", { className: "sous aide-classement", textContent: "Glisse un numéro pour changer l'ordre, ou touche-le pour choisir sa place." })] : [];

  const contenu = montrees.length ? montrees.map((i) => carteIdee(i, p, numeros.get(i.id), deplacable))
    : vue === 1 ? [el("p", { className: "rien", textContent: "Pas encore de coup de cœur. Touche l'étoile ☆ d'une idée pour l'ajouter ici." })]
    : [el("p", { className: "rien", textContent: (vue === 2) ? "Rien d'acheté pour l'instant." : (toutes.length ? "Tout est acheté, bravo !" : `Aucune idée pour ${p.nom}. Ajoutez-en avec le bouton +`) })];
  liste.replaceChildren(hero, seg, ...barreTri, ...aide, ...contenu);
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
    if (c.estNouveau(p) || ideesDe(p.id).some(c.estNouveau)) {
      b.classList.add("nouvelle");
      b.append(el("span", { className: "nouveau", textContent: "nouveau" }));
    }
    return b;
  });
  cartes.push(el("button", { type: "button", className: "carte personne ajout", textContent: "+ Nouvelle personne", onclick: () => fichePersonne() }));
  liste.replaceChildren(el("div", { className: "grille" }, ...cartes));
}

// Fiche « Trier » des cadeaux.
function ficheFiltre() {
  const { el } = c;
  const corps = el("div", { className: "corps-filtre" });
  const dessiner = () => {
    const puce = (texte, on, faire) => el("button", { type: "button", textContent: texte, className: on ? "on" : "", ariaPressed: String(on),
      onclick: () => { faire(); localStorage.setItem("nous2-ordre-cadeaux", tri); dessiner(); c.rafraichir(); } });
    corps.replaceChildren(
      el("div", { className: "groupe" }, "Trier par", el("div", { className: "puces" }, ...TRIS.map(([k, nom]) => puce(nom, k === tri, () => { tri = k; })))));
  };
  dessiner();
  c.ouvrirFeuille([el("h3", { textContent: "Trier", tabIndex: -1, autofocus: true }), corps,
    el("div", { className: "actions" }, el("button", { className: "principal", textContent: "Voir" }))], () => { c.fermerFiche(); c.rafraichir(true); });
}

// n : son numéro dans le classement (aucun pour une idée achetée).
function carteIdee(i, p, n, deplacable) {
  const { el } = c;
  const carte = el("div", { className: "carte idee" + (i.achete ? " achetee" : ""), role: "button", tabIndex: 0, onclick: () => ficheIdee(i) },
    n ? el("button", { type: "button", className: "numero" + (deplacable ? " glissable" : "") }, el("b"), deplacable ? el("i", { ariaHidden: "true" }) : null)
      : el("span", { className: "emoji", textContent: i.emoji || "🎁" }),
    el("b", { textContent: (n ? (i.emoji || "🎁") + " " : "") + i.titre }),
    el("span", { className: "coin" }, el("span", { className: "prix", textContent: euros(i.prix) || (i.budget ? BUDGETS[i.budget - 1] : "") }),
      // Étoile « coup de cœur » à cocher / décocher.
      el("button", { type: "button", className: "etoile-cdc" + (i.coupDeCoeur ? " on" : ""), ariaLabel: i.coupDeCoeur ? "Retirer des coups de cœur" : "Ajouter aux coups de cœur",
        ariaPressed: String(!!i.coupDeCoeur), textContent: i.coupDeCoeur ? "★" : "☆",
        onclick: (e) => { e.stopPropagation(); c.ecrire(store.modifier("idees", i.id, { coupDeCoeur: !i.coupDeCoeur })); if (!i.coupDeCoeur) c.toast("Ajouté aux coups de cœur ★"); } })));
  if (n) {
    const b = carte.querySelector(".numero");
    numeroter(b, n);
    const vientDeGlisser = deplacable ? rendreGlissable(b, carte, i, p) : () => false;
    b.onclick = (e) => { e.stopPropagation(); if (!vientDeGlisser()) fichePlace(i, p); };
  }
  const meta = el("div", { className: "meta" }, c.avatar(i.auteur));
  if (i.lieu) meta.append(el("span", { textContent: "📍 " + i.lieu }));
  if (i.taille) meta.append(el("span", { textContent: i.taille }));
  if (i.lien && /^https?:\/\//i.test(i.lien)) {
    meta.append(el("a", { href: i.lien, target: "_blank", rel: "noopener", className: "lien", textContent: "🔗 lien", onclick: (e) => e.stopPropagation() }));
  }
  if (i.envie) meta.append(el("span", { className: "coeurs", textContent: "♥".repeat(i.envie) }));
  if (i.secret) meta.append(el("span", { className: "tag secret", textContent: "🔒 secret" }));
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
  const contenu = [
    el("h3", { textContent: p ? "Modifier " + p.nom : "Nouvelle personne", tabIndex: -1, autofocus: !!p }),
    el("div", { className: "tete-emoji" }, saisie, el("label", { style: "flex:1" }, "Prénom", nom)),
    el("div", { className: "groupe" }, "Une petite icône", rangee), // div et pas label : bug iPhone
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
    const v = { nom: nom.value.trim(), emoji: saisie.value.trim() || "🎁" };
    if (!v.nom) return c.toast("Il faut un prénom.");
    if (p) c.ecrire(store.modifier("personnes", p.id, v));
    else c.ecrire(store.creer("personnes", { ...v, cree: Date.now(), auteur: c.moi().uid }));
    c.fermerFiche();
  });
}

export function ficheIdee(i, pers) {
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
  const [note, lNote] = champ("note", "Note", { multi: true, maxLength: 5000 });
  note.rows = 4;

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

  // Photos (15 au plus) : réduites sur le téléphone puis gardées dans la fiche de l'idée.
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
    el("div", { className: "groupe" }, "Budget", budgets),
    el("div", { className: "deux-col" }, lPrix, lLieu),
    lLien,
    blocPhotos,
    lTaille,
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
      prix: euros(prix.value), lieu: lieu.value.trim(), lien: lien.value.trim(), taille: taille.value.trim(),
      note: note.value.trim(),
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

// Réduit une photo (JPEG) pour que la fiche reste légère (~1 Mo au plus).
// source : un fichier, ou une photo déjà gardée (qu'on réduit encore quand il y en a beaucoup).
export async function compresser(source, max = 250000) {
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
