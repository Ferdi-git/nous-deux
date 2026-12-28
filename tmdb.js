// Recherche de films et séries avec TMDB (themoviedb.org).
// Colle ta clé TMDB entre les guillemets : la "Clé d'API" (courte) ou le "Jeton d'accès en lecture" (très long).
export const TMDB_CLE = "b13ef9d4b73b8b72fc399ffe61a50fa2";

export const actif = TMDB_CLE !== "A_REMPLACER" && TMDB_CLE.trim() !== "";
const IMAGES = "https://image.tmdb.org/t/p/w185";
// Pour le mur d'affiches (films, séries).
export const MOYENNE = (poster) => (poster || "").replace("/w185/", "/w342/");
export const GRANDE = (poster) => (poster || "").replace("/w185/", "/w500/");
const LOGOS = "https://image.tmdb.org/t/p/w92";

async function appel(chemin, params = {}, signal) {
  const url = new URL("https://api.themoviedb.org/3/" + chemin);
  url.search = new URLSearchParams({ language: "fr-FR", ...params });
  const options = { signal, headers: { accept: "application/json" } };
  if (TMDB_CLE.startsWith("eyJ")) options.headers.Authorization = "Bearer " + TMDB_CLE; // jeton long
  else url.searchParams.set("api_key", TMDB_CLE);                                       // clé courte
  const rep = await fetch(url, options);
  if (!rep.ok) throw new Error("TMDB " + rep.status);
  return rep.json();
}

