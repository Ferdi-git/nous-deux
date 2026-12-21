import * as store from "./store.js";
import * as cadeaux from "./cadeaux.js";
import * as tmdb from "./tmdb.js";
import * as rawg from "./rawg.js";
import * as lieux from "./lieux.js";
import * as coeur from "./coeur.js";
import * as repas from "./repas.js";
import * as sorties from "./sorties.js";
import * as menage from "./menage.js";
import * as noter from "./noter.js";

// Petits dessins (icônes des onglets et des rubriques vides). Ce sont des textes fixes, écrits ici.
const ICONES = {
  notes: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h9l4 4v14H6z M9 12h7M9 16h5"/></svg>',
  restos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M7 3v8a2 2 0 0 0 4 0V3M9 11v10M16 3c-2 2-2 7 0 9v9"/></svg>',
  films: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3" y="6" width="18" height="13" rx="3"/><path d="M10 9.5v6l5-3z" fill="currentColor"/></svg>',
  cadeaux: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="8" width="18" height="13" rx="2"/><path d="M3 12h18M12 8v13M12 8c-1.5-4-6-4-6-1.5S10 8 12 8c2 0 6 1 6-1.5S13.5 4 12 8"/></svg>',
  menage: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 3l-7.5 8.5M9 9.5l5.5 5L12 21H4c2-2 2.5-4 2.5-6.5z M8 21l1.5-3"/></svg>',
  envies: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.5 12l2.5 2.5 4.5-5"/></svg>',
};
const COCHE = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg>';
const POUBELLE = '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#d6456f" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>';
const DESSIN_CADEAU = '<svg viewBox="0 0 140 120"><ellipse cx="70" cy="110" rx="48" ry="7" fill="#d6456f22"/><rect x="30" y="50" width="80" height="56" rx="8" fill="var(--carte)" stroke="#f3c9d4" stroke-width="3"/><rect x="24" y="38" width="92" height="16" rx="5" fill="var(--haut)" stroke="#f3c9d4" stroke-width="3"/><path d="M70 38v68" stroke="#d6456f" stroke-width="6"/><path d="M70 38c-6-16-26-16-24-5s18 5 24 5c6 0 22 6 24-5s-18-11-24 5" fill="none" stroke="#d6456f" stroke-width="4"/><text x="104" y="30" font-size="18" fill="#ff8a65">♥</text></svg>';
// Icônes proposées pour les restos : des plats, puis des drapeaux de cuisines.
const ICONES_RESTOS = [..."🍕🍝🍣🍱🍙🍜🍛🥟🥡🍤🌮🌯🫔🍔🍟🌭🥙🧆🥗🥘🍲🫕🥩🍗🍖🦞🦪🐟🥐🥞🧇🍳🥯🧀🥖🍰🧁🍦🍩🍫☕🧋🍷🍺🍸🥂🌱"]
  .concat(["🇫🇷", "🇮🇹", "🇯🇵", "🇨🇳", "🇰🇷", "🇻🇳", "🇹🇭", "🇮🇳", "🇱🇧", "🇹🇷", "🇬🇷", "🇪🇸", "🇵🇹", "🇲🇽", "🇺🇸", "🇧🇷", "🇵🇪", "🇲🇦", "🇩🇿", "🇹🇳", "🇪🇹", "🇸🇳", "🇬🇧", "🇩🇪", "🇧🇪", "🇮🇱", "🇮🇷", "🇺🇦"]);
const sol = '<ellipse cx="70" cy="110" rx="48" ry="7" fill="#d6456f22"/>';
const DESSINS = {
  notes: `<svg viewBox="0 0 140 120">${sol}<rect x="34" y="18" width="72" height="84" rx="10" fill="var(--postit2)" stroke="#f5c96b" stroke-width="3" transform="rotate(-6 70 60)"/><path d="M50 46h40M50 60h40M50 74h24" stroke="#e0b44f" stroke-width="4" stroke-linecap="round" transform="rotate(-6 70 60)"/><text x="104" y="26" font-size="20" fill="#ff8a65">♥</text></svg>`,
  restos: `<svg viewBox="0 0 140 120">${sol}<circle cx="70" cy="66" r="38" fill="var(--carte)" stroke="#f3c9d4" stroke-width="3"/><circle cx="70" cy="66" r="24" fill="none" stroke="#f3c9d4" stroke-width="2"/><path d="M20 30v22a6 6 0 0 0 12 0V30M26 58v44M114 30c-7 7-7 24 0 30v42" stroke="#d6456f" stroke-width="4" stroke-linecap="round" fill="none"/><text x="62" y="74" font-size="20" fill="#ff8a65">♥</text></svg>`,
  films: `<svg viewBox="0 0 140 120">${sol}<rect x="26" y="38" width="88" height="64" rx="12" fill="var(--carte)" stroke="#f3c9d4" stroke-width="3"/><path d="M60 56v28l24-14z" fill="#d6456f"/><path d="M38 38l14-18M66 38l14-18M94 38l10-13" stroke="#f3c9d4" stroke-width="3" stroke-linecap="round"/><text x="108" y="28" font-size="20" fill="#ff8a65">♥</text></svg>`,
  jeux: `<svg viewBox="0 0 140 120">${sol}<path d="M40 50h60a20 20 0 0 1 20 22l-3 14a10 10 0 0 1-17 5l-10-11H50L40 91a10 10 0 0 1-17-5l-3-14a20 20 0 0 1 20-22z" fill="var(--carte)" stroke="#f3c9d4" stroke-width="3" stroke-linejoin="round"/><path d="M44 66v12M38 72h12" stroke="#d6456f" stroke-width="4" stroke-linecap="round"/><circle cx="92" cy="66" r="4" fill="#d6456f"/><circle cx="100" cy="76" r="4" fill="#ff8a65"/><text x="104" y="38" font-size="20" fill="#ff8a65">♥</text></svg>`,
  envies: `<svg viewBox="0 0 140 120">${sol}<path d="M70 14l12 26 28 3-21 19 6 28-25-14-25 14 6-28-21-19 28-3z" fill="#ffd9a8" stroke="#f5a524" stroke-width="3" stroke-linejoin="round"/><text x="62" y="68" font-size="20" fill="#d6456f">♥</text></svg>`,
};

// Pour ajouter une rubrique (séries, voyages…) : une entrée ici + son nom dans firestore.rules.
const RUBRIQUES = {
  notes:  { nom: "Notes", titre: "Nos notes", champs: [["titre", "Titre"], ["texte", "Texte", "textarea"]],
            nouveau: "Nouvelle note", vide: ["Pas encore de note", "Codes, idées cadeaux, listes de courses… tout ce qu'on veut garder à deux.", "Écrire une note"] },
  restos: { nom: "Restos", titre: "Nos restos", notes: true, filtres: ["À tester", "Testés"], champs: [["titre", "Nom du resto"], ["details", "Lieu"], ["commentaire", "Commentaire", "textarea"]],
            nouveau: "Nouveau resto", vide: ["Aucun resto pour l'instant", "Ajoutez le prochain resto à tester, et notez-le chacun après.", "Ajouter un resto"] },
  // Plats maison : comme les restos (notes, icône), avec une liste d'ingrédients. « Cette semaine » = ce qu'on cuisine,
  // et la liste de courses rassemble leurs ingrédients.
  plats:  { nom: "Plats maison", titre: "Nos plats maison", notes: true, dessin: "restos", filtres: ["Semaine", "Les autres"], premier: (i) => !!i.semaine,
            rienPremier: "Aucun plat prévu cette semaine. Touche « Cette semaine ? » sur un plat.",
            champs: [["titre", "Nom du plat"], ["ingredients", "Ingrédients (un par ligne)", "textarea"], ["commentaire", "Commentaire", "textarea"]],
            nouveau: "Nouveau plat", vide: ["Aucun plat pour l'instant", "Ajoutez les plats que vous cuisinez, choisissez ceux de la semaine, et la liste de courses se fait toute seule.", "Ajouter un plat"] },
  // Sorties : calendrier des jours où l'on mange dehors, avec une limite par mois. Tout son code est dans sorties.js.
  sorties: { nom: "Sorties", titre: "Nos sorties", page: sorties },
  // Films, Séries et Jeux partagent l'onglet « Écrans ». Films et séries sont dans la même collection "films".
  films:  { nom: "Films", titre: "Nos films", col: "films", garde: (i) => !estSerie(i) && !estAnim(i), notes: true, aVu: true, tmdb: true, filtres: ["À voir", "Vus"],
            champs: [["titre", "Titre du film"], ["details", "Année, plateforme, ciné…"], ["commentaire", "Commentaire", "textarea"]],
            nouveau: "Nouveau film", vide: ["Aucun film pour l'instant", "Ajoutez le prochain film à voir ensemble, et notez-le après.", "Ajouter un film"] },
  // Films d'animation : rangés à part. Genre « Animation » de TMDB, ou ajoutés depuis cet onglet.
  anim:   { nom: "Animation", titre: "Nos films d'animation", col: "films", garde: estAnim, notes: true, aVu: true, tmdb: true, filtres: ["À voir", "Vus"], dessin: "films",
            champs: [["titre", "Titre du film"], ["details", "Année, plateforme, ciné…"], ["commentaire", "Commentaire", "textarea"]],
            nouveau: "Nouveau film d'animation", vide: ["Aucun film d'animation", "Les films d'animation (Pixar, Ghibli…) se rangent ici tout seuls.", "Ajouter un film"] },
  series: { nom: "Séries", titre: "Nos séries", col: "films", garde: estSerie, notes: true, aVu: true, tmdb: true, filtres: ["À voir", "Vues"], dessin: "films",
            champs: [["titre", "Titre de la série"], ["details", "Année, plateforme…"], ["commentaire", "Commentaire", "textarea"]],
            nouveau: "Nouvelle série", vide: ["Aucune série pour l'instant", "Ajoutez la prochaine série à regarder ensemble, et notez-la après.", "Ajouter une série"] },
  jeux:   { nom: "Jeux", titre: "Nos jeux", notes: true, aVu: true, filtres: ["À jouer", "Joués"],
            champs: [["titre", "Nom du jeu"], ["details", "Plateforme (PC, Switch, PS5…)"], ["commentaire", "Commentaire", "textarea"]],
            nouveau: "Nouveau jeu", vide: ["Aucun jeu pour l'instant", "Notez les jeux auxquels vous voulez jouer : en solo, en coop ou à plusieurs.", "Ajouter un jeu"] },
  // Cadeaux : rubrique spéciale, tout son code est dans cadeaux.js.
  cadeaux: { nom: "Cadeaux", titre: "Nos cadeaux", special: true },
  // Ménage : qui a fait quoi, pour répartir équitablement. Tout son code est dans menage.js.
  menage: { nom: "Ménage", titre: "Le ménage", page: menage },
  // Idées pour améliorer l'app : comme les notes (titre + texte). Collection "suggestions",
  // lisible par Claude sans compte (voir firestore.rules) : il suffit de lui demander « quoi de neuf dans les idées ».
  appli:  { nom: "💡 Idées", titre: "Idées pour l'app", col: "suggestions", champs: [["titre", "Titre"], ["texte", "Explique ton idée", "textarea"]],
            nouveau: "Nouvelle idée pour l'app", vide: ["Aucune idée pour l'app", "Notez ici ce que vous voulez changer ou ajouter dans l'app. Claude les lit directement.", "Écrire une idée"] },
  envies: { nom: "À faire", titre: "À faire", coche: true, champs: [["titre", "On veut…"]],
            nouveau: "Nouvelle envie", vide: ["La liste est vide", "Patinoire, week-end, recette à tester… notez tout ce que vous voulez faire ensemble.", "Ajouter une envie"] },
};

const $ = (s) => document.querySelector(s);
let moi = null;          // utilisateur connecté
let onglet = "notes";     // l'app s'ouvre sur le Carnet
let donnees = {};        // { rubrique: [éléments] }
let membres = {};
let themes = {};          // { uid: thème choisi }
const monTheme = () => themes[moi?.uid] || localStorage.getItem("nous2-mon-theme") || "rose";        // { uid: prénom }
let ecoutes = [];        // fonctions de désabonnement
// Onglets qui regroupent plusieurs rubriques (interrupteur en haut).
const GROUPES = { notes: { nom: "Carnet", titre: "Notre carnet", rubs: ["notes", "appli", "envies"] },
                  restos: { nom: "Repas", titre: "Nos repas", rubs: ["restos", "plats", "sorties"] },
                  films: { nom: "Écrans", rubs: ["films", "anim", "series", "jeux"] } };
