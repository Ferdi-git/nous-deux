// « Rechercher partout » et « Ajouter n'importe quoi ».
// Ajouter : on tape un nom, l'app cherche des films (TMDB), des restos et des endroits (Photon), et propose où le ranger.
// Sert aussi à ce qui arrive du bouton « Partager » d'une autre app (Android), voir manifest.webmanifest.
import * as store from "./store.js";
import * as tmdb from "./tmdb.js";
import * as lieux from "./lieux.js";

let c = null;            // outils fournis par app.js
export const init = (outils) => { c = outils; };
const simple = tmdb.simple;

const ligne = (icone, titre, sous, ou, faire, image) => {
  const { el } = c;
  return el("button", { type: "button", className: "resultat", onclick: faire },
    image ? el("img", { src: image, alt: "", loading: "lazy" }) : el("span", { className: "icone-resultat", textContent: icone }),
    el("span", {}, el("b", { textContent: titre }), sous ? el("small", { textContent: sous }) : null),
    ou ? el("span", { className: "ou-resultat", textContent: ou }) : null);
};

// ---------- Rechercher ----------
// D'abord ce dont le titre commence par le texte, puis le titre qui le contient, puis le reste.
export function trouver(texte, fiches) {
  const t = simple(texte);
  if (!t) return [];
  const rang = (f) => { const x = simple(f.titre); return x.startsWith(t) ? 0 : x.includes(t) ? 1 : simple(f.texte || "").includes(t) ? 2 : 3; };
  return fiches.map((f) => [rang(f), f]).filter(([r]) => r < 3).sort((a, b) => a[0] - b[0] || a[1].titre.localeCompare(b[1].titre, "fr")).map(([, f]) => f);
}

export function ouvrir() {
  const { el } = c;
  const champ = el("input", { type: "search", placeholder: "Note, resto, film, cadeau, endroit…", autocomplete: "off", enterKeyHint: "search", autofocus: true, ariaLabel: "Rechercher partout" });
  const liste = el("div", { className: "resultats" });
  const dessiner = () => {
    const l = trouver(champ.value, c.fiches());
    liste.replaceChildren(...l.slice(0, 40).map((f) => ligne(f.icone, f.titre, f.sous, f.ou, () => { c.fermerFiche(); f.ouvrir(); }, f.image)));
    if (!champ.value.trim()) liste.append(el("p", { className: "sous", textContent: "Tape quelques lettres : je cherche dans toute l'app." }));
    else if (!l.length) liste.append(el("p", { className: "sous", textContent: "Rien trouvé." }),
      el("button", { type: "button", textContent: `＋ Ajouter « ${champ.value.trim()} »`, onclick: () => { const t = champ.value.trim(); c.fermerFiche(); ajouter({ titre: t }); } }));
  };
  champ.addEventListener("input", dessiner);
  c.ouvrirFeuille([el("h3", { textContent: "Rechercher partout" }), champ, liste, el("button", { type: "button", textContent: "Fermer", onclick: c.fermerFiche })], () => champ.blur());
  dessiner();
}

