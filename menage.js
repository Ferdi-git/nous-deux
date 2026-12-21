// Ménage : chacun note les tâches qu'il vient de faire, et l'app compare pour que ce soit équitable.
// Rangé dans la collection "reglages" (déjà autorisée pour vous deux, donc aucune règle Firestore à ajouter) :
// un document par tâche faite { type: "menage", tache: "🧹 Passer le balai", qui: uid, jour: "AAAA-MM-JJ", auteur, cree }.
// "qui" = celui qui a fait la tâche ; "auteur" = celui qui l'a notée (ce n'est pas toujours le même).
import * as store from "./store.js";
import { iso, versDate } from "./sorties.js";

let c = null;
let periode = "tout";
let combien = 20;           // lignes affichées dans l'historique
export const init = (outils) => { c = outils; };

// Pour changer les tâches proposées : modifier cette liste. Celles tapées à la main s'y ajoutent toutes seules.
const TACHES = ["🍳 Faire à manger", "🍽️ Faire la vaisselle", "🗄️ Ranger la vaisselle", "🧽 Nettoyer la cuisine", "🚿 Nettoyer la salle de bain",
  "🧹 Passer le balai", "🪣 Passer la serpillière", "🧺 Faire la lessive", "🛒 Faire les courses"];
// Ce que la tâche comprend, affiché quand on la choisit.
const DETAILS = { "🧽 Nettoyer la cuisine": "Table, plaques et murs", "🧹 Passer le balai": "Partout", "🪣 Passer la serpillière": "Partout",
  "🧺 Faire la lessive": "Et l'étendre", "🛒 Faire les courses": "Seul(e)" };
const PERIODES = [["semaine", "Semaine"], ["mois", "Mois"], ["tout", "En tout"]];
const VIDES = { semaine: "Rien de noté cette semaine.", mois: "Rien de noté ce mois-ci.", tout: "Rien de noté pour l'instant." };

const s = (n) => (n > 1 ? "s" : "");
const majuscule = (t) => t.charAt(0).toUpperCase() + t.slice(1);
// Compare deux noms de tâche sans l'emoji, les accents ni les majuscules : « passer le balai » = « 🧹 Passer le balai ».
const cle = (t) => c.simplifier(t).replace(/^[^\p{L}\p{N}]+/u, "").trim() || t;

// Les tâches proposées : la liste ci-dessus, puis celles que vous avez ajoutées.
function propositions() {
  const vues = new Map(TACHES.map((t) => [cle(t), t]));
  const perso = c.liste().map((x) => x.tache).filter(Boolean).sort((a, b) => a.localeCompare(b, "fr"));
  for (const t of perso) if (!vues.has(cle(t))) vues.set(cle(t), t);
  return [...vues.values()];
}

// Premier jour de la période : lundi, le 1er du mois, ou rien.
function debut() {
  const d = new Date();
  if (periode === "semaine") return iso(new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7)));
  if (periode === "mois") return iso(new Date(d.getFullYear(), d.getMonth(), 1));
  return "";
}

// La phrase sous les scores : qui a de l'avance, et à qui le tour.
function verdict(scores) {
  if (scores.length < 2) return "";
  const [plus, moins] = [...scores].sort((a, b) => b.n - a.n);
  const ecart = plus.n - moins.n, moi = c.moi().uid;
  if (!ecart) return "Égalité parfaite, bravo vous deux ♥";
  const avance = `${ecart} tâche${s(ecart)} de plus`;
  if (plus.uid === moi) return `Tu as fait ${avance} que ${c.prenom(moins.uid)}.`;
  return `${majuscule(c.prenom(plus.uid))} a fait ${avance} que toi. La prochaine est pour toi 😉`;
}

export function afficher(liste, animer) {
  const { el } = c;
  const depuis = debut();
  const faites = c.liste().filter((x) => (x.jour || "") >= depuis)
    .sort((a, b) => (b.jour || "").localeCompare(a.jour || "") || (b.cree || 0) - (a.cree || 0));
  const personnes = c.personnes();
  const compte = (l, uid) => l.filter((x) => x.qui === uid).length;
  const scores = personnes.map((uid) => ({ uid, n: compte(faites, uid) }));
  const total = faites.length, max = Math.max(...scores.map((x) => x.n));

  const choix = el("div", { className: "filtres" }, ...PERIODES.map(([p, nom]) => el("button", { type: "button", textContent: nom,
    className: p === periode ? "actif" : "", ariaPressed: String(p === periode), onclick: () => { periode = p; combien = 20; afficher(liste, true); } })));
  choix.style.setProperty("--pos", PERIODES.findIndex(([p]) => p === periode));

  // Qui en a fait le plus.
  const enTete = scores.filter((x) => x.n === max);
  const tableau = el("div", { className: "carte bilan-menage" },
    el("div", { className: "scores" }, ...scores.map(({ uid, n }) => el("div", { className: "score" + (total && enTete.length === 1 && n === max ? " meneur" : "") },
      c.avatar(uid), el("b", { className: "nombre", textContent: n }), el("span", { textContent: c.prenom(uid) }),
      el("small", { textContent: total ? `${Math.round((n / total) * 100)} %` : "tâche" })))));
  if (total) {
    tableau.append(el("div", { className: "barre partage" }, ...scores.map(({ uid, n }) => el("i", { style: `width:${(n / total) * 100}%;background:${c.couleur(uid)}` }))),
      el("p", { className: "verdict", textContent: verdict(scores) }));
  }

  // Qui fait quoi : une ligne par tâche, avec le nombre de fois de chacun.
  const parTache = new Map();
  for (const x of faites) {
    const k = cle(x.tache || "");
    if (!parTache.has(k)) parTache.set(k, []);
    parTache.get(k).push(x);
  }
  const lignesTaches = [...parTache.values()].sort((a, b) => b.length - a.length || a[0].tache.localeCompare(b[0].tache, "fr"))
    .map((l) => el("div", { className: "ligne-tache" }, el("span", { textContent: l[0].tache }),
      ...personnes.map((uid) => { const n = compte(l, uid); return el("span", { className: "fois" + (n ? "" : " zero"), ariaLabel: `${c.prenom(uid)} : ${n} fois` }, c.avatar(uid), String(n)); })));

  // L'historique : touche une ligne pour la corriger ou la supprimer.
  const lignes = faites.slice(0, combien).map((x) => {
    const b = el("button", { type: "button", className: "carte ligne-menage" + (c.estNouveau(x) ? " nouvelle" : ""), onclick: () => ouvrirTache(x) },
      c.avatar(x.qui),
      el("span", {}, el("b", { textContent: x.tache }), el("small", { textContent: `${c.prenom(x.qui)} · ${x.jour ? c.dateCourte(versDate(x.jour).getTime()) : ""}` })));
    if (c.estNouveau(x)) b.append(el("span", { className: "nouveau", textContent: "nouveau" }));
    return b;
  });
  if (total > combien) lignes.push(el("button", { type: "button", textContent: "Voir plus", onclick: () => { combien += 50; afficher(liste, false); } }));

  liste.classList.toggle("anim", animer);
  liste.replaceChildren(choix, tableau, ...(total
    ? [el("b", { className: "libelle-classement", textContent: "Qui fait quoi" }), el("div", { className: "carte taches-menage" }, ...lignesTaches),
      el("b", { className: "libelle-classement", textContent: "Historique" }), ...lignes]
    : [el("p", { className: "rien", textContent: VIDES[periode] + " Touche ＋ quand tu viens de faire une tâche." })]));
}