const groupeDe = (cle) => Object.keys(GROUPES).find((g) => GROUPES[g].rubs.includes(cle)) || null;
let dernier = { notes: "notes", restos: "restos", films: "films" };   // dernière rubrique ouverte dans chaque groupe
let tagChoisi = {};      // { rubrique: tag ou mode sélectionné au-dessus de la liste }
// Série ou film ? Champ "serie" ; pour les anciens : type TMDB ou « Série » dans les détails.
function estAnim(i) { return !estSerie(i) && (i.animation ?? (i.genres || []).includes("Animation")); }
function estSerie(i) { return i.serie ?? (i.tmdbType === "tv" || /s[ée]rie/i.test(i.details || "")); }
const colDe = (cle) => RUBRIQUES[cle]?.col || cle;
const itemsDe = (cle) => { const r = RUBRIQUES[cle]; const l = donnees[colDe(cle)] || []; return r?.garde ? l.filter(r.garde) : l; };
// Jeux : façon de jouer + avec qui.
const MODES = { solo: "🧍 Solo", coop: "🤝 Coop", multi: "🎉 À plusieurs" };
const ICONES_JEUX = ["🎮", "🕹️", "👾", "🧩", "♟️", "🎲", "🃏", "🏎️", "⚽", "🏀", "🧟", "🐉", "🗡️", "🏰", "🚀", "🔫", "🧙", "🐾", "🌍", "🎵", "🏝️", "👻", "🧠", "🎯", "⛏️", "🐔"];
// Tri des listes notées, gardé sur le téléphone : "note", "az" ou "date".
const TRIS = [["note", "★ Note"], ["az", "A → Z"], ["date", "Récents"]];
const triDe = (cle) => localStorage.getItem("nous2-tri-" + cle) || "note";
let pasNote = {};        // { rubrique: true } = seulement ce que je n'ai pas encore noté
let genreChoisi = {};    // { rubrique: "Thriller" } (films, séries)
// Ma note sur une carte : l'envie avant de l'avoir vu, la note après.
const maNote = (r, i) => ((r.aVu && !estVu(i) ? i.envie : i.ratings) || {})[moi.uid] || 0;
let recherche = {};      // { rubrique: texte de la barre de recherche }
let sagasOuvertes = new Set();
// Catégories des restos (= cuisines du vote) : liste partagée dans reglages/categories.
// Tant que personne ne l'a modifiée, ce sont les catégories Uber Eats par défaut. Les tags utilisés s'y ajoutent toujours.
let listeCategories = null;
const categories = () => [...new Set([...(listeCategories || repas.CUISINES), ...tousLesTags()])].sort((a, b) => a.localeCompare(b, "fr"));
const sauverCategories = (l) => ecrire(store.ecrireDoc("reglages", "categories", { liste: [...new Set(l)] }));

function gererCategories() {
  const liste = el("div", { className: "liste-categories" });
  const nb = (t) => (donnees.restos || []).filter((r) => (r.tags || []).includes(t)).length;
  const renommer = (ancien, nouveau) => {
    nouveau = nouveau.trim().toLowerCase();
    if (!nouveau || nouveau === ancien) return dessiner();
    sauverCategories(categories().map((t) => (t === ancien ? nouveau : t)));
    for (const r of donnees.restos || []) if ((r.tags || []).includes(ancien))
      ecrire(store.modifier("restos", r.id, { tags: [...new Set(r.tags.map((t) => (t === ancien ? nouveau : t)))] }));
    if (tagChoisi.restos === ancien) tagChoisi.restos = nouveau;
    toast(`« ${ancien} » devient « ${nouveau} »`);
  };
  const supprimer = async (t) => {
    const n = nb(t);
    const ok = await demander({ titre: `Supprimer « ${t} » ?`, texte: n ? `Elle sera retirée de ${n} resto${n > 1 ? "s" : ""}, et du vote « on mange quoi ».` : "Elle disparaîtra aussi du vote « on mange quoi ».", oui: "Supprimer", non: "Garder" });
    if (!ok) return;
    sauverCategories(categories().filter((x) => x !== t));
    for (const r of donnees.restos || []) if ((r.tags || []).includes(t)) ecrire(store.modifier("restos", r.id, { tags: r.tags.filter((x) => x !== t) }));
  };
  const dessiner = () => {
    if (!liste.isConnected && liste.childElementCount) return;
    if (liste.contains(document.activeElement)) return;   // on ne coupe pas une saisie en cours
    liste.replaceChildren(...categories().map((t) => {
      const champ = el("input", { value: t, maxLength: 24, enterKeyHint: "done", ariaLabel: "Nom de la catégorie " + t });
      champ.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); champ.blur(); } });
      champ.addEventListener("change", () => renommer(t, champ.value));
      const n = nb(t);
      return el("div", { className: "ligne-categorie" }, champ,
        el("span", { className: "sous", textContent: n ? `${n} resto${n > 1 ? "s" : ""}` : "" }),
        el("button", { type: "button", className: "retirer-cat", ariaLabel: "Supprimer " + t, textContent: "✕", onclick: () => supprimer(t) }));
    }));
  };
  const nouvelle = el("input", { placeholder: "Nouvelle catégorie (ex. 🥟 raviolis)", maxLength: 24, enterKeyHint: "done" });
  const ajouter = () => {
    const t = nouvelle.value.trim().toLowerCase();
    if (!t) return;
    if (categories().includes(t)) return toast("Cette catégorie existe déjà.");
    sauverCategories([...categories(), t]);
    nouvelle.value = "";
  };
  nouvelle.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); ajouter(); } });
  ouvrirFeuille([
    el("h3", { textContent: "Catégories", tabIndex: -1, autofocus: true }),
    el("p", { className: "sous", textContent: "Ce sont les tags des restos et les cuisines du vote « Ce soir, on mange quoi ? ». Touche un nom pour le modifier." }),
    el("div", { className: "ajout-tag" }, nouvelle, el("button", { type: "button", textContent: "Ajouter", onclick: ajouter })),
    liste,
    el("button", { type: "button", className: "principal", textContent: "Terminé", onclick: fermerFiche }),
  ], () => {});
  dessiner();
  redessinerCategories = dessiner;
}
let redessinerCategories = null;

// Tous les tags déjà utilisés dans les restos, du plus courant au plus rare.
function tousLesTags() {
  const n = new Map();
  for (const r of donnees.restos || []) for (const t of r.tags || []) n.set(t, (n.get(t) || 0) + 1);
  return [...n.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "fr")).map(([t]) => t);
}
let filtre = {};         // { rubrique: 0 = Tous, 1 = À voir / À tester, 2 = Vus / Testés }
// Vu / testé = au moins un de vous deux a mis une note.
// Films : la case « Vu » décide. Anciens films sans case, et restos : vu = au moins une note.
const estVu = (item) => item.vu ?? Object.values(item.ratings || {}).some(Boolean);
const moyenne = (l) => Math.round((l.reduce((a, b) => a + b, 0) / l.length) * 2) / 2;

// « Nouveau » : ce que l'autre a ajouté depuis ta dernière visite de la rubrique.
// La date de dernière visite est gardée sur le téléphone (une par rubrique).
let derniereVisite = {};
const cleVisite = (col) => `nous2-vu-${moi.uid}-${col}`;
function chargerVisites() {
  derniereVisite = {};
  for (const col of Object.keys(RUBRIQUES)) {
    let v = Number(localStorage.getItem(cleVisite(col)));
    if (!v) { v = Date.now(); localStorage.setItem(cleVisite(col), v); } // premier lancement : rien de « nouveau »
    derniereVisite[col] = v;
  }
}
function marquerVu(col) {
  if (!moi) return;
  derniereVisite[col] = Date.now();
  localStorage.setItem(cleVisite(col), derniereVisite[col]);
}
const estNouveau = (col, item) => item.auteur && item.auteur !== moi.uid && item.cree > derniereVisite[col];

// Crée un élément. Le texte passe par textContent : rien n'est interprété comme du HTML.
function el(tag, attrs = {}, ...enfants) {
  const n = Object.assign(document.createElement(tag), attrs);
  n.append(...enfants.filter((e) => e !== null && e !== undefined));
  return n;
}
// Pour les dessins fixes ci-dessus uniquement (jamais pour un texte tapé par vous).
const dessin = (svg, attrs = {}) => Object.assign(el("span", attrs), { innerHTML: svg });

// action (facultatif) : ce qui se passe quand on touche le message.
function toast(message, action) {
  const t = $("#toast");
  t.textContent = message + (action ? "  ›" : "");
  t.classList.toggle("cliquable", !!action);
  t.onclick = action ? () => { t.hidden = true; action(); } : null;
  t.hidden = false;
  clearTimeout(toast.minuteur);
  toast.minuteur = setTimeout(() => (t.hidden = true), 4000);
}

// Pas de "await" sur les écritures : hors ligne, la promesse n'aboutit qu'au retour du réseau.
const ecrire = (promesse) => promesse.catch((e) => toast("Échec de l'enregistrement : " + (e.code || e.message)));

const prenom = (uid) => membres[uid] || (uid === moi.uid ? "Moi" : "L'autre");
const initiale = (uid) => prenom(uid).charAt(0).toUpperCase();
// Une couleur fixe par personne : bleu pour l'un, rose pour l'autre.
function couleur(uid) {
  const tous = [...new Set([moi.uid, ...Object.keys(membres)])].sort();
  return ["#5b7cfa", "#d6456f", "#2f9e6b"][Math.max(0, tous.indexOf(uid)) % 3];
}
// Remplit un rond avec la photo de profil (entourée de la couleur de la personne), ou son initiale sans photo.
let photos = {};         // { uid: photo de profil, "data:image/jpeg…" }
const estPhoto = (p) => typeof p === "string" && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p);
function visage(rond, uid, photo = photos[uid]) {
  rond.textContent = photo ? "" : initiale(uid);
  rond.style.background = photo ? `url("${photo}") center / cover` : couleur(uid);
  rond.style.outline = photo ? `2px solid ${couleur(uid)}` : "";
  return rond;
}
const avatar = (uid) => visage(el("i", { className: "avatar", title: prenom(uid) }), uid);
// Photo de profil : le carré du milieu, réduit à 192 px (quelques Ko), gardé dans la fiche du membre.
function photoCarree(fichier) {
  return new Promise((ok, rate) => {
    const url = URL.createObjectURL(fichier);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const cote = Math.min(img.naturalWidth, img.naturalHeight), T = 192;
      if (!cote) return rate(new Error("image vide"));
      const canvas = Object.assign(document.createElement("canvas"), { width: T, height: T });
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, T, T);
      ctx.drawImage(img, (img.naturalWidth - cote) / 2, (img.naturalHeight - cote) / 2, cote, cote, 0, 0, T, T);
      ok(canvas.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = () => { URL.revokeObjectURL(url); rate(new Error("image illisible")); };
    img.src = url;
  });
}

// Une couleur de vignette qui dépend du titre (toujours la même pour un même titre).
const TEINTES = [["#ff9a8b", "#d6456f"], ["#f6c26b", "#c2410c"], ["#9bb5ff", "#5b7cfa"], ["#8fd3a8", "#2f9e6b"], ["#c8b6ff", "#7950f2"], ["#ffb38a", "#e8590c"]];
const hache = (t) => [...t].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

function etoiles(n) {
  const s = el("span", { className: "etoiles", ariaLabel: n + " sur 5" }, "★".repeat(n));
  if (n < 5) s.append(el("em", { textContent: "★".repeat(5 - n) }));
  return s;
}

function dateCourte(ms) {
  if (!ms) return "";
  const jours = Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(ms).setHours(0, 0, 0, 0)) / 864e5);
  if (jours <= 0) return "aujourd'hui";
  if (jours === 1) return "hier";
  if (jours < 7) return new Date(ms).toLocaleDateString("fr-FR", { weekday: "long" });
  return new Date(ms).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}

// Petits cœurs qui s'envolent depuis un élément.
function coeurs(depuis) {
  const r = depuis.getBoundingClientRect();
  for (let i = 0; i < 5; i++) {
    const c = el("i", { className: "coeur", textContent: "♥" });
    c.style.cssText = `left:${r.left + r.width / 2 - 6}px;top:${r.top}px;--x:${(i - 2) * 14}px;animation-delay:${i * 60}ms`;
    document.body.append(c);
    setTimeout(() => c.remove(), 1400);
  }
}

function carte(col, item, index) {
  const c = carteSansBadge(col, item, index);
  if (estNouveau(col, item)) {
    c.classList.add("nouvelle");
    c.append(el("span", { className: "nouveau", textContent: "nouveau" }));
  }
  return c;
}

