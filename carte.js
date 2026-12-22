// Le fond de carte de « Nos endroits » : la bibliothèque MapLibre (maplibre.js, chargée seulement quand on ouvre la page)
// et les cartes d'OpenFreeMap, gratuites et sans clé (données © les contributeurs OpenStreetMap).
const TUILES = "https://tiles.openfreemap.org";

let chargement = null;
export function charger() {
  return (chargement ||= new Promise((ok, rate) => {
    document.head.append(Object.assign(document.createElement("link"), { rel: "stylesheet", href: "maplibre.css" }));
    const s = Object.assign(document.createElement("script"), { src: "maplibre.js" });
    s.onload = () => ok(globalThis.maplibregl);
    s.onerror = () => { chargement = null; s.remove(); rate(new Error("carte")); };   // sans réseau : on réessaiera
    document.head.append(s);
  }));
}

// Clair ou sombre, d'après la couleur des cartes du thème.
const variable = (nom) => getComputedStyle(document.documentElement).getPropertyValue(nom).trim();
export function estSombre() {
  const h = variable("--carte").replace("#", "");
  const [r, v, b] = h.length === 3 ? [...h].map((x) => parseInt(x + x, 16)) : [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  return r + v + b < 380;
}

const CLAIR = { terre: "#fffaf6", eau: "#cfe6f0", vert: "#eaf3e2", ville: "#f8e9e5", bati: "#f1dfdb", route: "#ffffff", contour: "#eed8d3", autoroute: "#ffd9b8", rail: "#e3cfca",
  pays: "#d3a5b0", region: "#ead0d5", motPays: "#a57f89", mot: "#5f5056", motEau: "#6f9fb3", halo: "#ffffff" };
const SOMBRE = { terre: "#2a2226", eau: "#1b2c38", vert: "#28302a", ville: "#33292d", bati: "#3b3035", route: "#4a3d42", contour: "#2a2226", autoroute: "#6b4f42", rail: "#43373c",
  pays: "#7d5f68", region: "#48393f", motPays: "#b896a0", mot: "#d8c9ce", motEau: "#7ba3b5", halo: "#1c1518" };

// Le style : ce qu'on dessine, dans quel ordre, aux couleurs de l'app. Les noms sont en français quand ils existent.
export function style(sombre = estSombre()) {
  const k = sombre ? SOMBRE : CLAIR;
  const nom = ["coalesce", ["get", "name:fr"], ["get", "name:latin"], ["get", "name"]];
  const large = (...paliers) => ["interpolate", ["exponential", 1.5], ["zoom"], ...paliers];
  const surface = (id, couche, couleur, reste = {}) => ({ id, type: "fill", source: "osm", "source-layer": couche, paint: { "fill-color": couleur }, ...reste });
  const trait = (id, couche, couleur, largeur, reste = {}) => ({ id, type: "line", source: "osm", "source-layer": couche,
    layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": couleur, "line-width": largeur, ...(reste.dessin || {}) }, ...reste.regles });
  const mot = (id, couche, couleur, taille, reste = {}) => ({ id, type: "symbol", source: "osm", "source-layer": couche,
    layout: { "text-field": nom, "text-font": ["Noto Sans Regular"], "text-size": taille, "text-max-width": 8, ...(reste.mise || {}) },
    paint: { "text-color": couleur, "text-halo-color": k.halo, "text-halo-width": 1.4 }, ...reste.regles });
  const classe = (...l) => ["match", ["get", "class"], l, true, false];
  const frontiere = ["all", ["!=", ["get", "maritime"], 1], ["==", ["get", "admin_level"], 2]];
  return {
    version: 8,
    sources: { osm: { type: "vector", url: TUILES + "/planet" } },
    glyphs: TUILES + "/fonts/{fontstack}/{range}.pbf",
    layers: [
      { id: "terre", type: "background", paint: { "background-color": k.terre } },
      surface("bois", "landcover", k.vert, { minzoom: 7, filter: classe("wood", "grass") }),
      surface("parcs", "park", k.vert, { minzoom: 9 }),
      surface("quartiers", "landuse", k.ville, { filter: classe("residential") }),
      surface("eau", "water", k.eau, { filter: ["!=", ["get", "brunnel"], "tunnel"] }),
      trait("rivieres", "waterway", k.eau, large(5, .8, 12, 2, 16, 6)),
      surface("batiments", "building", k.bati, { minzoom: 14 }),
      trait("rails", "transportation", k.rail, 1, { regles: { minzoom: 12, filter: classe("rail") } }),
      trait("chemins", "transportation", k.contour, 1, { regles: { minzoom: 15, filter: classe("path") }, dessin: { "line-dasharray": [2, 2] } }),
      trait("rues-contour", "transportation", k.contour, large(12, 1.5, 15, 7, 18, 26), { regles: { minzoom: 12, filter: classe("minor", "service") } }),
      trait("routes-contour", "transportation", k.contour, large(7, 1, 12, 5, 15, 11, 18, 34), { regles: { minzoom: 7, filter: classe("primary", "secondary", "tertiary", "trunk") } }),
      trait("rues", "transportation", k.route, large(12, .5, 15, 5, 18, 22), { regles: { minzoom: 12, filter: classe("minor", "service") } }),
      trait("routes", "transportation", k.route, large(10, .6, 12, 3, 15, 9, 18, 30), { regles: { minzoom: 10, filter: classe("primary", "secondary", "tertiary", "trunk") } }),
      trait("autoroutes", "transportation", k.autoroute, large(6, .7, 10, 2, 15, 9, 18, 30), { regles: { minzoom: 6, filter: classe("motorway") } }),
      trait("regions", "boundary", k.region, 1, { regles: { minzoom: 5, filter: ["all", ["!=", ["get", "maritime"], 1], ["==", ["get", "admin_level"], 4]] }, dessin: { "line-dasharray": [3, 2] } }),
      trait("frontieres", "boundary", k.pays, large(3, 1, 10, 2.5), { regles: { filter: frontiere } }),
      mot("noms-rues", "transportation_name", k.mot, 11, { regles: { minzoom: 14 }, mise: { "symbol-placement": "line" } }),
      mot("noms-eau", "water_name", k.motEau, 11, { regles: { filter: ["==", ["geometry-type"], "Point"] }, mise: { "text-font": ["Noto Sans Italic"] } }),
      mot("quartiers-noms", "place", k.motPays, 11, { regles: { minzoom: 12, filter: classe("suburb", "neighbourhood", "quarter", "island") } }),
      mot("villages", "place", k.mot, 11.5, { regles: { minzoom: 10, filter: classe("village", "hamlet") } }),
      mot("bourgs", "place", k.mot, 12, { regles: { minzoom: 7.5, filter: classe("town") } }),
      mot("villes", "place", k.mot, ["interpolate", ["linear"], ["zoom"], 4, 11, 10, 16], { regles: { minzoom: 3, filter: classe("city") }, mise: { "symbol-sort-key": ["get", "rank"] } }),
      mot("pays", "place", k.motPays, ["interpolate", ["linear"], ["zoom"], 2, 9.5, 6, 14], { regles: { maxzoom: 7.5, filter: ["all", classe("country"), ["any", ["<=", ["get", "rank"], 4], [">=", ["zoom"], 5]]] },
        mise: { "text-font": ["Noto Sans Bold"], "text-transform": "uppercase", "text-letter-spacing": .08, "symbol-sort-key": ["get", "rank"] } }),
    ],
  };
}

// Une carte plate, le nord toujours en haut. La mention « © OpenStreetMap » est obligatoire : elle est dans endroits.js.
export function creer(boite, options = {}) {
  const map = new globalThis.maplibregl.Map({ container: boite, style: style(), attributionControl: false, dragRotate: false, pitchWithRotate: false, touchPitch: false,
    maxZoom: 18, minZoom: 1, center: [2.4, 46.6], zoom: 4, ...options });
  map.touchZoomRotate.disableRotation();
  map.keyboard.disableRotation();
  map.on("error", () => {});   // une tuile qui manque (réseau coupé) ne doit rien bloquer
  return map;
}
