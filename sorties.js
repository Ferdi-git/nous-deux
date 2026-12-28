// Sorties : un calendrier des jours où l'on mange dehors, pour les prévoir à l'avance et ne pas en faire trop.
// Collection "sorties" : un document par sortie { jour: "AAAA-MM-JJ", moment: "midi" | "soir", resto, note, auteur, cree }.
// La limite par mois (facultative) est partagée dans reglages/sorties { max }.
import * as store from "./store.js";

let c = null;
let reglages = {};
let mois = null;            // premier jour du mois affiché
export const init = (outils) => { c = outils; };
export const setReglages = (d) => { reglages = d || {}; };

const MOMENTS = { midi: "☀️ Midi", soir: "🌙 Soir" };
const JOURS = ["L", "M", "M", "J", "V", "S", "D"];
const deux = (n) => String(n).padStart(2, "0");
export const iso = (d) => `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`;
export const versDate = (j) => { const [a, m, d] = j.split("-").map(Number); return new Date(a, m - 1, d); };
const aujourdhui = () => iso(new Date());
const debutMois = (d) => new Date(d.getFullYear(), d.getMonth(), 1);
const cleMois = (d) => `${d.getFullYear()}-${deux(d.getMonth() + 1)}`;
const nomMois = (d) => d.toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
const jourLong = (j) => versDate(j).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
// Le petit carré avec le jour (sert aussi sur « Aujourd'hui »).
export const pastilleDate = (j) => c.el("span", { className: "date-sortie" }, c.el("b", { textContent: versDate(j).getDate() }), c.el("small", { textContent: versDate(j).toLocaleDateString("fr-FR", { weekday: "short" }) }));
const max = () => Number(reglages.max) || 0;

const trier = (l) => [...l].sort((a, b) => a.jour.localeCompare(b.jour) || (a.moment === "soir") - (b.moment === "soir") || (a.cree || 0) - (b.cree || 0));
const duMois = (d) => trier(c.liste().filter((s) => (s.jour || "").startsWith(cleMois(d))));
const duJour = (j) => trier(c.liste().filter((s) => s.jour === j));

// Nombre affiché sur l'interrupteur en haut : les sorties du mois en cours.
export const compteDuMois = () => (c?.liste ? duMois(debutMois(new Date())).length : 0);