function carteSansBadge(col, item, index) {
  const r = RUBRIQUES[col];
  const ouvrir = () => ouvrirFiche(col, item);

  if (r.coche) {
    const caseACocher = el("button", { type: "button", className: "case", ariaLabel: item.fait ? "Marquer à faire" : "Marquer fait" });
    caseACocher.innerHTML = COCHE;
    caseACocher.onclick = () => {
      if (!item.fait) { coeurs(caseACocher); caseACocher.classList.add("pop"); }
      ecrire(store.modifier(colDe(col), item.id, { fait: !item.fait }));
    };
    return el("div", { className: "carte ligne" + (item.fait ? " fait" : "") },
      caseACocher, el("button", { type: "button", className: "titre", textContent: item.titre, onclick: ouvrir }));
  }

  if (!r.notes) { // Notes : post-it de couleur
    const c = el("button", { type: "button", className: "carte postit", onclick: ouvrir, style: `background:var(--postit${(index % 4) + 1})` },
      item.titre ? el("h2", { textContent: item.titre }) : "");
    if (item.texte) c.append(el("div", { className: "sous apercu", textContent: item.texte }));
    const par = el("div", { className: "par" });
    if (item.auteur) par.append(avatar(item.auteur), prenom(item.auteur) + " · ");
    par.append(dateCourte(item.cree));
    c.append(par);
    return c;
  }

  // Films et restos
  const [c1, c2] = TEINTES[hache(item.titre) % TEINTES.length];
  // Film pas encore vu : les étoiles disent l'envie de le voir. Sinon : la note.
  const enAttente = r.aVu && !estVu(item);
  const notes = (enAttente ? item.envie : item.ratings) || {};
  const valeurs = Object.values(notes).filter(Boolean);
  let badge = null;
  if (enAttente) {
    if (valeurs.length) badge = el("span", { className: "badge envie", textContent: "envie " + moyenne(valeurs).toLocaleString("fr-FR") + " ★" });
  } else if (!notes[moi.uid] && valeurs.length) badge = el("span", { className: "badge toi", textContent: "à toi !" });
  else if (valeurs.length) badge = el("span", { className: "badge", textContent: moyenne(valeurs).toLocaleString("fr-FR") + " ★" });
  const c = el("div", { className: "carte notee" + (enAttente ? " a-voir" : "") + (col === "restos" || col === "plats" ? "" : " grande-vignette"), role: "button", tabIndex: 0, onclick: ouvrir },
    item.poster
      ? el("img", { className: "vignette", src: item.poster, alt: "Agrandir l'affiche", loading: "lazy",
          onclick: (e) => { e.stopPropagation(); agrandir(item); } })
      : item.emoji
      ? el("span", { className: "vignette icone-resto", textContent: item.emoji })
      : el("span", { className: "vignette", textContent: item.titre.charAt(0).toUpperCase(), style: `background:linear-gradient(160deg,${c1},${c2})` }),
    el("h2", { textContent: item.titre }),
    badge || el("span"),
    el("div", { className: "sous", textContent: col === "plats" ? lignesIngredients(item).join(", ") || item.commentaire || "" : item.details || item.commentaire || "" }));
  const ligne = el("div", { className: "notes" });
  const uids = new Set([moi.uid, ...Object.keys(membres), ...Object.keys(notes)]);
  for (const uid of uids) {
    ligne.append(el("span", {}, avatar(uid), notes[uid] ? etoiles(notes[uid]) : el("span", { className: "sous", textContent: enAttente ? "pas d'envie notée" : "pas encore noté" })));
  }
  c.append(ligne);
  const etiq = [...(item.tags || []), ...(r.tmdb ? item.genres || [] : [])];
  if (col === "jeux") {
    if (MODES[item.mode]) etiq.push(MODES[item.mode]);
    if (item.avec?.length) etiq.push("avec " + item.avec.join(", "));
  }
  if (etiq.length) c.append(el("div", { className: "etiquettes" }, ...etiq.map((t) => el("span", { textContent: t }))));
  if (col === "plats") {
    // Case « Cette semaine » : le plat part dans la liste de courses.
    const sem = el("button", { type: "button", className: "case-vu" + (item.semaine ? " on" : ""), ariaPressed: String(!!item.semaine),
      ariaLabel: item.semaine ? "Retirer de cette semaine" : "Cuisiner cette semaine" }, dessin(COCHE), el("span", { textContent: "Cette semaine ?" }));
    sem.onclick = (e) => {
      e.stopPropagation();
      if (!item.semaine) coeurs(sem);
      ecrire(store.modifier("plats", item.id, { semaine: !item.semaine }));
    };
    c.append(sem);
  }
  if (enAttente) {
    // Case « Vu » : un toucher et le film passe dans « Vus ».
    const jeu = col === "jeux";
    const vu = el("button", { type: "button", className: "case-vu", ariaLabel: jeu ? "Marquer comme joué" : "Marquer comme vu" }, dessin(COCHE), el("span", { textContent: jeu ? "Joué ?" : "Vu ?" }));
    vu.onclick = (e) => {
      e.stopPropagation();
      coeurs(vu);
      ecrire(store.modifier(colDe(col), item.id, { vu: true }));
      toast((jeu ? "Joué" : "Vu") + " ! Touche la carte pour lui mettre ta note.");
    };
    c.append(vu);
  }
  return c;
}

// Fiche « Filtre » : trier par…, seulement ce que je n'ai pas noté, genre.
function ficheFiltre(cle, items) {
  const r = RUBRIQUES[cle];
  const corps = el("div", { className: "corps-filtre" });
  const dessiner = () => {
    const tri = triDe(cle);
    const genres = r.tmdb ? [...new Set(items.flatMap((i) => i.genres || []))].sort((a, b) => a.localeCompare(b, "fr")) : [];
    const puce = (texte, on, faire) => el("button", { type: "button", textContent: texte, className: on ? "on" : "", ariaPressed: String(on), onclick: () => { faire(); dessiner(); afficher(); } });
    corps.replaceChildren(
      el("div", { className: "groupe" }, "Trier par", el("div", { className: "puces" }, ...TRIS.map(([c, nom]) => puce(nom, c === tri, () => localStorage.setItem("nous2-tri-" + cle, c))))),
      el("div", { className: "groupe" }, "Afficher", el("div", { className: "puces" },
        puce("Tout", !pasNote[cle], () => { pasNote[cle] = false; }),
        puce("Pas encore noté par moi", !!pasNote[cle], () => { pasNote[cle] = true; }))),
      ...(genres.length ? [el("div", { className: "groupe" }, "Genre", el("div", { className: "puces genres" },
        puce("Tous", !genreChoisi[cle], () => { genreChoisi[cle] = null; }),
        ...genres.map((g) => puce(g, genreChoisi[cle] === g, () => { genreChoisi[cle] = genreChoisi[cle] === g ? null : g; }))))] : []));
  };
  dessiner();
  ouvrirFeuille([el("h3", { textContent: "Filtre", tabIndex: -1, autofocus: true }), corps,
    el("div", { className: "actions" },
      el("button", { type: "button", textContent: "Tout remettre", onclick: () => { localStorage.removeItem("nous2-tri-" + cle); pasNote[cle] = false; genreChoisi[cle] = null; dessiner(); afficher(); } }),
      el("button", { className: "principal", textContent: "Voir" }))], () => { fermerFiche(); afficher(true); });
}

// ---------- Liste de courses (plats maison) ----------
// Les ingrédients des plats « Cette semaine », réunis : un même ingrédient dans deux plats n'apparaît qu'une fois.
// Ce qui est coché (acheté) et les articles ajoutés à la main sont partagés : reglages/courses.
let courses = { coches: [], extra: [] };
const lignesIngredients = (p) => (p.ingredients || "").split("\n").map((l) => l.replace(/^[\s•*-]+/, "").trim()).filter(Boolean);
function articlesCourses() {
  const vus = new Map();
  for (const p of (donnees.plats || []).filter((i) => i.semaine).sort((a, b) => a.titre.localeCompare(b.titre, "fr")))
    for (const l of lignesIngredients(p)) {
      const cle = simplifier(l);
      if (!vus.has(cle)) vus.set(cle, { cle, texte: l, plats: [] });
      if (!vus.get(cle).plats.includes(p.titre)) vus.get(cle).plats.push(p.titre);
    }
  for (const t of courses.extra) { const cle = simplifier(t); if (!vus.has(cle)) vus.set(cle, { cle, texte: t, plats: [], extra: true }); }
  return [...vus.values()];
}
const sauverCourses = (champs) => ecrire(store.ecrireDoc("reglages", "courses", { ...courses, ...champs }));
let redessinerCourses = null;
function ouvrirCourses() {
  const corps = el("div", { className: "courses" });
  const nouveau = el("input", { placeholder: "Autre chose à acheter (ex. lessive)", maxLength: 60, enterKeyHint: "done" });
  const ajouter = () => {
    const t = nouveau.value.trim();
    nouveau.value = "";
    if (t && !articlesCourses().some((a) => a.cle === simplifier(t))) sauverCourses({ extra: [...courses.extra, t] });
  };
  nouveau.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); ajouter(); } });
  const dessiner = () => {
    if (!corps.isConnected && redessinerCourses) { redessinerCourses = null; return; }
    const articles = articlesCourses();
    const plats = (donnees.plats || []).filter((i) => i.semaine).map((i) => i.titre);
    const ligne = (a) => {
      const fait = courses.coches.includes(a.cle);
      const b = el("button", { type: "button", className: "article" + (fait ? " fait" : ""), ariaPressed: String(fait),
        onclick: () => sauverCourses({ coches: fait ? courses.coches.filter((x) => x !== a.cle) : [...courses.coches, a.cle] }) },
        dessin(COCHE, { className: "case-article" }),
        el("span", {}, el("b", { textContent: a.texte }), el("small", { textContent: a.extra ? "ajouté à la main" : a.plats.join(", ") })));
      if (!a.extra) return b;
      return el("div", { className: "ligne-article" }, b, el("button", { type: "button", className: "retirer", ariaLabel: "Retirer " + a.texte, textContent: "✕",
        onclick: () => sauverCourses({ extra: courses.extra.filter((x) => simplifier(x) !== a.cle), coches: courses.coches.filter((x) => x !== a.cle) }) }));
    };
    const aAcheter = articles.filter((a) => !courses.coches.includes(a.cle)), achetes = articles.filter((a) => courses.coches.includes(a.cle));
    corps.replaceChildren(
      el("p", { className: "sous", textContent: plats.length ? "Pour : " + plats.join(", ") : "Aucun plat choisi : touche « Cette semaine ? » sur les plats à cuisiner." }),
      ...(articles.length ? [...aAcheter.map(ligne), ...(achetes.length ? [el("b", { className: "libelle-classement", textContent: "Déjà acheté" }), ...achetes.map(ligne)] : [])]
        : [el("p", { className: "rien", textContent: plats.length ? "Ces plats n'ont pas encore d'ingrédients : ouvre un plat pour les écrire." : "La liste est vide." })]),
      el("div", { className: "ajout-tag" }, nouveau, el("button", { type: "button", textContent: "Ajouter", onclick: ajouter })));
  };
  redessinerCourses = dessiner;
  const copier = async () => {
    const texte = "🛒 Courses\n" + articlesCourses().filter((a) => !courses.coches.includes(a.cle)).map((a) => "• " + a.texte).join("\n");
    try {
      if (navigator.share) await navigator.share({ text: texte });
      else { await navigator.clipboard.writeText(texte); toast("Liste copiée 📋"); }
    } catch (e) { if (e.name !== "AbortError") toast("Impossible de partager la liste."); }
  };
  const nouvelleSemaine = async () => {
    const ok = await demander({ titre: "Nouvelle semaine ?", texte: "Les plats de cette semaine et les articles cochés repartent à zéro, chez vous deux.", oui: "Remettre à zéro", non: "Garder" });
    if (!ok) return;
    for (const p of (donnees.plats || []).filter((i) => i.semaine)) ecrire(store.modifier("plats", p.id, { semaine: false }));
    sauverCourses({ coches: [], extra: [] });
    fermerFiche();
  };
  ouvrirFeuille([el("h3", { textContent: "Liste de courses", tabIndex: -1, autofocus: true }), corps,
    el("div", { className: "actions" },
      el("button", { type: "button", textContent: "Partager", onclick: copier }),
      el("button", { className: "principal", textContent: "Fermer" })),
    el("button", { type: "button", className: "supprimer", textContent: "Nouvelle semaine", onclick: nouvelleSemaine })], fermerFiche);
  dessiner();
}

