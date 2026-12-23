// Garder une copie : toutes vos données et vos photos dans un seul fichier, qui s'ouvre dans n'importe quel navigateur, même sans réseau.
// Les données complètes y sont aussi, à la fin (balise « donnees »), pour pouvoir tout remettre un jour.
// Une idée cadeau secrète de l'autre n'y est jamais : ce téléphone ne la reçoit pas.
import * as store from "./store.js";

let c = null;            // outils fournis par app.js
export const init = (outils) => { c = outils; };

const texte = (t) => String(t ?? "").replace(/[&<>"']/g, (x) => `&#${x.charCodeAt(0)};`);
const estImage = (s) => typeof s === "string" && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s);
const date = (ms) => (ms ? new Date(ms).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }) : "");

export function page(sections, photos, prenom, brut) {
  const fiche = (i) => {
    const notes = Object.entries(i.ratings || {}).filter(([, n]) => n).map(([u, n]) => `${prenom(u)} ${"★".repeat(Number(n) || 0)}`).join(" · ");
    const images = [...(Array.isArray(i.photos) ? i.photos : []), i.photo].filter(estImage);
    const lignes = [i.lieu, i.details, i.jour, i.texte, i.ingredients, i.commentaire, i.note, i.lien, notes, i.fait ? "Fait ✓" : ""].filter(Boolean);
    return `<li><b>${texte(i.titre || i.nom || i.resto || i.jour)}</b>${lignes.map((l) => `<p>${texte(l)}</p>`).join("")}${images.map((s) => `<img src="${s}" alt="">`).join("")}</li>`;
  };
  return `<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Nous Deux, notre copie</title>
<style>body{font:16px/1.45 system-ui,sans-serif;max-width:760px;margin:auto;padding:20px;color:#2b2226;background:#fbf3f1}h1,h2{color:#d6456f}ul{list-style:none;padding:0;display:grid;gap:10px}li{background:#fff;border-radius:16px;padding:14px;overflow-wrap:anywhere}p{margin:4px 0 0;white-space:pre-wrap;color:#7a6b70}img{max-width:100%;max-height:340px;border-radius:12px;margin:8px 8px 0 0}.photos{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}.photos img{width:100%;height:190px;object-fit:cover;margin:0}figure{margin:0}figcaption{font-size:13px;color:#7a6b70}</style>
<h1>Nous Deux</h1><p>Copie du ${texte(date(Date.now()))}</p>
${sections.filter(([, l]) => l.length).map(([nom, l]) => `<h2>${texte(nom)} (${l.length})</h2><ul>${l.map(fiche).join("")}</ul>`).join("\n")}
${photos.length ? `<h2>Photos du jour (${photos.length})</h2><div class="photos">${photos.map((p) => `<figure><img src="${p.image}" alt="" loading="lazy"><figcaption>${texte(prenom(p.auteur))}, ${texte(date(p.cree))}</figcaption></figure>`).join("")}</div>` : ""}
<script type="application/json" id="donnees">${JSON.stringify(brut).replace(/</g, "\\u003c")}</script></html>`;
}

// Enregistre un fichier. Sur iPhone, une app installée ne sait pas télécharger : on passe par « Partager › Enregistrer dans Fichiers ».
// À appeler directement depuis un toucher.
export async function enregistrer(blob, nom) {
  const fichier = new File([blob], nom, { type: blob.type });
  if (c.iphone && navigator.canShare?.({ files: [fichier] })) {
    try { await navigator.share({ files: [fichier] }); return true; } catch (e) { if (e.name === "AbortError") return false; }
  }
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement("a"), { href: url, download: nom });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  return true;
}

// Une feuille qui prépare un fichier, puis propose de l'enregistrer (deux touchers : l'iPhone l'exige).
export function preparer({ titre, explication, nom, fabriquer }) {
  const { el } = c;
  const etat = el("p", { className: "sous chargeur", role: "status", textContent: "Je prépare…" });
  const bouton = el("button", { className: "principal", textContent: "Enregistrer le fichier", disabled: true });
  let blob = null;
  c.ouvrirFeuille([el("h3", { textContent: titre, tabIndex: -1, autofocus: true }), el("p", { textContent: explication }), etat,
    el("div", { className: "actions" }, el("button", { type: "button", textContent: "Fermer", onclick: c.fermerFiche }), bouton)],
  async () => { if (blob && await enregistrer(blob, nom)) { c.fermerFiche(); c.toast("Fichier enregistré ♥"); } });
  fabriquer((t) => { etat.textContent = t; }).then((b) => {
    blob = b; bouton.disabled = false;
    etat.classList.remove("chargeur");
    etat.textContent = `C'est prêt : ${(b.size / 1048576).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} Mo.`;
  }).catch((e) => { console.error(e); etat.classList.remove("chargeur"); etat.textContent = e.message === "vide" ? "Il n'y a encore rien à mettre dedans." : "Ça n'a pas marché. Vérifie le réseau, puis réessaie."; });
}

export function ouvrir() {
  preparer({ titre: "Garder une copie", nom: `nous-deux-${c.jourParis()}.html`,
    explication: "Notes, restos, films, endroits, cadeaux et photos du jour, dans un seul fichier. Garde-le pour toi : tout y est lisible.",
    fabriquer: async (dire) => {
      const photos = await store.photosPassees("2000-01-01", "2999-12-31", (n, total) => dire(`Je récupère les photos… ${n} sur ${total}`));
      const { sections, brut } = c.donnees();
      return new Blob([page(sections, photos.filter((p) => c.estPhoto(p.image)), c.prenom, { ...brut, photos })], { type: "text/html" });
    } });
}
