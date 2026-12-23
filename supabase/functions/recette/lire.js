// Trouve la recette dans le code d'une page. Presque tous les sites de cuisine la décrivent pour Google, dans un bloc « ld+json ».
const ENTITES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", eacute: "é", egrave: "è", ecirc: "ê", agrave: "à", acirc: "â", ccedil: "ç", ocirc: "ô", icirc: "î", ucirc: "û", ugrave: "ù", iuml: "ï", oelig: "œ", deg: "°", frac12: "½", frac14: "¼", frac34: "¾", rsquo: "’", hellip: "…" };
const caractere = (n) => (n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : "");
const entites = (t) => t.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (tout, x) => x[0] !== "#" ? ENTITES[x.toLowerCase()] ?? tout : caractere(/^#x/i.test(x) ? parseInt(x.slice(2), 16) : parseInt(x.slice(1), 10)));
export const propre = (t, max = 200) => entites(entites(String(t ?? ""))).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, max);

const estRecette = (o) => [o["@type"]].flat().some((t) => /(^|[/:])Recipe$/.test(String(t)));
function chercher(o, fond = 0) {
  if (!o || typeof o !== "object" || fond > 8) return null;
  if (!Array.isArray(o) && estRecette(o)) return o;
  for (const v of Object.values(o)) { const r = chercher(v, fond + 1); if (r) return r; }
  return null;
}
// « PT1H20M » → « 1 h 20 »
export function duree(t) {
  const m = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:[\d.]+S)?)?$/i.exec(String(t || "").trim());
  const total = m ? (Number(m[1] || 0) * 24 + Number(m[2] || 0)) * 60 + Number(m[3] || 0) : 0;
  const h = Math.floor(total / 60), min = total % 60;
  return !total ? "" : !h ? `${min} min` : min ? `${h} h ${String(min).padStart(2, "0")}` : `${h} h`;
}

// { titre, ingredients: [], temps, portions } ou null.
export function lireRecette(html) {
  for (const [, bloc] of html.matchAll(/<script[^>]*type\s*=\s*["']?application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    let donnees;
    // Certains sites laissent de vrais retours à la ligne dans les textes : interdit en JSON, on les remplace.
    try { donnees = JSON.parse(bloc.replace(/^\s*(<!--|\/\/<!\[CDATA\[)|(-->|\/\/\]\]>)\s*$/g, "").replace(/[\u0000-\u001f]+/g, " ")); } catch { continue; }
    const r = chercher(donnees);
    if (!r) continue;
    const ingredients = [r.recipeIngredient ?? r.ingredients ?? []].flat().map((i) => propre(i)).filter(Boolean).slice(0, 80);
    if (!ingredients.length) continue;
    const portions = propre([r.recipeYield ?? ""].flat().sort((a, b) => String(b).length - String(a).length)[0], 40);
    return { titre: propre(r.name, 120), ingredients: [...new Set(ingredients)], temps: duree(r.totalTime) || duree(r.cookTime) || duree(r.prepTime), portions: /^\d+$/.test(portions) ? `${portions} personne${portions === "1" ? "" : "s"}` : portions };
  }
  return null;
}