// Aller à un élément (après « Rangée dans Séries » par ex.) : change d'onglet, montre la carte et la fait briller.
function allerA(cle, titre) {
  marquerVu(onglet); cadeaux.fermerPersonne();
  onglet = cle; filtre[cle] = 0; recherche[cle] = ""; pasNote[cle] = false; genreChoisi[cle] = null;
  $("#recherche").dataset.pour = "";
  let essais = 0;
  const chercher = () => {
    const item = itemsDe(cle).filter((i) => i.titre === titre).sort((a, b) => (b.cree || 0) - (a.cree || 0))[0];
    if (item?.saga?.id) sagasOuvertes.add(cleSaga(item.saga));
    afficher(true);
    const carte = [...document.querySelectorAll("#liste .carte")].find((c) => c.querySelector("h2")?.textContent === titre && !c.classList.contains("saga"));
    if (carte) { carte.scrollIntoView({ behavior: "smooth", block: "center" }); carte.classList.add("eclair"); setTimeout(() => carte.classList.remove("eclair"), 2400); }
    else if (essais++ < 10) setTimeout(chercher, 300);   // le temps que l'ajout arrive
  };
  chercher();
}

function afficher(animer = false) {
  const r = RUBRIQUES[onglet];
  $("#titre").textContent = r ? r.titre : "Nous deux";
  const profil = $("#btn-profil");
  visage(profil, moi.uid);
  profil.ariaLabel = "Profil";
  // Barre du bas : un bouton par rubrique, sauf les groupes (Carnet, Écrans) qui n'en ont qu'un.
  const monGroupe = groupeDe(onglet);
  if (monGroupe) dernier[monGroupe] = onglet;
  coeur.appliquerTheme(monTheme());
  const lesNouveaux = (g) => (g === "cadeaux" ? [...(donnees.cadeaux || []), ...cadeaux.lesIdees()] : itemsDe(g));
  const boutons = Object.entries(RUBRIQUES).filter(([cle]) => !groupeDe(cle) || GROUPES[cle]).map(([cle, { nom }]) => {
    const groupe = GROUPES[cle]?.rubs || [cle];
    const actif = groupe.includes(onglet);
    const b = el("button", { type: "button", className: actif ? "actif" : "",
      onclick: () => {
        if (actif) { if (cle === "cadeaux" && cadeaux.personneOuverte()) { cadeaux.fermerPersonne(); scrollTo(0, 0); afficher(true); } return; }
        marquerVu(onglet); cadeaux.fermerPersonne(); onglet = GROUPES[cle] ? dernier[cle] : cle; scrollTo(0, 0); afficher(true);
      } });
    b.innerHTML = ICONES[cle];
    b.append(GROUPES[cle]?.nom || nom);
    const nouv = groupe.some((g) => g !== onglet && lesNouveaux(g).some((i) => estNouveau(g, i))) || (cle === "restos" && repas.aMoiDeVoter());
    if (!actif && nouv) b.append(el("i", { className: "point", ariaLabel: "nouveau" }));
    return b;
  });
  $("#onglets").replaceChildren(...boutons);
  $("#ajouter").hidden = false;
  const outils = $("#outils");

  // Interrupteur en haut d'un groupe : Notes / À faire, ou Films / Séries / Jeux.
  const seg = $("#carnet");
  seg.hidden = !monGroupe;
  if (monGroupe) {
    const rubs = GROUPES[monGroupe].rubs;
    if (GROUPES[monGroupe].titre) $("#titre").textContent = GROUPES[monGroupe].titre;
    seg.className = "filtres carnet" + (rubs.length === 2 ? " deux" : rubs.length === 4 ? " quatre" : "");
    seg.style.setProperty("--pos", rubs.indexOf(onglet));
    seg.replaceChildren(...rubs.map((cle) => {
      const nb = cle === "sorties" ? sorties.compteDuMois() : itemsDe(cle).filter((i) => !i.fait).length;
      const b = el("button", { type: "button", className: cle === onglet ? "actif" : "",
        onclick: () => { if (cle !== onglet) { marquerVu(onglet); onglet = cle; afficher(true); } } },
        RUBRIQUES[cle].nom, el("span", { className: "compte", textContent: nb }));
      if (cle !== onglet && itemsDe(cle).some((i) => estNouveau(cle, i))) b.append(el("i", { className: "point" }));
      return b;
    }));
  }
  $("#tags").hidden = true;
  if (r.special) {
    const p = cadeaux.personneOuverte();
    $("#titre").replaceChildren(p
      ? el("button", { type: "button", className: "retour" + (cadeaux.dansUnTableau() ? " petit-retour" : ""), textContent: "‹ Cadeaux", onclick: () => { cadeaux.fermerPersonne(); afficher(true); } })
      : r.titre);
    $("#progression").hidden = true;
    $("#filtres").hidden = true;
    outils.hidden = true;
    $("#btn-modifier").hidden = !p;
    $("#btn-profil").hidden = !!p;
    return cadeaux.afficher($("#liste"), animer);
  }
  $("#btn-modifier").hidden = true;
  $("#btn-profil").hidden = false;
  if (r.page) {   // rubriques qui dessinent elles-mêmes leur écran (sorties, ménage)
    $("#progression").hidden = true;
    $("#filtres").hidden = true;
    outils.hidden = true;
    return r.page.afficher($("#liste"), animer);
  }
  if (r.tmdb) { sagasManquantes(donnees.films || []); reparerSansTmdb(donnees.films || []); }
  if (onglet === "restos") redessinerCategories?.();

  // Tri. Note : le plus d'étoiles en haut (moyenne de nous deux), les non notés en bas.
  // (Pas encore vus : on classe selon l'envie.) A → Z : par titre. Récents : derniers ajoutés en haut.
  const tri = r.notes ? triDe(onglet) : "date";
  const score = (i) => {
    const v = Object.values((r.aVu && !estVu(i) ? i.envie : i.ratings) || {}).filter(Boolean);
    return v.length ? v.reduce((a, b) => a + b, 0) / v.length : -1;
  };
  const comparer = (a, b) => tri === "az" ? cleAZ(a).localeCompare(cleAZ(b), "fr", { numeric: true })
    : tri === "note" ? (score(b) - score(a)) || ((b.cree || 0) - (a.cree || 0)) : (b.cree || 0) - (a.cree || 0);
  const items = [...itemsDe(onglet)].sort((a, b) => (!!a.fait - !!b.fait) || (r.notes ? comparer(a, b) : (b.cree || 0) - (a.cree || 0)));

  const prog = $("#progression");
  prog.hidden = !r.coche || !items.length;
  if (!prog.hidden) {
    const faits = items.filter((i) => i.fait).length;
    const barre = el("div", { className: "barre" }, el("i", { style: `width:${(faits / items.length) * 100}%` }));
    prog.replaceChildren(el("span", { textContent: `${faits} sur ${items.length} fait${faits > 1 ? "s" : ""}${faits && faits === items.length ? ", bravo vous deux ♥" : ""}` }), barre);
  }

  // Barre de recherche + choix du tri (restos, films, séries, jeux).
  outils.hidden = !r.notes || !items.length;
  const champRecherche = $("#recherche");
  if (champRecherche.dataset.pour !== onglet) {
    champRecherche.dataset.pour = onglet;
    champRecherche.value = recherche[onglet] || "";
    champRecherche.placeholder = "Rechercher dans " + r.nom.toLowerCase() + "…";
  }
  if (r.notes) {
    // Un seul bouton « Filtre » qui ouvre le choix du tri et des filtres.
    const actifs = (pasNote[onglet] ? 1 : 0) + (genreChoisi[onglet] ? 1 : 0);
    const resume = [TRIS.find(([c]) => c === tri)[1], pasNote[onglet] ? "pas noté par moi" : "", genreChoisi[onglet] || ""].filter(Boolean).join(" · ");
    $("#tri").replaceChildren(el("button", { type: "button", className: "bouton-filtre" + (actifs ? " on" : ""), onclick: () => ficheFiltre(onglet, items) },
      el("span", { textContent: "⚙︎ Filtre" }), el("small", { textContent: resume })));
  }

  const barreFiltres = $("#filtres");
  barreFiltres.hidden = !r.filtres;
  let visibles = items;
  if (!barreFiltres.hidden) {
    const choisi = filtre[onglet] || 0;
    const premier = r.premier || ((i) => !estVu(i));
    const groupes = [items, items.filter(premier), items.filter((i) => !premier(i))];
    visibles = groupes[choisi];
    barreFiltres.replaceChildren(...["Tous", ...r.filtres].map((nom, n) =>
      el("button", { type: "button", className: n === choisi ? "actif" : "", ariaPressed: String(n === choisi),
        onclick: () => { filtre[onglet] = n; afficher(true); } },
        nom, el("span", { className: "compte", textContent: groupes[n].length }))));
    barreFiltres.style.setProperty("--pos", choisi);
  }

  // Rangée de puces pour choisir : tags des restos, ou façon de jouer pour les jeux.
  const rangeeTags = $("#tags");
  const puces = onglet === "restos" ? tousLesTags().map((t) => [t, t])
    : onglet === "jeux" ? Object.entries(MODES).filter(([m]) => items.some((i) => i.mode === m)) : [];
  let choisiTag = tagChoisi[onglet];
  if (choisiTag && !puces.some(([v]) => v === choisiTag)) choisiTag = tagChoisi[onglet] = null;
  rangeeTags.hidden = !puces.length && onglet !== "restos";
  if (puces.length || onglet === "restos") {
    if (choisiTag) visibles = visibles.filter((i) => onglet === "jeux" ? i.mode === choisiTag : (i.tags || []).includes(choisiTag));
    rangeeTags.replaceChildren(...puces.map(([v, nom]) => el("button", { type: "button", className: v === choisiTag ? "on" : "", textContent: nom,
      ariaPressed: String(v === choisiTag), onclick: () => { tagChoisi[onglet] = choisiTag === v ? null : v; afficher(true); } })));
    // Restos : ⚙ pour gérer les catégories (ajouter, renommer, supprimer).
    if (onglet === "restos") rangeeTags.prepend(el("button", { type: "button", className: "gerer-tags", ariaLabel: "Gérer les catégories", textContent: puces.length ? "⚙" : "⚙ Catégories", onclick: gererCategories }));
  }

  // Filtre : pas encore noté par moi, genre.
  if (r.notes && pasNote[onglet]) visibles = visibles.filter((i) => !maNote(r, i));
  if (r.tmdb && genreChoisi[onglet]) visibles = visibles.filter((i) => (i.genres || []).includes(genreChoisi[onglet]));

  // Recherche : sans accents ni majuscules, dans le titre, les détails et le commentaire.
  const cherche = simplifier(recherche[onglet] || "");
  if (cherche) visibles = visibles.filter((i) => simplifier([i.titre, i.details, i.commentaire, i.saga?.nom, ...(i.tags || [])].join(" ")).includes(cherche));

  const liste = $("#liste");
  liste.classList.toggle("anim", animer);
  const [titreVide, texteVide, boutonVide] = r.vide;
  const rienIci = el("p", { className: "rien", textContent: cherche ? `Rien ne correspond à « ${recherche[onglet].trim()} ».`
    : (filtre[onglet] === 1 ? r.rienPremier || "Tout est noté, bravo !" : "Rien de noté pour l'instant.") });
  const cartes = (onglet === "films" || onglet === "anim") && !cherche && !pasNote[onglet] && !genreChoisi[onglet] ? avecSagas(visibles, comparer, onglet) : visibles.map((i, n) => carte(onglet, i, n));
  // Restos : bouton « Ce soir, on mange quoi ? » (notes d'envie) en haut de la liste.
  const enTete = [];
  if (onglet === "appli" && items.length) enTete.push(el("p", { className: "bandeau-claude", textContent: "✅ Claude voit chaque idée. Il suffit de lui demander « quoi de neuf dans les idées ? »" }));
  if (onglet === "plats" && items.length) {
    const choisis = items.filter((i) => i.semaine);
    const nb = articlesCourses().length, reste = articlesCourses().filter((a) => !courses.coches.includes(a.cle)).length;
    enTete.push(el("button", { type: "button", className: "bouton-repas", onclick: ouvrirCourses },
      el("span", { className: "icone-repas icone-courses", textContent: "🛒" }),
      el("span", {}, el("b", { textContent: "Liste de courses" }), el("small", { textContent: !choisis.length
        ? "Choisissez les plats de la semaine, je fais la liste"
        : `${choisis.length} plat${choisis.length > 1 ? "s" : ""} · ${nb ? (reste ? `${reste} article${reste > 1 ? "s" : ""} à acheter` : "tout est acheté ✓") : "ajoutez leurs ingrédients"}` }))));
  }
  if (onglet === "restos") {
    const e = repas.etat();
    const b = el("button", { type: "button", className: "bouton-repas", onclick: repas.ouvrir },
      dessin(ICONES.restos, { className: "icone-repas" }),
      el("span", {}, el("b", { textContent: "Ce soir, on mange quoi ?" }), el("small", { textContent: e.texte })));
    if (e.tour) b.append(el("i", { className: "point-repas" }));
    enTete.push(b);
  }
  // « Noter à la chaîne » : tout ce que je n'ai pas noté. D'abord ce qui est déjà vu ou testé, puis les plus récents.
  const aNoter = r.notes ? items.filter((i) => !maNote(r, i)).sort((a, b) => estVu(b) - estVu(a) || (b.cree || 0) - (a.cree || 0)) : [];
  if (aNoter.length) {
    const cle = onglet;
    enTete.push(el("button", { type: "button", className: "bouton-noter", onclick: () => noter.ouvrir({ r, col: colDe(cle), jeu: cle === "jeux",
      ids: aNoter.map((i) => i.id), trouver: (id) => itemsDe(cle).find((i) => i.id === id) }) },
      el("span", { textContent: "🔥" }), el("span", {}, el("b", { textContent: "Noter à la chaîne" }), el("small", { textContent: `${aNoter.length} pas encore noté${aNoter.length > 1 ? "s" : ""} par toi` }))));
  }
  liste.replaceChildren(...enTete, ...(items.length
    ? (visibles.length ? cartes : [rienIci])
    : [el("div", { className: "vide" }, dessin(DESSINS[r.dessin || onglet]), el("b", { textContent: titreVide }),
        el("p", { textContent: texteVide }),
        el("button", { type: "button", className: "principal", textContent: boutonVide, onclick: () => ouvrirFiche(onglet) }))]));
}

