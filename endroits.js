// Endroits : une carte de là où l'on est allés et de là où l'on veut aller, avec la liste dessous.
// Collection "endroits" : { titre, lieu, emoji, lat, lon, vu, jour: "AAAA-MM-JJ" ou "", commentaire, ratings: { uid: 1 à 5 }, auteur, cree }.
// vu = on y est allés ; sinon c'est une envie. Le fond de carte est dans carte.js, la recherche de lieux dans lieux.js.
import * as store from "./store.js";
import * as lieux from "./lieux.js";
import * as carte from "./carte.js";

let c = null;
let choix = 0;              // 0 = tous, 1 = visités, 2 = envies
let ouvert = null;          // id de l'endroit montré dans la bulle
let boite = null;           // le cadre de la carte : gardé d'un affichage à l'autre, pour ne pas la recharger
let map = null, sombre = null, cadrage = "", marqueurs = [];
export const init = (outils) => { c = outils; };

const SENS = ["Tous", "Visités", "Envies"];
const EMOJIS = [..."📍🌆🌊🌲🌳🌷🌞🌋🏰⛪🗼🎡🎄🛶🚲🍷🍕🎭🦁🐠💧📸♥"].concat(["🏔️", "🏖️", "🏝️", "🏙️", "🏘️", "🏛️", "🏞️", "⛷️", "🏕️"]);
const AGRANDIR = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/></svg>';
const REDUIRE = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';

const deux = (n) => String(n).padStart(2, "0");
const aujourdhui = () => { const d = new Date(); return `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`; };
const estJour = (j) => /^\d{4}-\d{2}-\d{2}$/.test(j || "");
const moisDe = (j) => { const [a, m] = j.split("-").map(Number); return new Date(a, m - 1, 1).toLocaleDateString("fr-FR", { month: "long", year: "numeric" }); };
const statut = (e) => (!e.vu ? "On veut y aller" : estJour(e.jour) ? "Visité en " + moisDe(e.jour) : "Visité");
const moyenne = (e) => {
  const v = Object.values(e.ratings || {}).filter(Boolean);
  return v.length ? (Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 2) / 2).toLocaleString("fr-FR") + " ★" : "";
};
const tous = () => c.liste() || [];
// Les visites les plus récentes d'abord, puis les envies les plus récentes.
const affiches = () => tous().filter((e) => !choix || !!e.vu === (choix === 1))
  .sort((a, b) => !!b.vu - !!a.vu || (b.vu ? (b.jour || "").localeCompare(a.jour || "") : 0) || (b.cree || 0) - (a.cree || 0));

// ---------- La page ----------
export function afficher(liste, animer) {
  const { el } = c;
  boite ||= creerCadre();
  const l = tous();
  const nb = [l.length, l.filter((e) => e.vu).length, l.filter((e) => !e.vu).length];
  const inter = el("div", { className: "filtres filtre-endroits" }, ...SENS.map((nom, i) => el("button", { type: "button", className: i === choix ? "actif" : "",
    ariaPressed: String(i === choix), onclick: () => { choix = i; ouvert = null; afficher(liste, false); } }, nom, el("span", { className: "compte", textContent: nb[i] }))));
  inter.style.setProperty("--pos", choix);
  const visibles = affiches();
  const lignes = visibles.map((e) => ligne(e));
  if (!lignes.length && c.liste()) lignes.push(el("p", { className: "rien", textContent: [
    "Aucun endroit pour l'instant. Touche ＋ pour ajouter un endroit où vous êtes allés, ou un où vous voulez aller.",
    "Aucun endroit visité pour l'instant.", "Aucune envie pour l'instant. Où voulez-vous aller ?"][choix] }));

  liste.classList.toggle("anim", animer);
  // La carte reste en place : la retirer couperait un geste en cours.
  if (boite.parentNode === liste) {
    for (const n of [...liste.children]) if (n !== boite) n.remove();
    liste.prepend(inter); liste.append(...lignes);
  } else liste.replaceChildren(inter, boite, ...lignes);
  if (ouvert && !visibles.some((e) => e.id === ouvert)) ouvert = null;
  majCarte();
}