// Fiche d'une tâche faite (nouvelle ou existante).
function ouvrirTache(faite) {
  const { el } = c;
  let tache = faite?.tache || "", qui = faite?.qui || c.moi().uid;
  const autre = el("input", { placeholder: "Autre tâche (ex. 🪟 Vitres)", maxLength: 40, autocomplete: "off", enterKeyHint: "done", ariaLabel: "Autre tâche" });
  const proposees = propositions();
  const puces = el("div", { className: "choix-tags taches" });
  const detail = el("small", { className: "sous detail-tache" });
  const dessinerTaches = () => { detail.textContent = DETAILS[tache] || ""; puces.replaceChildren(...proposees.map((t) => {
    const on = !!tache && cle(t) === cle(tache);
    return el("button", { type: "button", textContent: t, className: on ? "on" : "", ariaPressed: String(on),
      onclick: () => { tache = on ? "" : t; autre.value = ""; dessinerTaches(); } });
  })); };
  // Une tâche tapée qui existe déjà reprend le nom de la liste, pour être comptée avec les autres.
  autre.addEventListener("input", () => {
    const t = autre.value.trim();
    tache = t && (proposees.find((p) => cle(p) === cle(t)) || majuscule(t));
    dessinerTaches();
  });
  autre.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); autre.blur(); } });
  dessinerTaches();

  const personnes = c.personnes();
  const boutonsQui = el("div", { className: "puces deux-puces" });
  const dessinerQui = () => boutonsQui.replaceChildren(...personnes.map((uid) => el("button", { type: "button", textContent: uid === c.moi().uid ? "Moi" : c.prenom(uid),
    className: qui === uid ? "on" : "", ariaPressed: String(qui === uid), onclick: () => { qui = uid; dessinerQui(); } })));
  dessinerQui();
  const date = el("input", { type: "date", value: faite?.jour || iso(new Date()), max: iso(new Date()), required: true });

  const contenu = [el("h3", { textContent: faite ? "Tâche faite" : "On vient de faire…", tabIndex: -1, autofocus: true }), puces, detail, autre];
  if (personnes.length > 1) contenu.push(el("div", { className: "groupe" }, "Par qui", boutonsQui));
  contenu.push(el("label", {}, "Quand", date),
    el("div", { className: "actions" },
      el("button", { type: "button", textContent: "Annuler", onclick: c.fermerFiche }),
      el("button", { className: "principal", textContent: faite ? "Enregistrer" : "C'est fait !" })));
  if (faite) contenu.push(el("button", { type: "button", className: "supprimer", textContent: "Supprimer", onclick: async () => {
    const ok = await c.demander({ titre: "Supprimer cette tâche ?", texte: "Elle ne comptera plus, chez l'autre non plus.", oui: "Supprimer", non: "Garder" });
    if (!ok) return;
    c.ecrire(store.supprimer("reglages", faite.id));
    c.fermerFiche();
  } }));

  c.ouvrirFeuille(contenu, () => {
    if (!tache) return c.toast("Choisis une tâche.");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date.value)) return c.toast("Choisis un jour.");
    const valeurs = { tache, qui, jour: date.value };
    if (faite) {
      const changes = Object.fromEntries(Object.entries(valeurs).filter(([k, v]) => v !== faite[k]));
      if (Object.keys(changes).length) c.ecrire(store.modifier("reglages", faite.id, changes));
    } else {
      c.ecrire(store.creer("reglages", { type: "menage", ...valeurs, auteur: c.moi().uid, cree: Date.now() }));
      c.toast(qui === c.moi().uid ? "Noté, merci ♥" : `Noté pour ${c.prenom(qui)} ♥`);
    }
    c.fermerFiche();
  });
}

// Bouton ＋
export const ajouter = () => ouvrirTache();