// A → Z : sans « Le / La / Les / The » au début, sans accents.
const simplifier = tmdb.simple;
// Clé pour le tri A → Z : sans accents, sans « Le / La / The… », sans ponctuation au début (guillemets, « … »).
const cleTexte = (t) => simplifier(t || "").replace(/^[^a-z0-9]+/, "").replace(/^(le |la |les |l'|l |the |un |une |a )/, "").replace(/^[^a-z0-9]+/, "");
const cleAZ = (i) => cleTexte(i.titre);
// « Alien - Saga », « Collection Harry Potter », « La saga Indiana Jones » → le nom seul.
// Sagas que TMDB sépare mais qui vont ensemble : Prometheus et Covenant sont des « Alien ».
const FUSIONS = [[/prometheus/, "alien"], [/^alien(?!.*predator)/, "alien"]];
function cleSaga(sg) {
  const k = cleTexte(nomSaga(sg?.nom));
  return FUSIONS.find(([re]) => re.test(k))?.[1] || String(sg?.id ?? k);
}
// Nom affiché d'un groupe : celui de la saga « principale » (Alien plutôt que Prometheus).
function nomDuBloc(bloc) {
  const cle = cleSaga(bloc[0].saga);
  const noms = bloc.map((f) => nomSaga(f.saga.nom));
  return noms.find((n) => cleTexte(n) === cle) || (FUSIONS.some(([, k]) => k === cle) ? cle.charAt(0).toUpperCase() + cle.slice(1) : noms[0]);
}
const nomSaga = (n) => (n || "").replace(/\s*[-–—:]?\s*(la |the )?(saga|collection|trilogie|trilogy)$/i, "").replace(/^(la |the )?(saga|collection|trilogie)\s*(de |des |du |d')?\s*/i, "").trim() || n;

// Barre de recherche : on ne redessine que la liste (le champ garde le clavier ouvert).
$("#recherche").addEventListener("input", (e) => { recherche[onglet] = e.target.value; afficher(); });
$("#recherche").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); e.target.blur(); } });

// ---------- Sagas (trilogies…) ----------
// Les films d'une même saga sont rangés ensemble sous une carte « saga » qu'on ouvre d'un toucher.
function avecSagas(films, comparer, cle = "films") {
  const parSaga = new Map();
  for (const f of films) if (f.saga?.id) parSaga.set(cleSaga(f.saga), [...(parSaga.get(cleSaga(f.saga)) || []), f]);
  const blocs = [];
  const vus = new Set();
  for (const f of films) {
    const groupe = f.saga?.id && parSaga.get(cleSaga(f.saga));
    if (!groupe || groupe.length < 2) { blocs.push([f]); continue; }
    if (vus.has(cleSaga(f.saga))) continue;
    vus.add(cleSaga(f.saga));
    // Dans la saga : de A à Z si ce tri est choisi, sinon dans l'ordre de sortie.
    blocs.push(groupe.sort((a, b) => triDe("films") === "az" ? cleAZ(a).localeCompare(cleAZ(b), "fr", { numeric: true })
      : (a.annee || "9999").localeCompare(b.annee || "9999") || cleAZ(a).localeCompare(cleAZ(b), "fr")));
  }
  // En A → Z, la saga se range à son nom tel qu'il est affiché (« Le Seigneur des anneaux » à S).
  const tri = triDe("films");
  const cleBloc = (b) => (b.length > 1 ? cleTexte(nomDuBloc(b)) : cleAZ(b[0]));
  if (tri === "az") blocs.sort((a, b) => cleBloc(a).localeCompare(cleBloc(b), "fr", { numeric: true }));
  const sortie = [];
  let n = 0;
  for (const bloc of blocs) {
    if (bloc.length === 1) { sortie.push(carte(cle, bloc[0], n++)); continue; }
    const id = cleSaga(bloc[0].saga);
    const ouverte = sagasOuvertes.has(id);
    const nom = nomDuBloc(bloc);
    const vus = bloc.filter(estVu).length;
    const nouv = bloc.some((f) => estNouveau("films", f));
    const tete = el("div", { className: "carte saga" + (ouverte ? " ouverte" : "") + (nouv && !ouverte ? " nouvelle" : ""), role: "button", tabIndex: 0,
      onclick: () => { ouverte ? sagasOuvertes.delete(id) : sagasOuvertes.add(id); afficher(); } },
      el("div", { className: "pile" }, ...bloc.slice(0, 3).map((f, k) => f.poster
        ? el("img", { src: f.poster, alt: "", loading: "lazy", style: `--k:${k}` })
        : el("span", { textContent: f.titre.charAt(0), style: `--k:${k}` }))),
      el("div", {}, el("h2", { textContent: nom }), el("span", { className: "sous", textContent: `Saga · ${bloc.length} films · ${vus ? vus + " vu" + (vus > 1 ? "s" : "") : "aucun vu"}` })),
      el("span", { className: "fleche", textContent: "›" }));
    if (nouv && !ouverte) tete.append(el("span", { className: "nouveau", textContent: "nouveau" }));
    sortie.push(tete);
    if (ouverte) {
      for (const f of bloc) { const c = carte(cle, f, n++); c.classList.add("dans-saga"); sortie.push(c); }
      const m = filmsManquants(bloc);
      if (m) sortie.push(m);
    }
  }
  return sortie;
}

// Pour les films ajoutés avec TMDB : on demande une fois à TMDB s'ils font partie d'une saga.
const sagasDemandees = new Set();
// Films et séries de TMDB à qui il manque la saga ou les genres : on va les chercher une fois.
// Une saga choisie à la main (ou « aucune ») n'est jamais remplacée.
function sagasManquantes(films) {
  if (!tmdb.actif) return;
  const a = films.filter((f) => f.tmdbId && ((f.tmdbType === "movie" && f.saga === undefined) || f.genres === undefined) && !sagasDemandees.has(f.id)).slice(0, 8);
  for (const f of a) {
    sagasDemandees.add(f.id);
    tmdb.details(f.tmdbType, f.tmdbId).then((d) => {
      const maj = {};
      if (f.genres === undefined) maj.genres = d.genres;
      if (f.tmdbType === "movie" && f.saga === undefined) maj.saga = d.saga;
      return store.modifier("films", f.id, maj);
    }).catch(() => {});
  }
}

// Films / séries sans lien TMDB (ex. « Alien : Covenant » choisi avant la correction) : on cherche le titre exact
// sur TMDB et on récupère l'affiche, l'année, les genres. Une fois par titre et par ouverture de l'app.
const titresCherches = new Set();
function reparerSansTmdb(films) {
  if (!tmdb.actif) return;
  for (const f of films.filter((x) => !x.tmdbId && x.titre && !titresCherches.has(x.id)).slice(0, 4)) {
    titresCherches.add(f.id);
    tmdb.chercher(f.titre).then((l) => {
      const bon = l.find((r) => tmdb.simple(r.titre) === tmdb.simple(f.titre) && (f.serie === undefined || (r.tmdbType === "tv") === !!f.serie));
      if (!bon) return;
      const maj = { tmdbId: bon.tmdbId, tmdbType: bon.tmdbType, poster: bon.poster, annee: bon.annee, genres: bon.genres };
      if (f.serie === undefined) maj.serie = bon.tmdbType === "tv";
      return store.modifier("films", f.id, maj);
    }).catch(() => {});
  }
}

// Saga ouverte : les films de la saga TMDB qu'on n'a pas encore, avec un bouton pour les ajouter.
const partiesSaga = new Map();   // id de saga → liste TMDB (ou promesse)
function filmsManquants(bloc) {
  const ids = [...new Set(bloc.map((f) => f.saga.id).filter((x) => typeof x === "number"))];
  if (!tmdb.actif || !ids.length) return null;
  for (const id of ids) if (!partiesSaga.has(id)) partiesSaga.set(id, tmdb.filmsDeLaSaga(id).then((l) => { partiesSaga.set(id, l); afficher(); }).catch(() => partiesSaga.set(id, [])));
  if (!ids.every((id) => Array.isArray(partiesSaga.get(id)))) return null;
  const l = ids.flatMap((id) => partiesSaga.get(id)).sort((a, b) => (a.annee || "9999").localeCompare(b.annee || "9999"));
  const deja = new Set((donnees.films || []).map((f) => f.tmdbId));
  const manquent = l.filter((f) => !deja.has(f.tmdbId));
  if (!manquent.length) return null;
  return el("div", { className: "carte manquants dans-saga" },
    el("b", { textContent: `Il en manque ${manquent.length} dans la saga` }),
    ...manquent.map((f) => el("div", { className: "manquant" },
      f.poster ? el("img", { src: f.poster, alt: "Agrandir l'affiche", loading: "lazy", onclick: () => agrandir(f) }) : el("span", { className: "sans-affiche", textContent: "🎬" }),
      el("span", {}, el("b", { textContent: f.titre }), el("small", { textContent: [f.annee, ...f.genres].filter(Boolean).join(" · ") })),
      el("button", { type: "button", className: "ajouter-manquant", ariaLabel: "Ajouter " + f.titre, textContent: "＋", onclick: (e) => {
        e.currentTarget.disabled = true;
        ecrire(store.creer("films", { titre: f.titre, details: f.annee, commentaire: "", tmdbId: f.tmdbId, tmdbType: "movie", poster: f.poster, annee: f.annee,
          genres: f.genres, saga: bloc.find((x) => typeof x.saga.id === "number")?.saga || bloc[0].saga, serie: false, vu: false, ratings: {}, envie: {}, auteur: moi.uid, cree: Date.now() }));
        toast(`« ${f.titre} » ajouté 🎬`);
      } }))));
}

// ---------- Affiche en grand + où regarder ----------
const grand = $("#grand");
grand.addEventListener("click", (e) => { if (e.target === grand || e.target.closest(".fermer")) grand.close(); });
const lienJustWatch = (titre) => el("a", { href: "https://www.justwatch.com/fr/recherche?q=" + encodeURIComponent(titre || ""), target: "_blank", rel: "noopener",
  className: "lien-tmdb", textContent: "Chercher sur JustWatch (gratuit et payant) ›" });