export function afficher(liste, animer) {
  const { el } = c;
  mois ||= debutMois(new Date());
  const sorties = duMois(mois);
  const n = sorties.length, limite = max();
  const auj = aujourdhui();

  // Résumé : combien de sorties ce mois-ci, et la limite.
  const trop = limite && n > limite;
  const resume = el("div", { className: "carte resume-sorties" + (trop ? " trop" : "") },
    el("div", { className: "ligne-resume" },
      el("span", {}, el("b", { textContent: `${n} sortie${n > 1 ? "s" : ""}` }), ` en ${mois.toLocaleDateString("fr-FR", { month: "long" })}`),
      el("button", { type: "button", className: "gerer-tags", textContent: limite ? `⚙ max ${limite}` : "⚙ Limite", onclick: ouvrirLimite })));
  if (limite) {
    resume.append(el("div", { className: "barre" }, el("i", { style: `width:${Math.min(100, (n / limite) * 100)}%` })),
      el("small", { textContent: trop ? `${n - limite} de trop ce mois-ci 😬`
        : n === limite ? "C'est le maximum prévu pour ce mois-ci." : `Encore ${limite - n} possible${limite - n > 1 ? "s" : ""} ce mois-ci.` }));
  } else resume.append(el("small", { textContent: "Fixez une limite par mois pour ne pas trop manger dehors." }));

  // Mois précédent / suivant.
  const changer = (d) => { mois = new Date(mois.getFullYear(), mois.getMonth() + d, 1); afficher(liste, true); };
  const nav = el("div", { className: "mois-nav" },
    el("button", { type: "button", ariaLabel: "Mois précédent", textContent: "‹", onclick: () => changer(-1) }),
    el("b", { textContent: nomMois(mois) }),
    el("button", { type: "button", ariaLabel: "Mois suivant", textContent: "›", onclick: () => changer(1) }));

  // La grille : lundi en premier.
  const grille = el("div", { className: "calendrier" }, ...JOURS.map((j) => el("span", { className: "nom-jour", textContent: j })));
  const decalage = (mois.getDay() + 6) % 7;
  for (let i = 0; i < decalage; i++) grille.append(el("span"));
  const nbJours = new Date(mois.getFullYear(), mois.getMonth() + 1, 0).getDate();
  for (let d = 1; d <= nbJours; d++) {
    const j = iso(new Date(mois.getFullYear(), mois.getMonth(), d));
    const ce = duJour(j);
    const b = el("button", { type: "button", className: "jour" + (ce.length ? " dehors" : "") + (j === auj ? " aujourdhui" : "") + (j < auj ? " passe" : ""),
      ariaLabel: jourLong(j) + (ce.length ? " : on mange dehors" : ""),
      onclick: () => ouvrirJour(j, ce[0]) }, el("span", { textContent: d }));
    if (ce.length) b.append(el("i", { textContent: ce.length > 1 ? "🍽️×" + ce.length : "🍽️" }));
    if (ce.some(c.estNouveau)) b.append(el("i", { className: "point" }));
    grille.append(b);
  }

  // La liste du mois.
  const ligne = (s) => {
    const b = el("button", { type: "button", className: "carte ligne-sortie" + (s.jour < auj ? " passee" : "") + (c.estNouveau(s) ? " nouvelle" : ""), onclick: () => ouvrirJour(s.jour, s) },
      pastilleDate(s.jour),
      el("span", {}, el("b", { textContent: s.resto || "Resto pas encore choisi" }),
        el("small", { textContent: [MOMENTS[s.moment], s.note].filter(Boolean).join(" · ") })),
      c.avatar(s.auteur));
    if (c.estNouveau(s)) b.append(el("span", { className: "nouveau", textContent: "nouveau" }));
    return b;
  };
  // Ce qui vient d'abord, puis ce qui est passé (le plus récent en premier).
  const avenir = sorties.filter((s) => s.jour >= auj), passees = sorties.filter((s) => s.jour < auj).reverse();
  const partie = (nom, l) => (l.length ? [el("h2", { className: "titre-partie", textContent: nom }), ...l.map(ligne)] : []);
  liste.classList.toggle("anim", animer);
  liste.replaceChildren(resume, nav, grille,
    ...(n ? [...partie("Au programme", avenir), ...partie("Déjà passées", passees)]
      : [el("p", { className: "rien", textContent: "Aucune sortie prévue ce mois-ci. Touche un jour pour en prévoir une." })]));
}

