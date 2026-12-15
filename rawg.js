// Recherche de jeux vidéo avec RAWG (rawg.io), gratuit.
// Colle ta clé RAWG entre les guillemets (rawg.io/apidocs > « Get API Key »).
export const RAWG_CLE = "A_REMPLACER";

export const actif = RAWG_CLE !== "A_REMPLACER" && RAWG_CLE.trim() !== "";

async function appel(chemin, params = {}, signal) {
  const url = new URL("https://api.rawg.io/api/" + chemin);
  url.search = new URLSearchParams({ key: RAWG_CLE, ...params });
  const rep = await fetch(url, { signal });
  if (!rep.ok) throw new Error("RAWG " + rep.status);
  return rep.json();
}

// Image plus légère (RAWG sait la redimensionner).
const petite = (u) => (u || "").replace("/media/games/", "/media/resize/640/-/games/").replace("/media/screenshots/", "/media/resize/640/-/screenshots/");

// Renvoie au plus 8 jeux : { rawgId, titre, annee, poster, plateformes, surSteam }
// Si rien n'est trouvé, on réessaie sans accents puis en enlevant les derniers mots.
export async function chercher(texte, signal, nettoyer = (t) => t.trim()) {
  const propre = nettoyer(texte);
  const essais = [propre, propre.normalize("NFD").replace(/[̀-ͯ]/g, "")];
  const mots = propre.split(" ");
  for (let n = mots.length - 1; n >= 1; n--) essais.push(mots.slice(0, n).join(" "));
  for (const essai of [...new Set(essais)]) {
    if (essai.length < 2) continue;
    const { results = [] } = await appel("games", { search: essai, page_size: "8" }, signal);
    if (results.length) return results.map((g) => ({
      rawgId: g.id,
      titre: g.name || "",
      annee: (g.released || "").slice(0, 4),
      poster: petite(g.background_image),
      plateformes: (g.parent_platforms || g.platforms || []).map((p) => p.platform?.name).filter(Boolean),
      surSteam: (g.stores || []).some((s) => s.store?.slug === "steam"),
    }));
  }
  return [];
}

// Lien direct vers la page Steam du jeu (ou "" si le jeu n'y est pas).
export async function lienSteam(rawgId) {
  const { results = [] } = await appel(`games/${rawgId}/stores`);
  const s = results.find((x) => /store\.steampowered\.com/.test(x.url || ""));
  return s ? s.url : "";
}
// Recherche Steam par nom, quand on n'a pas le lien direct.
export const rechercheSteam = (titre) => "https://store.steampowered.com/search/?term=" + encodeURIComponent(titre);