function agrandir(item) {
  const corps = [el("button", { type: "button", className: "fermer", ariaLabel: "Fermer", textContent: "✕" })];
  let galerie = null;
  if (item.photos?.length) {
    // Plusieurs photos : on les fait défiler sur le côté, avec « 2 / 7 ».
    const n = item.photos.length;
    galerie = el("div", { className: "galerie" }, ...item.photos.map((src) => el("img", { src, alt: item.titre || "" })));
    const num = el("p", { className: "sous num-photo", textContent: `1 / ${n}` });
    galerie.onscroll = () => { num.textContent = `${Math.round(galerie.scrollLeft / galerie.clientWidth) + 1} / ${n}`; };
    corps.push(galerie);
    if (n > 1) corps.push(num);
  } else {
    const src = item.photo || tmdb.GRANDE(item.poster);
    if (src) corps.push(el("img", { className: "grande-image", src, alt: item.titre || "" }));
  }
  if (item.titre) corps.push(el("h3", { textContent: item.titre }));
  const sous = [item.annee, item.tmdbType ? (item.tmdbType === "tv" ? "Série" : "Film") : ""].filter(Boolean).join(" · ");
  if (sous) corps.push(el("p", { className: "sous", textContent: sous }));
  if (item.rawgId) {
    // Jeux : plateformes + lien Steam (direct si on l'a, sinon une recherche Steam).
    const bloc = el("div", { className: "ou-regarder" }, el("b", { textContent: "Où y jouer" }));
    if (item.plateformes?.length) bloc.append(el("div", { className: "logos" }, ...item.plateformes.map((p) => el("span", { className: "plateforme sans-logo", textContent: p }))));
    const lien = /^https:\/\/store\.steampowered\.com\//.test(item.steam || "") ? item.steam : rawg.rechercheSteam(item.titre);
    bloc.append(el("a", { href: lien, target: "_blank", rel: "noopener", className: "lien-tmdb", textContent: item.steam ? "Voir sur Steam ›" : "Chercher sur Steam ›" }),
      el("small", { className: "source", textContent: "Source : RAWG" }));
    corps.push(bloc);
  }
  if (item.tmdbId && tmdb.actif) {
    const ou = el("div", { className: "ou-regarder" }, el("b", { textContent: "Où le regarder en France" }), el("p", { className: "sous chargeur", textContent: "Je cherche…" }));
    corps.push(ou);
    tmdb.plateformes(item.tmdbType, item.tmdbId).then((p) => {
      const blocs = [["🆓 Gratuit", p.gratuit], ["📺 Avec un abonnement (payant)", p.abonnement], ["💶 À louer (payant à l'unité)", p.location], ["🛒 À acheter (payant)", p.achat]]
        .filter(([, l]) => l.length).map(([nom, l]) => el("div", { className: "plateformes" }, el("span", { className: "libelle", textContent: nom }),
          el("div", { className: "logos" }, ...l.map((x) => el("span", { className: "plateforme" },
            x.logo ? el("img", { src: x.logo, alt: "", loading: "lazy" }) : null, x.nom)))));
      ou.replaceChildren(ou.firstChild, ...(blocs.length ? blocs : [el("p", { className: "sous", textContent: "Pas disponible en streaming légal en France pour l'instant." })]));
      if (p.lien) ou.append(el("a", { href: p.lien, target: "_blank", rel: "noopener", className: "lien-tmdb", textContent: "Voir tous les liens ›" }));
      ou.append(lienJustWatch(item.titre));
      ou.append(el("small", { className: "source", textContent: "Source : JustWatch, via TMDB" }));
    }).catch(() => ou.replaceChildren(ou.firstChild, el("p", { className: "sous", textContent: "Impossible de joindre TMDB. Vérifie ta connexion." })));
  }
  // Film ou série ajouté sans TMDB : au moins une recherche sur JustWatch (services légaux).
  if (!item.tmdbId && item.serie !== undefined && !item.rawgId) corps.push(el("div", { className: "ou-regarder" }, el("b", { textContent: "Où le regarder" }), lienJustWatch(item.titre)));
  $("#form-grand").replaceChildren(...corps);
  if (!grand.open) grand.showModal();
  if (galerie && item.depart) galerie.scrollLeft = item.depart * galerie.clientWidth;
}

// ---------- Fiche qui glisse du bas ----------
const fiche = $("#fiche");
const formFiche = $("#form-fiche");
const fermerFiche = () => fiche.close();
fiche.addEventListener("click", (e) => { if (e.target === fiche) fermerFiche(); }); // toucher le fond grisé ferme

// Glisser la fiche vers le bas pour la fermer, comme sur iPhone.
// Ça marche depuis n'importe où sur la fiche, tant qu'elle est tout en haut de son défilement.
const poignee = () => el("div", { className: "zone-poignee" }, el("div", { className: "poignee" }));
{
  let depart = null, decalage = 0, enCours = false, debut = 0;
  const suivre = (y) => {
    decalage = Math.max(0, y - depart);
    formFiche.style.transform = `translateY(${decalage}px)`;
    fiche.style.setProperty("--fond-opacite", String(Math.max(0, 1 - decalage / 400)));
  };
  const lacher = () => {
    if (depart === null) return;
    const rapide = decalage > 40 && decalage / (Date.now() - debut) > 0.6;
    depart = null;
    formFiche.style.transition = "";
    if (enCours && (decalage > 110 || rapide)) {
      formFiche.style.transform = "translateY(110%)";
      setTimeout(fermerFiche, 200);
    } else {
      formFiche.style.transform = "";
      fiche.style.removeProperty("--fond-opacite");
    }
    enCours = false;
  };
  // Doigt (iPhone)
  formFiche.addEventListener("touchstart", (e) => {
    // Pas depuis une zone de texte : sinon sélectionner un paragraphe ferme la fiche.
    if (formFiche.scrollTop > 0 || e.target.closest("textarea, input, select, [contenteditable]")) return;
    const sel = getSelection();
    if (sel && !sel.isCollapsed) return;
    depart = e.touches[0].clientY; decalage = 0; enCours = false; debut = Date.now();
  }, { passive: true });
  formFiche.addEventListener("touchmove", (e) => {
    if (depart === null) return;
    const dy = e.touches[0].clientY - depart;
    if (!enCours) {
      if (dy < -4) { depart = null; return; }    // on fait défiler vers le haut : pas de glissement
      if (dy < 8) return;
      enCours = true; formFiche.style.transition = "none";
      document.activeElement?.blur?.();          // range le clavier
    }
    e.preventDefault();
    suivre(e.touches[0].clientY);
  }, { passive: false });
  formFiche.addEventListener("touchend", lacher);
  formFiche.addEventListener("touchcancel", lacher);
  // Souris (ordinateur) : seulement par la petite barre du haut
  formFiche.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse" || !e.target.closest(".zone-poignee")) return;
    depart = e.clientY; decalage = 0; enCours = true; debut = Date.now();
    formFiche.style.transition = "none";
    formFiche.setPointerCapture(e.pointerId);
  });
  formFiche.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse" && depart !== null) suivre(e.clientY); });
  formFiche.addEventListener("pointerup", (e) => { if (e.pointerType === "mouse") lacher(); });
}

function ouvrirFeuille(contenu, onsubmit) {
  formFiche.replaceChildren(poignee(), ...contenu);
  formFiche.onsubmit = (e) => { e.preventDefault(); onsubmit(); };
  formFiche.style.transform = "";
  fiche.style.removeProperty("--fond-opacite");
  fiche.showModal();
}

// Petite fenêtre au centre. Renvoie une promesse : true si on confirme.
function demander({ titre, texte, oui, non = "Annuler" }) {
  const alerte = $("#alerte");
  return new Promise((ok) => {
    const fin = (rep) => { alerte.close(); ok(rep); };
    $("#form-alerte").replaceChildren(
      dessin(POUBELLE, { className: "icone-ronde" }),
      el("h3", { textContent: titre }),
      el("p", { textContent: texte }),
      el("div", { className: "actions" },
        el("button", { type: "button", textContent: non, onclick: () => fin(false) }),
        el("button", { type: "button", className: "danger", textContent: oui, onclick: () => fin(true) })));
    alerte.oncancel = () => ok(false);
    alerte.showModal();
  });
}