// ---------- Ajouter ----------
// lien : une adresse reçue d'une autre app. Elle est gardée dans la fiche (commentaire ou texte).
export function ajouter({ titre = "", lien = "" } = {}) {
  const { el } = c, moi = c.moi().uid;
  const champ = el("input", { value: titre, placeholder: "Un film, un resto, une envie…", autocomplete: "off", maxLength: 120, enterKeyHint: "search", ariaLabel: "Quoi ajouter ?", autofocus: !titre });
  const liste = el("div", { className: "resultats" });
  const base = (t, plus) => ({ titre: t, ...plus, auteur: moi, cree: Date.now() });
  // Range la fiche, puis un message permet d'y aller.
  const ranger = (cle, nom, doc) => {
    const col = c.collection(cle), deja = c.deja(cle, doc.titre);
    c.fermerFiche();
    if (deja) return c.toast(`« ${doc.titre} » est déjà dans ${nom}`, () => c.allerA(cle, deja.titre));
    c.ecrire(store.creer(col, doc));
    c.toast(`Rangé dans ${nom} ♥`, () => c.allerA(cle, doc.titre));
  };
  const film = (f) => { const serie = f.tmdbType === "tv"; return ligne("🎬", f.titre, [f.annee, f.genre].filter(Boolean).join(" · "), serie ? "Séries" : "Films", () => ranger(serie ? "series" : "films", serie ? "Séries" : "Films",
    base(tmdb.nettoyer(f.titre), { details: [f.annee, f.genre].filter(Boolean).join(" · "), commentaire: lien, tmdbId: f.tmdbId, tmdbType: f.tmdbType, poster: f.poster, annee: f.annee, genres: f.genres, serie, vu: false, envie: {}, ratings: {} })), f.poster); };
  const resto = (l) => ligne("🍽️", l.titre, [l.type, l.adresse].filter(Boolean).join(" · "), "Restos", () => ranger("restos", "Restos",
    base(tmdb.nettoyer(l.titre), { details: l.adresse, commentaire: lien, emoji: "", tags: [], lat: l.lat, lon: l.lon, osm: l.osm, ratings: {} })));
  const endroit = (l) => ligne(l.emoji, l.titre, l.lieu, "Endroits", () => ranger("endroits", "Endroits",
    base(l.titre, { lieu: l.lieu, emoji: l.emoji, lat: l.lat, lon: l.lon, vu: false, jour: "", commentaire: lien, ratings: {} })));
  // Ce qui marche pour n'importe quel texte, même sans réseau.
  const simples = (t) => [
    lien ? null : ligne("✅", t, "", "À faire", () => ranger("envies", "À faire", base(t, { fait: false }))),
    ligne("📝", t, lien, "Notes", () => ranger("notes", "Notes", base(t, { texte: lien }))),
    ligne("🍽️", t, "Sans adresse", "Restos", () => ranger("restos", "Restos", base(t, { details: "", commentaire: lien, emoji: "", tags: [], ratings: {} }))),
    ligne("🍳", t, lien ? "Je lis la recette et ses ingrédients" : "", "Plats maison", () => (lien ? (c.fermerFiche(), c.recette({ titre: titre ? t : "", lien }))
      : ranger("plats", "Plats maison", base(t, { ingredients: "", commentaire: "", emoji: "", semaine: false, ratings: {} })))),
    lien ? null : ligne("🛒", t, "", "Courses", () => { c.fermerFiche(); c.ajouterCourse(t); c.toast("Ajouté à la liste de courses 🛒"); }),
  ].filter(Boolean);

  let minuteur = null, requete = null;
  const dessiner = (trouves = [], etat = "") => {
    const t = tmdb.nettoyer(champ.value);
    if (!t) return liste.replaceChildren(el("p", { className: "sous", textContent: lien ? "Donne-lui un nom, et choisis où le ranger." : "Je cherche où le ranger pendant que tu tapes." }));
    // Un titre exact passe devant tout le reste.
    const [exacts, autres] = [trouves.filter((x) => simple(x.titre) === simple(t)), trouves.filter((x) => simple(x.titre) !== simple(t))];
    const tous = [...exacts, ...autres].map((x) => x.ligne);
    liste.replaceChildren(...(tous.length ? [el("b", { className: "libelle-classement", textContent: "J'ai trouvé" }), ...tous] : []),
      ...(etat ? [el("p", { className: "sous" + (etat === "Je cherche…" ? " chargeur" : ""), textContent: etat })] : []),
      el("b", { className: "libelle-classement", textContent: `Ranger « ${t} » dans` }), ...simples(t));
  };
  const chercher = () => {
    clearTimeout(minuteur); requete?.abort();
    const t = tmdb.nettoyer(champ.value);
    if (t.length < 2) return dessiner();
    dessiner([], "Je cherche…");
    minuteur = setTimeout(async () => {
      const r = (requete = new AbortController());
      const l = await Promise.allSettled([tmdb.actif ? tmdb.chercher(t, r.signal) : [], lieux.chercher(t, r.signal), lieux.chercherEndroits(t, r.signal)]);
      if (r.signal.aborted || !liste.isConnected) return;
      const [films, restos, endroits] = l.map((x) => (x.status === "fulfilled" ? x.value : []));
      const trouves = [...films.slice(0, 3).map((f) => ({ titre: f.titre, ligne: film(f) })), ...restos.slice(0, 3).map((f) => ({ titre: f.titre, ligne: resto(f) })), ...endroits.slice(0, 2).map((f) => ({ titre: f.titre, ligne: endroit(f) }))];
      dessiner(trouves, l.every((x) => x.status === "rejected") ? "Pas de réseau : je ne peux pas chercher." : "");
    }, 350);
  };
  champ.addEventListener("input", chercher);
  c.ouvrirFeuille([el("h3", { textContent: "Ajouter n'importe quoi", tabIndex: -1, autofocus: !!titre }),
    ...(lien ? [el("p", { className: "lien-recu", textContent: "🔗 " + lien })] : []),
    champ, liste, el("button", { type: "button", textContent: "Annuler", onclick: c.fermerFiche })], () => champ.blur());
  chercher();
}

// Ce que l'autre app a envoyé : { titre, lien }. Maps, Instagram, YouTube… mettent souvent l'adresse au milieu du texte.
export function lirePartage(recherche) {
  const p = new URLSearchParams(recherche);
  if (!p.has("partage")) return null;
  const texte = [p.get("title"), p.get("text"), p.get("url")].filter(Boolean).join("\n");
  const lien = texte.match(/https?:\/\/[^\s<>"]+/)?.[0] || "";
  const titre = tmdb.nettoyer(texte.split("\n").map((l) => l.replace(/https?:\/\/\S+/g, "").trim()).find(Boolean) || "").slice(0, 120);
  return titre || lien ? { titre, lien } : null;
}