// Une ligne de la liste ; la même sert de bulle sur la carte.
function ligne(e) {
  const { el } = c;
  const note = moyenne(e);
  const n = el("div", { className: "carte lieu" + (c.estNouveau(e) ? " nouvelle" : "") },
    el("button", { type: "button", className: "ouvrir-lieu", ariaLabel: `Ouvrir ${e.titre}`, onclick: () => ouvrir(e) }),
    el("span", { className: "rond-lieu", textContent: e.emoji || "📍" }),
    el("div", {}, el("h2", { textContent: e.titre }), e.lieu ? el("div", { className: "sous", textContent: e.lieu }) : null,
      el("small", { className: "quand" + (e.vu ? "" : " veut"), textContent: statut(e) })),
    e.vu ? (note ? el("span", { className: "badge", textContent: note }) : el("span")) : c.avatar(e.auteur));
  if (!e.vu) n.append(el("button", { type: "button", className: "y-est", textContent: "✓ On y est allés !", onclick: () => ouvrir(e, true) }));
  if (c.estNouveau(e)) n.append(el("span", { className: "nouveau", textContent: "nouveau" }));
  return n;
}

// ---------- La carte ----------
const credit = () => c.el("a", { className: "credit-carte", href: "https://www.openstreetmap.org/copyright", target: "_blank", rel: "noopener", textContent: "© OpenStreetMap · OpenFreeMap" });
function creerCadre() {
  const { el } = c;
  const bouton = el("button", { type: "button", className: "outil-carte", onclick: () => pleinEcran(!boite.classList.contains("plein")) });
  const n = el("div", { className: "cadre-carte" }, el("div", { className: "fond-carte" }),
    el("div", { className: "legende" }, el("span", {}, el("i", { className: "vu" }), "Visités"), el("span", {}, el("i"), "Envies")),
    bouton, el("p", { className: "etat-carte", textContent: "La carte arrive…" }), credit(), el("div", { className: "bulle-lieu", hidden: true }));
  bouton.innerHTML = AGRANDIR;
  bouton.ariaLabel = "Agrandir la carte";
  return n;
}
function pleinEcran(oui) {
  if (!boite || boite.classList.contains("plein") === oui) return;
  boite.classList.toggle("plein", oui);
  document.body.classList.toggle("carte-pleine", oui);
  const b = boite.querySelector(".outil-carte");
  b.innerHTML = oui ? REDUIRE : AGRANDIR;
  b.ariaLabel = oui ? "Réduire la carte" : "Agrandir la carte";
  if (map) { map.resize(); cadrer(false); }
}
// On change de rubrique : la carte reprend sa petite taille.
export const quitter = () => { pleinEcran(false); ouvert = null; };

// Montre tous les marqueurs affichés.
function cadrer(doux) {
  const l = affiches();
  if (!map || !l.length) return;
  const plein = boite.classList.contains("plein");
  const b = new globalThis.maplibregl.LngLatBounds();
  for (const e of l) b.extend([e.lon, e.lat]);
  map.fitBounds(b, { padding: { top: plein ? 130 : 105, bottom: plein ? 120 : 34, left: 40, right: 40 }, maxZoom: 11, animate: doux });
}

let demarrage = false;
async function majCarte() {
  if (!map) {
    if (demarrage) return;
    demarrage = true;
    const etat = boite.querySelector(".etat-carte");
    try {
      await carte.charger();
      if (!boite.isConnected) return;      // on a déjà changé de rubrique : ce sera pour la prochaine fois
      map = carte.creer(boite.querySelector(".fond-carte"));
      sombre = carte.estSombre();
      map.on("click", () => { ouvert = null; dessinerMarqueurs(); });
      etat.hidden = true;
    } catch (e) {
      etat.textContent = navigator.onLine ? "La carte ne s'est pas chargée. Reviens sur cette page pour réessayer." : "La carte a besoin de réseau. Vos endroits sont juste en dessous.";
      return;
    } finally { demarrage = false; }
  }
  if (sombre !== carte.estSombre()) { sombre = carte.estSombre(); map.setStyle(carte.style(sombre)); }
  const cle = choix + affiches().map((e) => `${e.id}:${e.lat},${e.lon}`).sort().join("|");
  if (cle !== cadrage) { const premier = !cadrage; cadrage = cle; map.resize(); cadrer(!premier); }
  dessinerMarqueurs();
}