function ouvrirFiche(cle, item) {
  const r = RUBRIQUES[cle];
  const col = colDe(cle);   // la collection Firestore (Films et Séries partagent "films")
  const saisies = {};
  const ancienneNote = item?.ratings?.[moi.uid] || 0;
  let note = ancienneNote;

  const champs = r.champs.map(([nom, libelle, type]) => {
    const s = el(type === "textarea" ? "textarea" : "input", { value: item?.[nom] || "", required: nom === "titre" });
    if (type === "textarea") s.rows = cle === "notes" || cle === "appli" ? 9 : nom === "ingredients" ? 6 : 3;
    if (nom === "ingredients") s.placeholder = "pâtes\n2 courgettes\ncrème fraîche";
    saisies[nom] = s;
    return el("label", {}, libelle, s);
  });

  // Films / séries : Film ou Série ? (TMDB le devine quand on choisit une suggestion.)
  let caseSerie = null, blocSerie = null;
  if (r.tmdb) {
    caseSerie = el("input", { type: "checkbox", className: "switch", checked: item ? estSerie(item) : cle === "series" });
    blocSerie = el("label", { className: "bascule" }, el("span", {}, "📺 C'est une série", el("small", { textContent: "Sinon, c'est un film" })), caseSerie);
  }

  // Films / séries : suggestions TMDB pendant qu'on tape le titre. Jeux : suggestions RAWG. Restos : OpenStreetMap.
  let choixTmdb = null;
  const pourJeux = cle === "jeux";
  const pourRestos = cle === "restos";
  const source = pourJeux ? "RAWG" : pourRestos ? "OpenStreetMap" : "TMDB";
  if ((r.tmdb && tmdb.actif) || (pourJeux && rawg.actif) || pourRestos) {
    const titre = saisies.titre;
    const liste = el("div", { className: "suggestions", hidden: true });
    titre.autocomplete = "off";
    titre.placeholder = pourJeux ? "Tape le nom du jeu, je propose…" : pourRestos ? "Nom du resto et la ville, je propose…" : "Tape un titre, je propose…";
    champs.splice(champs.indexOf(titre.parentElement) + 1, 0, liste); // hors du <label>, sinon Safari détourne le toucher
    let minuteur = null, requete = null;
    let chrono = null;
    const message = (texte, chargement = false) => {
      clearInterval(chrono);
      liste.replaceChildren(el("p", { className: "sous etat-recherche" + (chargement ? " chargeur" : ""), textContent: texte }));
      if (chargement) {
        // Barre qui avance pendant la recherche, pour voir que ça ne mouline pas à l'infini.
        const debut = Date.now(), barre = el("i"), p = liste.firstChild;
        liste.append(el("div", { className: "barre-recherche" }, barre));
        chrono = setInterval(() => {
          if (!barre.isConnected) return clearInterval(chrono);
          const s = (Date.now() - debut) / 1000;
          barre.style.width = Math.min(95, 100 * (1 - Math.exp(-s / 1.5))) + "%";
          p.textContent = s >= 1 ? `${texte} ${Math.round(s)} s` : texte;
        }, 100);
      }
      liste.hidden = false;
    };
    titre.addEventListener("input", () => {
      choixTmdb = null;
      clearTimeout(minuteur);
      requete?.abort();
      const texte = tmdb.nettoyer(titre.value);
      if (texte.length < 2) { liste.hidden = true; return; }
      message("Je cherche…", true);   // petit symbole pendant la recherche
      minuteur = setTimeout(async () => {
        requete = new AbortController();
        try {
          const resultats = pourJeux ? await rawg.chercher(texte, requete.signal, tmdb.nettoyer)
            : pourRestos ? await lieux.chercher(texte, requete.signal) : await tmdb.chercher(texte, requete.signal);
          if (!resultats.length) return clearInterval(chrono), message(`Pas trouvé sur ${source}. Tu peux l'ajouter quand même avec ce titre.`);
          clearInterval(chrono);
          const infos = (f) => (pourJeux ? [f.annee, f.plateformes.slice(0, 3).join(", ")] : pourRestos ? [f.type, f.adresse]
            : [f.annee, f.genre, ...(f.genres || []).slice(0, 2)]).filter(Boolean).join(" · ");
          liste.replaceChildren(...resultats.map((f) => el("button", { type: "button", className: "suggestion" + (pourJeux ? " jeu" : ""), onclick: () => {
            choixTmdb = f;
            titre.value = tmdb.nettoyer(f.titre);
            if (caseSerie) caseSerie.checked = f.tmdbType === "tv";
            if (saisies.details && !saisies.details.value.trim()) saisies.details.value = pourJeux ? f.plateformes.join(", ") : pourRestos ? f.adresse : [f.annee, f.genre].filter(Boolean).join(" · ");
            // Jeux : on va chercher le lien direct vers la page Steam.
            if (pourJeux && f.surSteam) rawg.lienSteam(f.rawgId).then((u) => { f.steam = u; }).catch(() => {});
            liste.hidden = true;
          } },
            // Toucher l'affiche l'agrandit (pour bien choisir le bon), toucher le reste choisit.
            f.poster ? el("img", { src: f.poster, alt: "Agrandir l'affiche", loading: "lazy", onclick: (e) => { e.stopPropagation(); e.preventDefault(); agrandir(f); } })
              : el("span", { className: "sans-affiche", textContent: pourJeux ? "🎮" : pourRestos ? "🍽️" : "🎬" }),
            el("span", {}, el("b", { textContent: f.titre }), el("small", { textContent: infos(f) })))));
          if (pourRestos) liste.append(el("small", { className: "source", textContent: "Source : © les contributeurs OpenStreetMap" }));
          liste.hidden = false;
        } catch (e) {
          if (e.name !== "AbortError") message(navigator.onLine ? `${source} ne répond pas, réessaie dans un instant.` : "Pas de réseau : je ne peux pas chercher.");
        }
      }, 350);
    });
  }

  // Films : ranger dans une saga à la main (ex. Prometheus avec les Alien), ou n'en mettre aucune.
  let choixSaga = null, blocSaga = null;
  if (cle === "films" || cle === "anim") {
    const sagas = new Map(), groupes = new Set();
    for (const f of donnees.films || []) if (f.saga?.id != null && !estSerie(f) && (!groupes.has(cleSaga(f.saga)) || String(f.saga.id) === String(item?.saga?.id))) {
      groupes.add(cleSaga(f.saga)); sagas.set(String(f.saga.id), f.saga);
    }
    const liste = [...sagas.entries()].sort((a, b) => nomSaga(a[1].nom).localeCompare(nomSaga(b[1].nom), "fr"));
    choixSaga = el("select", {},
      el("option", { value: "", textContent: item?.saga === undefined ? "Automatique (TMDB)" : "— Aucune saga" }),
      ...liste.map(([id, sg]) => el("option", { value: id, textContent: nomSaga(sg.nom) })),
      el("option", { value: "+", textContent: "＋ Nouvelle saga…" }));
    choixSaga.value = item?.saga?.id != null ? String(item.saga.id) : "";
    const nomNouvelle = el("input", { placeholder: "Nom de la saga", maxLength: 60, hidden: true });
    choixSaga.onchange = () => { nomNouvelle.hidden = choixSaga.value !== "+"; if (!nomNouvelle.hidden) nomNouvelle.focus(); };
    choixSaga.lire = () => {
      if (choixSaga.value === "+") { const n = nomNouvelle.value.trim(); return n ? { id: "perso-" + Date.now().toString(36), nom: n } : undefined; }
      if (!choixSaga.value) return item?.saga === undefined ? undefined : null;
      return sagas.get(choixSaga.value);
    };
    blocSaga = el("div", { className: "groupe" }, "🎞️ Saga", choixSaga, nomNouvelle);
  }

  // Films, séries, jeux : case « Vu » / « Joué ». Avant, les étoiles = mon envie ; après = ma note.
  const jeu = cle === "jeux";
  const ancienneEnvie = item?.envie?.[moi.uid] || 0;
  let envie = ancienneEnvie;
  let vu = r.aVu ? (item ? estVu(item) : false) : true;
  let blocNote = null, blocVu = null;
  if (r.notes) {
    const choix = el("div", { className: "choix" + (vu ? "" : " rose") });
    const titreNote = el("span", {});
    const dessiner = () => {
      const valeur = vu ? note : envie;
      titreNote.textContent = vu ? "Ma note" : (jeu ? "Mon envie d'y jouer" : "Mon envie de le voir");
      choix.className = "choix" + (vu ? "" : " rose");
      choix.replaceChildren(...[1, 2, 3, 4, 5].map((n) =>
        el("button", { type: "button", textContent: "★", className: n <= valeur ? "" : "eteinte", ariaLabel: n + " étoiles",
          onclick: () => { if (vu) note = note === n ? 0 : n; else envie = envie === n ? 0 : n; dessiner(); } })));
    };
    dessiner();
    blocNote = el("div", { className: "groupe" }, titreNote, choix); // pas de <label> : sur iPhone il renverrait le toucher vers la 1re étoile
    if (r.aVu) {
      const caseVu = el("input", { type: "checkbox", className: "switch", checked: vu });
      caseVu.onchange = () => { vu = caseVu.checked; dessiner(); };
      blocVu = el("label", { className: "bascule" }, el("span", {}, jeu ? "🎮 Déjà joué" : "👀 Déjà vu",
        el("small", { textContent: jeu ? "Coche quand vous y avez joué" : "Coche quand vous l'avez vu" })), caseVu);
    }
  }

  // Restos et jeux : une icône (emoji). Vide = l'initiale du nom.
  let blocIcone = null;
  if (cle === "restos" || cle === "plats" || jeu) {
    const { saisie, rangee } = cadeaux.choixEmoji(jeu ? ICONES_JEUX : ICONES_RESTOS, item?.emoji || "", true);
    saisie.placeholder = (item?.titre || "?").charAt(0).toUpperCase();
    saisies.emoji = saisie;
    blocIcone = el("div", { className: "groupe" }, "Icône", el("div", { className: "tete-emoji" }, saisie,
      el("span", { className: "sous", textContent: jeu || cle === "plats" ? "Choisis ci-dessous, ou ＋ pour n'importe quel emoji." : "Un plat ou un pays ci-dessous, ou ＋ pour n'importe quel emoji. Sans icône, l'initiale du nom s'affiche." })), rangee);
  }

  // Jeux : solo / coop / à plusieurs, et avec qui.
  let mode = item?.mode || "", avec = [...(item?.avec || [])], blocJeu = null;
  if (jeu) {
    const modes = el("div", { className: "puces trois" });
    const dessinerModes = () => modes.replaceChildren(...Object.entries(MODES).map(([m, nom]) => el("button", { type: "button", textContent: nom,
      className: mode === m ? "on" : "", onclick: () => { mode = mode === m ? "" : m; dessinerModes(); } })));
    dessinerModes();
    const qui = el("div", { className: "choix-tags" });
    const autre = el("input", { placeholder: "Quelqu'un d'autre (ex. Léo)", maxLength: 24, enterKeyHint: "done" });
    const ajouterQui = () => { const t = autre.value.trim(); if (t && !avec.includes(t)) avec.push(t); autre.value = ""; dessinerQui(); };
    autre.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); ajouterQui(); } });
    const dessinerQui = () => {
      const deja = (donnees.jeux || []).flatMap((j) => j.avec || []);
      const proposes = [...new Set(["Nous deux", ...Object.values(membres), "Des amis", "La famille", ...deja, ...avec])];
      qui.replaceChildren(...proposes.map((t) => el("button", { type: "button", textContent: t, className: avec.includes(t) ? "on" : "",
        onclick: () => { avec = avec.includes(t) ? avec.filter((x) => x !== t) : [...avec, t]; dessinerQui(); } })));
    };
    dessinerQui();
    blocJeu = el("div", { className: "bloc-tags" },
      el("span", { className: "libelle", textContent: "Comment on y joue" }), modes,
      el("span", { className: "libelle", textContent: "Avec qui" }), qui,
      el("div", { className: "ajout-tag" }, autre, el("button", { type: "button", textContent: "Ajouter", onclick: ajouterQui })));
  }

  // Restos : choix des tags + création d'un nouveau tag.
  let mesTags = [...(item?.tags || [])], blocTags = null;
  if (cle === "restos") {
    const puces = el("div", { className: "choix-tags" });
    const nouveau = el("input", { placeholder: "Nouveau tag (ex. 🍣 japonais)", maxLength: 24, enterKeyHint: "done" });
    const ajouterTag = () => {
      const t = nouveau.value.trim().toLowerCase();
      if (t && !mesTags.includes(t)) mesTags.push(t);
      nouveau.value = "";
      dessinerTags();
    };
    nouveau.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); ajouterTag(); } });
    const dessinerTags = () => {
      const proposes = [...new Set([...tousLesTags(), ...mesTags, ...categories()])];   // + les catégories (Uber Eats au départ)
      puces.replaceChildren(...proposes.map((t) => el("button", { type: "button", textContent: t, className: mesTags.includes(t) ? "on" : "",
        onclick: () => { mesTags = mesTags.includes(t) ? mesTags.filter((x) => x !== t) : [...mesTags, t]; dessinerTags(); } })));
    };
    dessinerTags();
    blocTags = el("div", { className: "bloc-tags" }, el("span", { className: "libelle", textContent: "Tags" }), puces,
      el("div", { className: "ajout-tag" }, nouveau, el("button", { type: "button", textContent: "Ajouter", onclick: ajouterTag })));
  }

  // Fiche existante : on ne met pas le curseur dans un champ, pour ne pas ouvrir le clavier.
  const entete = el("h3", { textContent: item ? item.titre || "Idée" : r.nouveau, tabIndex: -1, autofocus: !!item });
  const contenu = [entete];
  if (item?.poster) contenu.push(el("button", { type: "button", className: "voir-affiche", onclick: () => agrandir(item) },
    el("img", { src: item.poster, alt: "" }), el("span", {}, el("b", { textContent: "Voir l'affiche en grand" }),
      el("small", { textContent: item.tmdbId ? "et où le regarder" : item.rawgId ? "et le lien Steam" : "" }))));
  contenu.push(...champs);
  if (r.tmdb && item && !item.tmdbId) contenu.push(el("div", { className: "groupe" }, "Où le regarder", lienJustWatch(item.titre)));
  if (pourRestos && item) contenu.push(el("div", { className: "groupe" }, "Y aller", el("a", { href: lieux.lienCarte(item), target: "_blank", rel: "noopener",
    className: "lien-tmdb", textContent: "📍 Ouvrir dans Google Maps ›" })));
  for (const bloc of [blocSerie, blocIcone, blocJeu, blocTags, blocVu, blocNote, blocSaga]) if (bloc) contenu.push(bloc);
  contenu.push(el("div", { className: "actions" },
    el("button", { type: "button", textContent: "Annuler", onclick: fermerFiche }),
    el("button", { className: "principal", textContent: item ? "Enregistrer" : "Ajouter" })));
  if (item) {
    contenu.push(el("button", { type: "button", className: "supprimer", textContent: "Supprimer", onclick: async () => {
      const ok = await demander({ titre: `Supprimer « ${item.titre} » ?`, texte: "Ça disparaîtra aussi chez l'autre.", oui: "Supprimer", non: "Garder" });
      if (!ok) return;
      ecrire(store.supprimer(col, item.id));
      fermerFiche();
    } }));
  }

  ouvrirFeuille(contenu, () => {
    const valeurs = Object.fromEntries(Object.entries(saisies).map(([k, s]) => [k, k === "titre" ? tmdb.nettoyer(s.value) : s.value.trim()]));
    if (!valeurs.titre) return toast("Il faut un titre.");
    if (choixTmdb && tmdb.nettoyer(choixTmdb.titre) === valeurs.titre) {
      if (pourJeux) {
        const { rawgId, poster, annee, plateformes, steam } = choixTmdb;
        Object.assign(valeurs, { rawgId, poster, annee, plateformes, steam: steam || "" });
      } else if (pourRestos) {
        const { lat, lon, osm } = choixTmdb;
        Object.assign(valeurs, { lat, lon, osm });
      } else {
        const { tmdbId, tmdbType, poster, annee, genres } = choixTmdb;
        Object.assign(valeurs, { tmdbId, tmdbType, poster, annee, genres });
      }
    }
    const serie = caseSerie ? caseSerie.checked : undefined;
    // « Rangée dans Séries » : toucher le message emmène à l'endroit où elle a été rangée.
    const anime = !serie && (cle === "anim" || (valeurs.genres || item?.genres || []).includes("Animation"));
    const ou = serie ? "series" : anime ? "anim" : "films";
    if (serie !== undefined && ou !== cle) { const t = valeurs.titre; toast({ series: "Rangée dans Séries 📺", anim: "Rangé dans Animation 🧸", films: "Rangé dans Films 🎬" }[ou], () => allerA(ou, t)); }
    const sagaChoisie = choixSaga && !serie ? choixSaga.lire() : undefined;
    if (item) {
      // Seuls les champs modifiés sont envoyés, pour ne pas écraser ceux de l'autre.
      const changes = Object.fromEntries(Object.entries(valeurs).filter(([k, v]) => (Array.isArray(v) ? JSON.stringify(v) !== JSON.stringify(item[k] || []) : v !== (item[k] || ""))));
      const nouvelleNote = note !== ancienneNote ? note : undefined;
      if (cle === "restos" && JSON.stringify(mesTags) !== JSON.stringify(item.tags || [])) changes.tags = mesTags;
      if (jeu) {
        if (mode !== (item.mode || "")) changes.mode = mode;
        if (JSON.stringify(avec) !== JSON.stringify(item.avec || [])) changes.avec = avec;
      }
      if (serie !== undefined && serie !== estSerie(item)) changes.serie = serie;
      if (changes.tmdbId && item.saga !== undefined) { changes.saga = store.effacer(); sagasDemandees.delete(item.id); } // autre film TMDB : on recherchera sa saga
      if (sagaChoisie !== undefined && JSON.stringify(sagaChoisie) !== JSON.stringify(item.saga ?? null)) changes.saga = sagaChoisie;
      if (r.aVu) {
        if (vu !== estVu(item)) changes.vu = vu;
        if (envie !== ancienneEnvie) changes[`envie.${moi.uid}`] = envie;
      }
      if (Object.keys(changes).length || nouvelleNote !== undefined)
        ecrire(store.modifier(col, item.id, changes, moi.uid, nouvelleNote));
    } else {
      const doc = { ...valeurs, cree: Date.now() };
      if (r.notes) doc.ratings = note && vu ? { [moi.uid]: note } : {};
      if (cle === "restos") doc.tags = mesTags;
      if (jeu) { doc.mode = mode; doc.avec = avec; }
      if (serie !== undefined) doc.serie = serie;
      if (cle === "anim" && !serie) doc.animation = true;
      if (sagaChoisie !== undefined) doc.saga = sagaChoisie;
      if (r.aVu) { doc.vu = vu; doc.envie = envie ? { [moi.uid]: envie } : {}; }
      if (r.coche) doc.fait = false;
      if (cle === "plats") doc.semaine = filtre.plats === 1;
      doc.auteur = moi.uid;
      ecrire(store.creer(col, doc));
    }
    fermerFiche();
  });
}