// Nettoie un texte collé depuis Notes : espaces invisibles, apostrophes courbes, espaces en trop.
export const nettoyer = (t) => (t || "")
  .replace(/[​-‍⁠﻿]/g, "")
  .replace(/[  -   　\s]+/g, " ")
  .replace(/[’‘`´]/g, "'").replace(/[“”«»]/g, "\"")
  .trim();
// Sans accents, en minuscules : « Sébastien » = « sebastien ».
export const simple = (t) => nettoyer(t).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// Genres TMDB (films et séries), en français.
const GENRES = { 28: "Action", 12: "Aventure", 16: "Animation", 35: "Comédie", 80: "Crime", 99: "Documentaire", 18: "Drame",
  10751: "Familial", 14: "Fantastique", 36: "Histoire", 27: "Horreur", 10402: "Musique", 9648: "Mystère", 10749: "Romance",
  878: "Science-fiction", 10770: "Téléfilm", 53: "Thriller", 10752: "Guerre", 37: "Western",
  10759: "Action", 10762: "Enfants", 10763: "Info", 10764: "Téléréalité", 10765: "Science-fiction", 10766: "Feuilleton", 10767: "Talk-show", 10768: "Guerre" };
const nomsGenres = (ids) => [...new Set((ids || []).map((g) => GENRES[g?.id ?? g]).filter(Boolean))].slice(0, 3);

// L'app n'affiche que 6 catégories. Les genres précis de TMDB restent enregistrés avec chaque film.
export const CATEGORIES = ["Drôle", "Action", "Frissons", "Émotion", "Animation", "Docu"];
const VERS_CATEGORIE = { "Comédie": "Drôle", "Téléréalité": "Drôle", "Talk-show": "Drôle",
  "Action": "Action", "Aventure": "Action", "Science-fiction": "Action", "Fantastique": "Action", "Guerre": "Action", "Western": "Action",
  "Horreur": "Frissons", "Thriller": "Frissons", "Crime": "Frissons", "Mystère": "Frissons",
  "Drame": "Émotion", "Romance": "Émotion", "Familial": "Émotion", "Histoire": "Émotion", "Musique": "Émotion", "Feuilleton": "Émotion", "Enfants": "Émotion", "Téléfilm": "Émotion",
  "Animation": "Animation", "Documentaire": "Docu", "Info": "Docu" };
export const enCategories = (genres) => [...new Set((genres || []).map((g) => VERS_CATEGORIE[g]).filter(Boolean))];

const versFiche = (r) => ({
  tmdbId: r.id,
  tmdbType: r.media_type,
  titre: r.title || r.name || "",
  annee: (r.release_date || r.first_air_date || "").slice(0, 4),
  poster: r.poster_path ? IMAGES + r.poster_path : "",
  genre: r.media_type === "tv" ? "Série" : "Film",
  genres: nomsGenres(r.genre_ids),
});

async function une(texte, signal) {
  const { results = [] } = await appel("search/multi", { query: texte, include_adult: "false", page: "1" }, signal);
  return results.filter((r) => r.media_type === "movie" || r.media_type === "tv");
}

// Ressemblance entre deux textes (0 à 1), par morceaux de 3 lettres : supporte les fautes de frappe.
function ressemblance(a, b) {
  const tri = (t) => { const x = `  ${simple(t).replace(/²/g, " 2").replace(/³/g, " 3").replace(/[^a-z0-9 ]/g, " ").replace(/ +/g, " ")} `; const m = new Map(); for (let i = 0; i < x.length - 2; i++) { const k = x.slice(i, i + 3); m.set(k, (m.get(k) || 0) + 1); } return m; };
  const A = tri(a), B = tri(b);
  let commun = 0, na = 0, nb = 0;
  for (const v of A.values()) na += v;
  for (const v of B.values()) nb += v;
  for (const [k, v] of A) commun += Math.min(v, B.get(k) || 0);
  return na + nb ? (2 * commun) / (na + nb) : 0;
}

// Variantes d'un titre mal tapé : sans accents, œ → oe, pluriels enlevés (« eyes » → « eye »),
// « 3 » → « ³ », et en enlevant des mots à la fin (« Belle de Mamoru Hosoda » → « Belle »).
function variantes(propre) {
  const v = [propre];
  const sansAccents = propre.normalize("NFD").replace(/[̀-ͯ]/g, "");
  v.push(sansAccents, propre.replace(/œ/g, "oe").replace(/Œ/g, "Oe"), propre.replace(/oe/gi, "œ"));
  v.push(sansAccents.split(" ").map((m) => (m.length > 3 && /s$/i.test(m) ? m.slice(0, -1) : m)).join(" "));
  v.push(propre.replace(/\s*\b([23])\b/g, (_, n) => (n === "2" ? "²" : "³")));
  const mots = sansAccents.split(" ");
  // « Film de Réalisateur » : on cherche aussi juste le titre.
  const de = mots.findIndex((m, i) => i > 0 && /^(de|by|par|of)$/i.test(m));
  if (de > 0) v.push(mots.slice(0, de).join(" "));
  for (let n = mots.length - 1; n >= 1; n--) v.push(mots.slice(0, n).join(" "));
  return [...new Set(v.map((x) => x.trim()))].filter((x) => x.length >= 2 && !/^(le|la|les|l'|un|une|the|a|de|des)$/i.test(x)).slice(0, 8);
}

// Renvoie au plus 8 résultats : { tmdbId, tmdbType, titre, annee, poster, genre, genres }
// Toutes les variantes sont cherchées EN MÊME TEMPS (beaucoup plus rapide), puis on classe
// les résultats par ressemblance avec ce qui a été tapé, et par popularité.
export async function chercher(texte, signal) {
  const propre = nettoyer(texte);
  const essais = variantes(propre);
  const sauf = (p) => p.catch((err) => { if (err.name === "AbortError") throw err; return []; });
  // « Belle de Mamoru Hosoda » : on cherche aussi les films de la personne citée, pour les mettre en premier.
  const mots = propre.split(" ");
  const de = mots.findIndex((m, i) => i > 0 && /^(de|by|par|of)$/i.test(m));
  const auteur = de > 0 && de < mots.length - 1 ? sauf((async () => {
    const { results = [] } = await appel("search/person", { query: mots.slice(de + 1).join(" ") }, signal);
    if (!results.length) return [];
    const { cast = [], crew = [] } = await appel(`person/${results[0].id}/combined_credits`, {}, signal);
    return [...cast, ...crew].map((r) => r.media_type + r.id);
  })()) : Promise.resolve([]);
  const [lots, deLui] = await Promise.all([Promise.all(essais.map((e, n) => sauf(une(e, signal)).then((l) => l.map((r) => [r, n])))), auteur]);
  const siens = new Set(deLui);
  const parId = new Map();
  for (const [r, n] of lots.flat()) {
    const cle = r.media_type + r.id;
    const titres = [r.title, r.name, r.original_title, r.original_name].filter(Boolean);
    const proche = Math.max(...titres.map((t) => ressemblance(propre, t)));
    const score = proche * 3 + (n === 0 ? 0.6 : 0) + (siens.has(cle) ? 2 : 0) + Math.min(1, Math.log10(1 + (r.popularity || 0)) / 3) * 0.6;
    if (!parId.has(cle) || parId.get(cle).score < score) parId.set(cle, { r, score });
  }
  return [...parId.values()].sort((a, b) => b.score - a.score).slice(0, 8).map((x) => versFiche(x.r));
}

// Détails d'un film ou d'une série : la saga (trilogie…) et les genres.
export async function details(tmdbType, tmdbId) {
  const d = await appel((tmdbType === "tv" ? "tv/" : "movie/") + tmdbId);
  return {
    saga: d.belongs_to_collection ? { id: d.belongs_to_collection.id, nom: d.belongs_to_collection.name } : null,
    genres: nomsGenres(d.genres),
  };
}

// Tous les films d'une saga TMDB (pour montrer ceux qui manquent).
export async function filmsDeLaSaga(id) {
  const d = await appel("collection/" + id);
  return (d.parts || []).map((r) => versFiche({ ...r, media_type: "movie" }))
    .sort((a, b) => (a.annee || "9999").localeCompare(b.annee || "9999"));
}

// Où regarder en France (données JustWatch via TMDB). Seulement des services légaux.
export async function plateformes(tmdbType, tmdbId) {
  const { results = {} } = await appel(`${tmdbType === "tv" ? "tv" : "movie"}/${tmdbId}/watch/providers`, {});
  const fr = results.FR || {};
  const liste = (cle) => (fr[cle] || []).map((p) => ({ nom: p.provider_name, logo: p.logo_path ? LOGOS + p.logo_path : "" }));
  const vus = new Set();
  const sansDoublon = (l) => l.filter((p) => !vus.has(p.nom) && vus.add(p.nom));
  return {
    lien: fr.link || "",
    gratuit: sansDoublon([...liste("free"), ...liste("ads")]),
    abonnement: sansDoublon(liste("flatrate")),
    location: sansDoublon(liste("rent")),
    achat: sansDoublon(liste("buy")),
  };
}