function epingle(e, grosse) {
  const { el } = c;
  return el("div", { className: "epingle" + (e.vu ? " vu" : "") + (grosse ? " grosse" : "") },
    el("div", {}, el("i"), el("span", { textContent: e.emoji || "📍" }), el("b", { textContent: e.vu ? "✓" : "♥" })));
}
function dessinerMarqueurs() {
  if (!map) return;
  for (const m of marqueurs) m.remove();
  // Du nord au sud : le marqueur le plus bas passe devant, celui qu'on a touché devant tous.
  const l = affiches().sort((a, b) => (a.id === ouvert) - (b.id === ouvert) || b.lat - a.lat);
  marqueurs = l.map((e) => {
    const n = epingle(e, e.id === ouvert);
    n.ariaLabel = `${e.titre}, ${statut(e)}`;
    n.setAttribute("role", "button");
    n.tabIndex = 0;
    const montrer = (ev) => {
      ev.stopPropagation();
      ouvert = e.id;
      dessinerMarqueurs();
      map.easeTo({ center: [e.lon, e.lat], offset: [0, boite.classList.contains("plein") ? -40 : -20], duration: 350 });
    };
    n.onclick = montrer;
    n.onkeydown = (ev) => { if (ev.key === "Enter") montrer(ev); };
    return new globalThis.maplibregl.Marker({ element: n, anchor: "bottom" }).setLngLat([e.lon, e.lat]).addTo(map);
  });
  const e = l.find((x) => x.id === ouvert), bulle = boite.querySelector(".bulle-lieu");
  bulle.hidden = !e;
  bulle.replaceChildren(...(e ? [ligne(e)] : []));
}

// ---------- La fiche (nouvel endroit, ou endroit existant) ----------
export const ajouter = () => ouvrir(null);