// Profil : ton identité vient de ton compte (e-mail + mot de passe), pas d'un choix dans l'app.
function ouvrirProfil() {
  const avant = monTheme();
  let choisi = avant;
  const nom = el("input", { value: membres[moi.uid] || "", maxLength: 30, placeholder: "Ton prénom", autocomplete: "given-name" });
  // Photo : aperçu tout de suite, envoyée seulement avec « Enregistrer ».
  const photoAvant = photos[moi.uid] || "";
  let photo = photoAvant;
  const grand = el("span", { className: "avatar grand" });
  const fichier = el("input", { type: "file", accept: "image/*", className: "cache-fichier", tabIndex: -1, ariaLabel: "Photo de profil" });
  const boutonsPhoto = el("div", { className: "boutons-photo" });
  const dessinerPhoto = () => {
    visage(grand, moi.uid, photo);
    boutonsPhoto.replaceChildren(el("button", { type: "button", textContent: photo ? "📷 Changer la photo" : "📷 Ajouter une photo", onclick: () => fichier.click() }),
      ...(photo ? [el("button", { type: "button", textContent: "Retirer", onclick: () => { photo = ""; dessinerPhoto(); } })] : []));
  };
  fichier.onchange = async () => {
    const f = fichier.files?.[0];
    fichier.value = "";
    if (!f) return;
    try { photo = await photoCarree(f); dessinerPhoto(); }
    catch { toast("Impossible de lire cette photo. Essaie avec une autre."); }
  };
  dessinerPhoto();
  const pastilles = el("div", { className: "themes" });
  const dessinerThemes = () => pastilles.replaceChildren(...Object.entries(coeur.THEMES).map(([cle, t]) =>
    el("button", { type: "button", className: cle === choisi ? "on" : "", ariaPressed: String(cle === choisi), onclick: () => {
      choisi = cle; dessinerThemes();
      coeur.appliquerTheme(cle); // aperçu immédiat
    } }, el("i", { style: `background:linear-gradient(135deg,${t.a},${t.b})` }), `${t.emoji} ${t.nom}`)));
  dessinerThemes();
  const annuler = () => { coeur.appliquerTheme(avant); fermerFiche(); };
  const contenu = [
    // Le titre prend le focus à l'ouverture : le clavier ne s'ouvre pas tout seul.
    el("div", { className: "tete-profil", tabIndex: -1, autofocus: true }, grand,
      el("div", {}, el("h3", { textContent: prenom(moi.uid) }), el("span", { className: "sous", textContent: moi.email || "" }))),
    boutonsPhoto, fichier,
    el("label", {}, "Mon prénom", nom),
    el("div", { className: "groupe" }, "Mon thème", pastilles),
    el("div", { className: "actions" },
      el("button", { type: "button", textContent: "Annuler", onclick: annuler }),
      el("button", { className: "principal", textContent: "Enregistrer" })),
    el("button", { type: "button", className: "supprimer", textContent: "Se déconnecter", onclick: async () => {
      annuler();
      if (await demander({ titre: "Se déconnecter ?", texte: "Il faudra remettre ton e-mail et ton mot de passe.", oui: "Déconnexion" })) store.deconnecter();
    } }),
  ];
  ouvrirFeuille(contenu, () => {
    const champs = {};
    const n = nom.value.trim().slice(0, 30);
    if (n && n !== membres[moi.uid]) champs.nom = n;
    if (choisi !== avant) { champs.theme = choisi; localStorage.setItem("nous2-mon-theme", choisi); themes[moi.uid] = choisi; }
    if (photo !== photoAvant) { champs.photo = photo; photos[moi.uid] = photo; }
    if (Object.keys(champs).length) ecrire(store.majMembre(moi.uid, champs));
    fermerFiche();
    afficher();
  });
  fiche.addEventListener("close", () => coeur.appliquerTheme(monTheme()), { once: true });
}

function montrer(id) {
  for (const x of ["chargement", "connexion", "app"]) $("#" + x).hidden = x !== id;
}

function demarrer(utilisateur) {
  ecoutes.forEach((stop) => stop());
  ecoutes = []; donnees = {}; membres = {}; themes = {}; photos = {}; recherche = {}; sagasOuvertes = new Set();
  repas.arreter(); onglet = "notes";
  cadeaux.setPersonnes([]); cadeaux.setIdees([]); cadeaux.fermerPersonne();
  moi = utilisateur;
  fiche.close(); $("#noter").close();
  if (!moi) return montrer("connexion");
  const erreur = (e) => toast(e.code === "permission-denied"
    ? "Accès refusé : vérifie les UID dans les règles Firestore." : "Erreur : " + e.code);
  const erreurCadeaux = (e) => toast(e.code === "permission-denied"
    ? "Cadeaux : il faut publier les nouvelles règles Firestore (voir le guide d'installation)." : "Erreur : " + e.code);
  ecoutes.push(store.ecouter("personnes", (l) => { donnees.cadeaux = l; cadeaux.setPersonnes(l); afficher(); }, erreurCadeaux));
  // Idées : celles qui ne sont pas secrètes + toutes les miennes (secrètes comprises).
  let partagees = [], miennes = [];
  const fusion = () => { const m = new Map([...partagees, ...miennes].map((i) => [i.id, i])); cadeaux.setIdees([...m.values()]); afficher(); };
  ecoutes.push(store.ecouterSi("idees", "secret", false, (l) => { partagees = l; fusion(); }, erreurCadeaux));
  ecoutes.push(store.ecouterSi("idees", "auteur", moi.uid, (l) => { miennes = l; fusion(); }, erreurCadeaux));
  const erreurJeux = (e) => toast(e.code === "permission-denied"
    ? "Jeux : il faut publier les nouvelles règles Firestore (voir le guide d'installation)." : "Erreur : " + e.code);
  // Le ménage est rangé dans "reglages" (voir menage.js) : on n'y prend que ses documents.
  const suivre = (col, cb, err) => (col === "menage" ? store.ecouterSi("reglages", "type", "menage", cb, err) : store.ecouter(col, cb, err));
  const collections = new Set(Object.keys(RUBRIQUES).filter((k) => !RUBRIQUES[k].special).map(colDe));
  for (const col of collections)
    ecoutes.push(suivre(col, (items) => {
      const premier = !donnees[col];
      donnees[col] = items;
      afficher(premier && colDe(onglet) === col);
    }, col === "jeux" ? erreurJeux : erreur));
  ecoutes.push(store.ecouter("membres", (l) => {
    membres = Object.fromEntries(l.filter((m) => m.nom).map((m) => [m.id, m.nom]));
    themes = Object.fromEntries(l.filter((m) => m.theme).map((m) => [m.id, m.theme]));
    photos = Object.fromEntries(l.filter((m) => estPhoto(m.photo)).map((m) => [m.id, m.photo]));
    if (themes[moi.uid]) localStorage.setItem("nous2-mon-theme", themes[moi.uid]);
    afficher();
  }, erreur));
  repas.suivre();
  ecoutes.push(store.ecouterDoc("reglages", "courses", (d) => {
    courses = { coches: Array.isArray(d.coches) ? d.coches : [], extra: Array.isArray(d.extra) ? d.extra : [] };
    afficher(); redessinerCourses?.();
  }, () => {}));
  ecoutes.push(store.ecouterDoc("reglages", "sorties", (d) => { sorties.setReglages(d); afficher(); }, () => {}));
  ecoutes.push(store.ecouterDoc("reglages", "categories", (d) => { listeCategories = Array.isArray(d.liste) ? d.liste : null; afficher(); redessinerCategories?.(); }, () => {}));
  chargerVisites();
  montrer("app");
  afficher();
}

// Quand on quitte l'app, la rubrique ouverte compte comme vue.
document.addEventListener("visibilitychange", () => { if (document.hidden) marquerVu(onglet); });

$("#ajouter").onclick = () => (onglet === "cadeaux" ? cadeaux.ajouter() : RUBRIQUES[onglet].page ? RUBRIQUES[onglet].page.ajouter() : ouvrirFiche(onglet));
$("#btn-modifier").onclick = () => cadeaux.modifierPersonne();

repas.init({ el, avatar, prenom, toast, ecrire, ouvrirFeuille, fermerFiche, jourParis: coeur.jourParis,
  moi: () => moi,
  autreUid: () => Object.keys(membres).find((u) => u !== moi.uid) || null,
  tags: () => categories(),
  restosAvecTag: (t) => (donnees.restos || []).filter((r) => (r.tags || []).includes(t)).map((r) => r.titre),
  rafraichir: () => { if (moi) afficher(); },
});
// Passage au nouveau jour (heure de Paris) quand l'app reste ouverte : le vote du repas repart à zéro. Réveil pile à minuit, plus une vérification toutes les 15 s
// et au retour de l'app au premier plan (l'iPhone met les minuteurs en pause quand l'app est en arrière-plan).
function nouveauJour() {
  if (!moi) return;
  repas.suivre();
  afficher();
}
function reveilMinuit() {
  // Combien de millisecondes jusqu'à minuit à Paris.
  const [h, m, sec] = new Date().toLocaleTimeString("fr-FR", { timeZone: "Europe/Paris", hour12: false }).split(":").map(Number);
  const reste = ((24 - h) * 3600 - m * 60 - sec) * 1000 - (Date.now() % 1000) + 300;
  clearTimeout(reveilMinuit.minuteur);
  reveilMinuit.minuteur = setTimeout(() => { nouveauJour(); reveilMinuit(); }, Math.max(1000, reste));
}
reveilMinuit();
let jourVu = coeur.jourParis();
setInterval(() => { if (coeur.jourParis() !== jourVu) { jourVu = coeur.jourParis(); nouveauJour(); reveilMinuit(); } }, 15000);
for (const ev of ["visibilitychange", "pageshow", "focus"]) addEventListener(ev, () => {
  if (document.hidden) return;
  if (coeur.jourParis() !== jourVu) { jourVu = coeur.jourParis(); nouveauJour(); }
  else if (moi) repas.suivre();
  reveilMinuit();
});

sorties.init({ el, avatar, prenom, toast, ecrire, demander, ouvrirFeuille, fermerFiche, coeurs,
  moi: () => moi,
  liste: () => donnees.sorties || [],
  restos: () => donnees.restos || [],
  estNouveau: (i) => estNouveau("sorties", i),
});

menage.init({ el, avatar, prenom, couleur, dateCourte, simplifier, toast, ecrire, demander, ouvrirFeuille, fermerFiche,
  moi: () => moi,
  // Nous deux, dans le même ordre sur les deux téléphones.
  personnes: () => [...new Set([moi.uid, ...Object.keys(membres)])].sort(),
  liste: () => donnees.menage || [],
  estNouveau: (i) => estNouveau("menage", i),
});

noter.init({ el, avatar, prenom, ecrire, estVu, moi: () => moi });

cadeaux.init({
  el, dessin, avatar, prenom, toast, ecrire, demander, ouvrirFeuille, fermerFiche, agrandir, DESSIN_CADEAU,
  moi: () => moi,
  estNouveau: (i) => estNouveau("cadeaux", i),
  rafraichir: (animer) => afficher(animer),
});
$("#btn-profil").onclick = ouvrirProfil;

$("#connexion").onsubmit = async (e) => {
  e.preventDefault();
  const { email, mdp } = e.target.elements;
  try {
    await store.connecter(email.value, mdp.value);
    e.target.reset();
  } catch (err) {
    toast("Connexion impossible : " + err.code);
  }
};

if (store.configuree) store.surConnexion(demarrer);
else $("#chargement").textContent = "Firebase n'est pas encore configuré : remplis firebase-config.js (voir README).";

if ("serviceWorker" in navigator) {
  // Quand une nouvelle version de l'app arrive, on recharge une fois pour l'afficher tout de suite.
  const avait = !!navigator.serviceWorker.controller;
  let recharge = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (avait && !recharge) { recharge = true; location.reload(); }
  });
  navigator.serviceWorker.register("sw.js").then((r) => r.update()).catch(() => {});
}
