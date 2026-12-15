// Recherche de restos avec Photon (photon.komoot.io), gratuit et sans clé.
// Les données viennent d'OpenStreetMap (© les contributeurs OpenStreetMap).

const TYPES = { restaurant: "Restaurant", cafe: "Café", fast_food: "Fast-food", bar: "Bar", pub: "Pub",
  ice_cream: "Glacier", food_court: "Aire de restauration", biergarten: "Brasserie", bakery: "Boulangerie", pastry: "Pâtisserie" };
const FILTRES = ["amenity:restaurant", "amenity:cafe", "amenity:fast_food", "amenity:bar", "amenity:pub",
  "amenity:ice_cream", "amenity:food_court", "amenity:biergarten", "shop:bakery", "shop:pastry"];

// Renvoie au plus 8 lieux : { titre, adresse, type, lat, lon, osm }
export async function chercher(texte, signal) {
  const url = new URL("https://photon.komoot.io/api/");
  url.searchParams.set("q", texte);
  url.searchParams.set("lang", "fr");
  url.searchParams.set("limit", "8");
  // Résultats en France d'abord (centre de la France), sans exclure le reste du monde.
  url.searchParams.set("lat", "46.6"); url.searchParams.set("lon", "2.4"); url.searchParams.set("zoom", "5");
  for (const f of FILTRES) url.searchParams.append("osm_tag", f);
  const rep = await fetch(url, { signal });
  if (!rep.ok) throw new Error("Photon " + rep.status);
  const { features = [] } = await rep.json();
  return features.filter((f) => f.properties?.name).map(({ properties: p, geometry: g }) => ({
    titre: p.name,
    adresse: [[p.housenumber, p.street].filter(Boolean).join(" "), [p.postcode, p.city || p.town || p.village].filter(Boolean).join(" ")].filter(Boolean).join(", "),
    type: TYPES[p.osm_value] || "",
    lat: g?.coordinates?.[1] ?? null,
    lon: g?.coordinates?.[0] ?? null,
    osm: p.osm_type && p.osm_id ? p.osm_type + p.osm_id : "",
  }));
}

// Lien qui ouvre le resto dans Google Maps (ou l'app Plans/Maps du téléphone).
export const lienCarte = (item) => "https://www.google.com/maps/search/?api=1&query="
  + encodeURIComponent([item.titre, item.details].filter(Boolean).join(", "));