export function ouvrir(e, yEst = false) {
  const { el } = c, moi = c.moi().uid;
  let vu = yEst || !!e?.vu;
  let jour = e?.jour || "";
  let point = e ? { lat: e.lat, lon: e.lon } : null;
  let emoji = e?.emoji || "", emojiChoisi = !!e;
  const ancienneNote = e?.ratings?.[moi] || 0;
  let note = ancienneNote;

  const nom = el("input", { value: e?.titre || "", placeholder: "Ville, plage, monument…", maxLength: 80, autocomplete: "off", enterKeyHint: "search" });
  const lieu = el("input", { value: e?.lieu || "", placeholder: "Région, pays", maxLength: 100, autocomplete: "off" });
  const mot = el("textarea", { rows: 2, value: e?.commentaire || "", maxLength: 1000 });
  const date = el("input", { type: "date", value: jour, max: aujourdhui() });
  date.onchange = () => { jour = date.value; };

  // Visité ou envie. La date et la note n'existent que pour un endroit visité.
  const puces = el("div", { className: "puces deux-puces" });
  const etoilesNote = el("div", { className: "choix" });
  const dessinerNote = () => etoilesNote.replaceChildren(...[1, 2, 3, 4, 5].map((i) => el("button", { type: "button", className: i > note ? "eteinte" : "", textContent: "★",
    ariaLabel: `${i} sur 5`, onclick: () => { note = note === i ? 0 : i; dessinerNote(); } })));
  const autres = Object.entries(e?.ratings || {}).filter(([u, n]) => u !== moi && n)
    .map(([u, n]) => el("span", { className: "note-autre" }, c.avatar(u), c.etoiles(n)));
  const visite = el("div", { className: "corps-lieu" }, el("label", {}, "Quand", date), el("div", { className: "groupe" }, "Ta note", etoilesNote, ...autres));
  const dessinerVu = () => {
    if (vu && !jour && !e?.vu) { jour = aujourdhui(); date.value = jour; }
    puces.replaceChildren(...[[false, "♥ On veut y aller"], [true, "✓ On y est allés"]].map(([v, texte]) => el("button", { type: "button", textContent: texte,
      className: v === vu ? "on" : "", ariaPressed: String(v === vu), onclick: () => { vu = v; dessinerVu(); majPetite(); } })));
    visite.hidden = !vu;
    mot.placeholder = vu ? "Votre meilleur souvenir là-bas…" : "Ce que vous voulez y faire…";
  };

  // Icône du marqueur.
  const rangee = el("div", { className: "emojis" });
  const dessinerEmojis = () => rangee.replaceChildren(...[...new Set([emoji || "📍", ...EMOJIS])].map((x) => el("button", { type: "button", textContent: x,
    className: x === (emoji || "📍") ? "on" : "", ariaLabel: "Icône " + x, onclick: () => {
      emoji = x; emojiChoisi = true;
      for (const b of rangee.children) b.className = b.textContent === x ? "on" : "";
      majPetite();
    } })));

  // Petite carte : le marqueur est fixé au milieu, et c'est la carte qui bouge dessous.
  let petite = null, deplace = false, fermee = false;
  const mire = el("div", { className: "mire" });
  const fond = el("div", { className: "fond-carte" });
  const cadre = el("div", { className: "mini-carte", hidden: !point }, fond, mire, credit());
  for (const ev of ["touchstart", "pointerdown"]) cadre.addEventListener(ev, (x) => x.stopPropagation(), { passive: true });   // sinon la fiche glisse avec la carte
  const placer = el("button", { type: "button", className: "sur-carte" });
  const majPetite = () => {
    mire.replaceChildren(epingle({ vu, emoji }));
    placer.textContent = deplace ? "✓ C'est là" : point ? "Déplacer le marqueur" : "📍 Placer le marqueur sur la carte";
    cadre.classList.toggle("active", deplace);
  };
  const gestes = () => { for (const g of ["dragPan", "scrollZoom", "touchZoomRotate", "doubleClickZoom"]) petite[g][deplace ? "enable" : "disable"](); petite.touchZoomRotate.disableRotation(); };
  async function montrerPetite() {
    cadre.hidden = false;
    majPetite();
    try { await carte.charger(); } catch { c.toast("La carte a besoin de réseau."); return false; }
    if (fermee) return false;
    try { petite ||= carte.creer(fond, point ? { center: [point.lon, point.lat], zoom: 9 } : {}); } catch { c.toast("La carte ne s'affiche pas sur ce téléphone."); return false; }
    if (point) petite.jumpTo({ center: [point.lon, point.lat], zoom: Math.max(petite.getZoom(), 9) });
    gestes();
    return true;
  }
  placer.onclick = async () => {
    if (!deplace) {
      deplace = true;
      suggestions.hidden = true;
      if (!(await montrerPetite())) { deplace = false; cadre.hidden = !point; majPetite(); }
      return;
    }
    deplace = false;
    lirePoint();
    gestes();
    majPetite();
    // Nom et région, d'après la carte, là où rien n'est écrit.
    if (nom.value.trim() && lieu.value.trim()) return;
    const ici = point, l = await lieux.endroitA(ici.lat, ici.lon).catch(() => null);
    if (!l || fermee || point !== ici) return;
    if (!nom.value.trim()) nom.value = l.titre;
    if (!lieu.value.trim() && l.lieu !== nom.value) lieu.value = l.lieu;
  };
  const lirePoint = () => { const p = petite.getCenter().wrap(); point = { lat: Math.round(p.lat * 1e5) / 1e5, lon: Math.round(p.lng * 1e5) / 1e5 }; };

  // Propositions pendant qu'on tape le nom (nouvel endroit seulement : renommer ne doit pas déplacer le marqueur).
  const suggestions = el("div", { className: "suggestions", hidden: true });
  let minuteur = null, requete = null;
  const dire = (texte, attente) => { suggestions.replaceChildren(el("p", { className: "sous etat-recherche" + (attente ? " chargeur" : ""), textContent: texte })); suggestions.hidden = false; };
  if (!e) nom.addEventListener("input", () => {
    clearTimeout(minuteur);
    requete?.abort();
    const texte = nom.value.trim();
    if (texte.length < 2) { suggestions.hidden = true; return; }
    dire("Je cherche…", true);
    minuteur = setTimeout(async () => {
      const r = (requete = new AbortController());
      try {
        const l = await lieux.chercherEndroits(texte, r.signal);
        if (r.signal.aborted) return;
        if (!l.length) return dire("Pas trouvé. Tu peux placer le marqueur toi-même sur la carte.");
        suggestions.replaceChildren(...l.map((x) => el("button", { type: "button", className: "suggestion", onclick: () => {
          nom.value = x.titre; lieu.value = x.lieu; point = { lat: x.lat, lon: x.lon }; deplace = false;
          if (!emojiChoisi) { emoji = x.emoji; dessinerEmojis(); }
          suggestions.hidden = true;
          nom.blur();
          montrerPetite();
        } }, el("span", { className: "rond-lieu petit", textContent: x.emoji }), el("span", {}, el("b", { textContent: x.titre }), el("small", { textContent: x.lieu })))),
          el("small", { className: "source", textContent: "Source : © les contributeurs OpenStreetMap" }));
        suggestions.hidden = false;
      } catch (err) {
        if (err.name !== "AbortError") dire(navigator.onLine ? "La recherche ne répond pas, réessaie dans un instant." : "Pas de réseau : je ne peux pas chercher.");
      }
    }, 350);
  });
  nom.addEventListener("keydown", (ev) => { if (ev.key === "Enter") { ev.preventDefault(); nom.blur(); } });   // Entrée cherche, sans fermer la fiche

  dessinerNote(); dessinerVu(); dessinerEmojis(); majPetite();
  const contenu = [el("h3", { textContent: e ? e.titre : "Nouvel endroit", tabIndex: -1, autofocus: true }),
    el("div", {}, el("label", {}, "Où ?", nom), suggestions), cadre, placer, puces, visite,
    el("label", {}, "Un mot", mot),
    el("div", { className: "bloc-emojis" }, el("span", { className: "sous", textContent: "Icône du marqueur" }), rangee),
    el("label", {}, "Région, pays", lieu),
    el("div", { className: "actions" }, el("button", { type: "button", textContent: "Annuler", onclick: c.fermerFiche }),
      el("button", { className: "principal", textContent: e ? "Enregistrer" : "Ajouter" }))];
  if (e) contenu.push(el("button", { type: "button", className: "supprimer", textContent: "Supprimer", onclick: async () => {
    if (!(await c.demander({ titre: `Supprimer « ${e.titre} » ?`, texte: "Il disparaîtra aussi chez l'autre.", oui: "Supprimer", non: "Garder" }))) return;
    c.ecrire(store.supprimer("endroits", e.id));
    c.fermerFiche();
  } }));

  c.ouvrirFeuille(contenu, () => {
    if (deplace && petite) lirePoint();
    const titre = nom.value.trim();
    if (!titre) return c.toast("Écris le nom de l'endroit.");
    if (!point) return c.toast("Choisis l'endroit dans les propositions, ou place le marqueur sur la carte.");
    const valeurs = { titre, lieu: lieu.value.trim(), emoji: emoji || "📍", lat: point.lat, lon: point.lon, vu, jour: vu ? date.value : "", commentaire: mot.value.trim() };
    const maNote = vu && note !== ancienneNote ? note : undefined;
    if (e) {
      const changes = Object.fromEntries(Object.entries(valeurs).filter(([k, v]) => v !== (e[k] ?? (k === "vu" ? false : ""))));
      if (Object.keys(changes).length || maNote !== undefined) c.ecrire(store.modifier("endroits", e.id, changes, moi, maNote));
      if (vu && !e.vu) c.toast("Un endroit de plus visité ensemble ♥");
    } else {
      c.ecrire(store.creer("endroits", { ...valeurs, ratings: vu && note ? { [moi]: note } : {}, auteur: moi, cree: Date.now() }));
      if (choix && (choix === 1) !== vu) choix = 0;      // pour qu'il se voie tout de suite
      c.toast(vu ? "Endroit ajouté ✓" : "Ajouté à vos envies ♥");
    }
    c.fermerFiche();
  });
  if (e) montrerPetite();
  c.fiche.addEventListener("close", () => { fermee = true; clearTimeout(minuteur); requete?.abort(); petite?.remove(); petite = null; }, { once: true });
}
