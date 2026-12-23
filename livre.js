// Le livre de notre année : un PDF au format A4, avec les photos du jour, les endroits et vos préférés, mois par mois.
// Chaque page est dessinée dans une image, puis rangée dans un PDF écrit ici (pas besoin d'une bibliothèque).
import * as store from "./store.js";
import * as copie from "./copie.js";
import { nomMois } from "./film.js";

let c = null;            // outils fournis par app.js
export const init = (outils) => { c = outils; };
const L = 1240, H = 1754, M = 90;                      // une page A4 à 150 points par pouce, et sa marge
const ENCRE = "#2b2226", ROSE = "#d6456f", GRIS = "#7a6b70", PAPIER = "#fffaf7";
const POLICE = 'ui-rounded, "SF Pro Rounded", system-ui, sans-serif';

// pages : des JPEG (Uint8Array) de L × H pixels.
export function pdf(pages) {
  const enc = new TextEncoder(), morceaux = [], debuts = [];
  let taille = 0;
  const ajouter = (x) => { const o = typeof x === "string" ? enc.encode(x) : x; morceaux.push(o); taille += o.length; };
  const objet = (n, tete, flux) => {
    debuts[n] = taille;
    ajouter(`${n} 0 obj\n${tete}\n`);
    if (flux) { ajouter("stream\n"); ajouter(flux); ajouter("\nendstream\n"); }
    ajouter("endobj\n");
  };
  ajouter("%PDF-1.4\n");
  const page = (i) => 3 + i * 3;
  objet(1, "<< /Type /Catalog /Pages 2 0 R >>");
  objet(2, `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => page(i) + " 0 R").join(" ")}] >>`);
  pages.forEach((jpeg, i) => {
    const n = page(i), dessin = enc.encode("q 595 0 0 842 0 0 cm /I Do Q");
    objet(n, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /I ${n + 1} 0 R >> >> /Contents ${n + 2} 0 R >>`);
    objet(n + 1, `<< /Type /XObject /Subtype /Image /Width ${L} /Height ${H} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>`, jpeg);
    objet(n + 2, `<< /Length ${dessin.length} >>`, dessin);
  });
  const table = taille, nb = debuts.length;
  ajouter(`xref\n0 ${nb}\n0000000000 65535 f \n${debuts.slice(1).map((d) => String(d).padStart(10, "0") + " 00000 n \n").join("")}trailer\n<< /Size ${nb} /Root 1 0 R >>\nstartxref\n${table}\n%%EOF\n`);
  return new Blob(morceaux, { type: "application/pdf" });
}

const charger = (src) => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = src; });

function feuille(fond = PAPIER) {
  const toile = Object.assign(document.createElement("canvas"), { width: L, height: H }), t = toile.getContext("2d");
  t.fillStyle = fond; t.fillRect(0, 0, L, H);
  t.textBaseline = "top";
  // Écrit un texte, coupé avec « … » s'il est trop long.
  const ecrire = (texte, x, y, corps, { couleur = ENCRE, gras = 500, large = L - 2 * M, centre = false } = {}) => {
    t.font = `${gras} ${corps}px ${POLICE}`; t.fillStyle = couleur; t.textAlign = centre ? "center" : "left";
    let s = String(texte);
    if (t.measureText(s).width > large) { while (s && t.measureText(s + "…").width > large) s = [...s].slice(0, -1).join(""); s += "…"; }
    t.fillText(s, x, y);
  };
  const photo = (img, x, y, l, h) => {
    const k = Math.max(l / img.naturalWidth, h / img.naturalHeight), a = l / k, b = h / k;
    t.save(); t.beginPath(); t.roundRect(x, y, l, h, 22); t.clip();
    t.drawImage(img, (img.naturalWidth - a) / 2, (img.naturalHeight - b) / 2, a, b, x, y, l, h); t.restore();
  };
  const finir = async () => new Uint8Array(await (await new Promise((ok) => toile.toBlob(ok, "image/jpeg", 0.88))).arrayBuffer());
  return { t, ecrire, photo, finir };
}
const majuscule = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// photos : celles de l'année ; endroits : visités cette année ; preferes : [["Restos", ["…"]], …] ; noms : « Laurianne et Ferdi ».
export async function fabriquer({ an, noms, photos, endroits, preferes }, dire = () => {}) {
  if (!photos.length && !preferes.some(([, l]) => l.length)) throw new Error("vide");
  const pages = [];
  // Couverture
  const couv = feuille("#ffe3e8");
  if (photos.length) couv.photo(await charger(photos[Math.floor(photos.length / 2)].image), M, 300, L - 2 * M, 1000);
  couv.ecrire(an, L / 2, 90, 150, { gras: 800, couleur: ROSE, centre: true });
  couv.ecrire(noms, L / 2, photos.length ? 1370 : 700, 72, { gras: 800, centre: true });
  couv.ecrire("Notre année", L / 2, photos.length ? 1470 : 800, 44, { couleur: GRIS, centre: true });
  pages.push(await couv.finir());
  // Un mois : le titre et les endroits sur la première page, puis 6 photos par page.
  for (let m = 1; m <= 12; m++) {
    const mois = `${an}-${String(m).padStart(2, "0")}`;
    const l = photos.filter((p) => p.photoJour.startsWith(mois)), ou = endroits.filter((e) => (e.jour || "").startsWith(mois));
    if (!l.length) continue;                          // ses endroits sont quand même dans la liste de la fin
    dire(`Je mets en page ${nomMois(mois)}…`);
    for (let de = 0; de === 0 || de < l.length; de += 6) {
      const f = feuille();
      let haut = M;
      if (!de) {
        f.ecrire(majuscule(nomMois(mois)), M, haut, 76, { gras: 800, couleur: ROSE }); haut += 104;
        if (ou.length) { f.ecrire("📍 " + ou.map((e) => e.titre).join(", "), M, haut, 34, { couleur: GRIS }); haut += 62; }
        haut += 16;
      }
      const lot = l.slice(de, de + 6), G = 34, larg = (L - 2 * M - G) / 2, rangs = Math.max(2, Math.ceil(lot.length / 2));
      const h = (H - M - haut) / rangs;
      for (const [i, p] of lot.entries()) {
        const x = M + (i % 2) * (larg + G), y = haut + Math.floor(i / 2) * h;
        f.photo(await charger(p.image), x, y, larg, h - 74);
        f.ecrire(`${new Date(p.photoJour + "T12:00:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric" })}, ${c.prenom(p.auteur)}`, x + 8, y + h - 64, 28, { couleur: GRIS, large: larg - 16 });
      }
      pages.push(await f.finir());
    }
  }
  // Vos préférés
  if (preferes.some(([, l]) => l.length)) {
    const f = feuille();
    let y = M;
    f.ecrire("Nos préférés", M, y, 76, { gras: 800, couleur: ROSE }); y += 140;
    for (const [nom, l] of preferes) {
      if (!l.length) continue;
      f.ecrire(nom, M, y, 44, { gras: 800 }); y += 68;
      l.slice(0, 5).forEach((x, i) => { f.ecrire(`${i + 1}.  ${x}`, M + 10, y, 36, { couleur: GRIS }); y += 54; });
      y += 34;
    }
    pages.push(await f.finir());
  }
  return pdf(pages);
}

export function ouvrir(an) {
  copie.preparer({ titre: `Le livre de ${an}`, nom: `nous-deux-${an}.pdf`, explication: "Vos photos, vos endroits et vos préférés de l'année, dans un PDF A4 à garder ou à faire imprimer.",
    fabriquer: async (dire) => {
      const photos = (await store.photosPassees(`${an}-01-01`, `${an}-12-31`, (n, t) => dire(`Je récupère les photos… ${n} sur ${t}`))).filter((p) => c.estPhoto(p.image));
      return fabriquer({ an, photos, ...c.contenu(an) }, dire);
    } });
}