// Fiche d'une sortie (nouvelle ou existante).
export function ouvrirJour(jour, sortie) {
  const { el } = c;
  const date = el("input", { type: "date", value: sortie?.jour || jour, required: true });
  let moment = sortie?.moment || "soir";
  const moments = el("div", { className: "puces deux-puces" });
  const dessinerMoments = () => moments.replaceChildren(...Object.entries(MOMENTS).map(([m, nom]) => el("button", { type: "button", textContent: nom,
    className: moment === m ? "on" : "", ariaPressed: String(moment === m), onclick: () => { moment = m; dessinerMoments(); } })));
  dessinerMoments();
  // Resto : un de nos restos, ou un nom tapé à la main.
  const restos = [...new Set(c.restos().map((r) => r.titre))].sort((a, b) => a.localeCompare(b, "fr"));
  const resto = el("input", { value: sortie?.resto || "", placeholder: "Pas encore choisi", maxLength: 80, autocomplete: "off" });
  const puces = el("div", { className: "choix-tags" });
  const dessinerPuces = () => puces.replaceChildren(...restos.map((t) => el("button", { type: "button", textContent: t, className: resto.value === t ? "on" : "",
    onclick: () => { resto.value = resto.value === t ? "" : t; dessinerPuces(); } })));
  resto.addEventListener("input", dessinerPuces);
  dessinerPuces();
  const note = el("input", { value: sortie?.note || "", placeholder: "Anniversaire, avec des amis…", maxLength: 80 });

  // Déjà d'autres sorties ce jour-là : on les montre, pour passer de l'une à l'autre.
  const autres = sortie ? duJour(sortie.jour).filter((s) => s.id !== sortie.id) : [];
  const contenu = [el("h3", { textContent: sortie ? "Sortie du " + jourLong(sortie.jour) : "On mange dehors", tabIndex: -1, autofocus: true })];
  if (!sortie) {
    const limite = max(), n = duMois(versDate(date.value)).length;
    if (limite && n >= limite) contenu.push(el("p", { className: "alerte-limite", textContent: `Attention : ${n} sortie${n > 1 ? "s" : ""} déjà prévue${n > 1 ? "s" : ""} ce mois-ci, pour un maximum de ${limite}.` }));
  }
  contenu.push(el("label", {}, "Jour", date),
    el("div", { className: "groupe" }, "Quand", moments),
    el("label", {}, "Où", resto));
  if (restos.length) contenu.push(el("div", { className: "bloc-tags" }, el("span", { className: "libelle", textContent: "Nos restos" }), puces));
  contenu.push(el("label", {}, "Note", note));
  if (autres.length) contenu.push(el("div", { className: "groupe" }, "Aussi ce jour-là",
    ...autres.map((s) => el("button", { type: "button", className: "lien-tmdb", textContent: `${MOMENTS[s.moment] || ""} ${s.resto || "Resto pas encore choisi"} ›`, onclick: () => ouvrirJour(s.jour, s) }))));
  contenu.push(el("div", { className: "actions" },
    el("button", { type: "button", textContent: "Annuler", onclick: c.fermerFiche }),
    el("button", { className: "principal", textContent: sortie ? "Enregistrer" : "Prévoir" })));
  if (sortie) {
    contenu.push(el("button", { type: "button", textContent: "＋ Une autre sortie ce jour-là", onclick: () => ouvrirJour(sortie.jour) }),
      el("button", { type: "button", className: "supprimer", textContent: "Supprimer", onclick: async () => {
        const ok = await c.demander({ titre: "Supprimer cette sortie ?", texte: "Elle disparaîtra aussi chez l'autre.", oui: "Supprimer", non: "Garder" });
        if (!ok) return;
        c.ecrire(store.supprimer("sorties", sortie.id));
        c.fermerFiche();
      } }));
  }

  c.ouvrirFeuille(contenu, () => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date.value)) return c.toast("Choisis un jour.");
    const valeurs = { jour: date.value, moment, resto: resto.value.trim(), note: note.value.trim() };
    if (sortie) {
      const changes = Object.fromEntries(Object.entries(valeurs).filter(([k, v]) => v !== (sortie[k] || "")));
      if (Object.keys(changes).length) c.ecrire(store.modifier("sorties", sortie.id, changes));
    } else {
      c.ecrire(store.creer("sorties", { ...valeurs, auteur: c.moi().uid, cree: Date.now() }));
      const limite = max(), n = duMois(versDate(date.value)).length + 1;
      c.toast(limite && n > limite ? `Prévu, mais ça fait ${n} sorties ce mois-ci (max ${limite}) 😬` : "Sortie prévue 🍽️");
    }
    mois = debutMois(versDate(date.value));
    c.fermerFiche();
  });
}

// Bouton ＋ : une sortie aujourd'hui, ou le 1er du mois affiché s'il est dans le futur.
export function ajouter() {
  const auj = aujourdhui();
  const premier = iso(mois || debutMois(new Date()));
  ouvrirJour(premier > auj ? premier : auj);
}

// Limite par mois, partagée.
function ouvrirLimite() {
  const { el } = c;
  const saisie = el("input", { type: "number", inputMode: "numeric", min: 0, max: 31, value: max() || "", placeholder: "Pas de limite" });
  c.ouvrirFeuille([el("h3", { textContent: "Combien de sorties par mois ?", tabIndex: -1, autofocus: true }),
    el("p", { className: "sous", textContent: "Le calendrier vous prévient quand vous dépassez. Laissez vide pour ne pas avoir de limite." }),
    el("label", {}, "Maximum par mois", saisie),
    el("div", { className: "actions" },
      el("button", { type: "button", textContent: "Annuler", onclick: c.fermerFiche }),
      el("button", { className: "principal", textContent: "Enregistrer" }))], () => {
    const v = Math.max(0, Math.min(31, Math.round(Number(saisie.value) || 0)));
    c.ecrire(store.ecrireDoc("reglages", "sorties", { max: v }));
    c.fermerFiche();
  });
}
