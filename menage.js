// Ménage : chacun note les tâches qu'il vient de faire, et l'app compare pour que ce soit équitable.
// Rangé dans la collection "reglages" (déjà autorisée pour vous deux, donc aucune règle Firestore à ajouter) :
// un document par tâche faite { type: "menage", tache: "🧹 Passer le balai", qui: uid, jour: "AAAA-MM-JJ", auteur, cree }.
// "qui" = celui qui a fait la tâche ; "auteur" = celui qui l'a notée (ce n'est pas toujours le même).
// "merci" (facultatif) = quand l'autre a dit merci, en millisecondes.
// Les titres du mois (« Reine de la lessive ») ne sont pas enregistrés : ils se calculent à partir des tâches.
import * as store from "./store.js";
import { iso, versDate } from "./sorties.js";
import * as maison from "./maison.js";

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
// Les titres du mois : « Roi », « Reine » ou « As » (au choix de chacun), suivi de ces mots. Une tâche ajoutée à la main n'a pas de titre.
const TITRES = { "🍳 Faire à manger": "des fourneaux", "🍽️ Faire la vaisselle": "de la vaisselle", "🗄️ Ranger la vaisselle": "des placards",
  "🧽 Nettoyer la cuisine": "de la cuisine", "🚿 Nettoyer la salle de bain": "de la salle de bain", "🧹 Passer le balai": "du balai",
  "🪣 Passer la serpillière": "de la serpillière", "🧺 Faire la lessive": "de la lessive", "🛒 Faire les courses": "des courses" };
const NOMS_TITRE = ["Roi", "Reine", "As"];
const MINIMUM = 2;          // nombre de fois dans le mois pour gagner un titre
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

// ---------- Les titres du mois ----------
const nomTitre = (uid) => (NOMS_TITRE.includes(c.titre(uid)) ? c.titre(uid) : "As");
const emojiDe = (tache) => tache.split(" ")[0];
const moisDe = (d) => iso(d).slice(0, 7);                                       // "AAAA-MM"
const nomMois = (d) => d.toLocaleDateString("fr-FR", { month: "long" });
const deMois = (d) => (/^[ao]/.test(nomMois(d)) ? "d'" : "de ") + nomMois(d);

// Qui porte chaque titre pour un mois : celui qui a fait la tâche le plus souvent. À égalité, personne ne l'a encore.
function titresDu(mois, faites = c.liste()) {
  const duMois = faites.filter((x) => (x.jour || "").startsWith(mois));
  return Object.entries(TITRES).map(([tache, suite]) => {
    const l = duMois.filter((x) => cle(x.tache || "") === cle(tache));
    const scores = c.personnes().map((uid) => ({ uid, n: l.filter((x) => x.qui === uid).length }));
    const n = Math.max(...scores.map((x) => x.n));
    const premiers = n >= MINIMUM ? scores.filter((x) => x.n === n).map((x) => x.uid) : [];
    return { tache, suite, n, premiers, porteur: premiers.length === 1 ? premiers[0] : null };
  });
}

function carteTitres() {
  const { el } = c, d = new Date(), avant = new Date(d.getFullYear(), d.getMonth() - 1, 1);
  const titres = titresDu(moisDe(d));
  const gagnes = titres.filter((t) => t.premiers.length).sort((a, b) => !!b.porteur - !!a.porteur || b.n - a.n);
  const libres = titres.filter((t) => !t.premiers.length);
  const passes = titresDu(moisDe(avant)).filter((t) => t.porteur);
  const carte = el("div", { className: "carte titres-menage" });
  if (gagnes.length) carte.append(el("div", { className: "medailles" }, ...gagnes.map((t) => el("div", { className: "medaille" + (t.porteur ? "" : " egalite") },
    el("span", { className: "emoji", textContent: emojiDe(t.tache) }),
    el("b", { textContent: `${t.porteur ? nomTitre(t.porteur) : "Titre"} ${t.suite}` }),
    el("small", {}, ...t.premiers.map((uid) => c.avatar(uid)), t.porteur ? `${t.n} fois` : "égalité")))));
  if (libres.length) carte.append(el("p", { className: "sous", textContent: `À prendre : ${libres.map((t) => emojiDe(t.tache)).join(" ")}` }));
  carte.append(el("p", { className: "sous", textContent: `Le titre va à qui fait la tâche le plus souvent dans le mois (au moins ${MINIMUM} fois). Tout repart à zéro le 1er.` }));
  if (passes.length) carte.append(el("div", { className: "titres-passes" }, el("small", { textContent: `En ${nomMois(avant)}` }),
    ...passes.map((t) => el("span", { role: "img", ariaLabel: `${nomTitre(t.porteur)} ${t.suite} : ${c.prenom(t.porteur)}` }, emojiDe(t.tache), c.avatar(t.porteur)))));
  return [el("div", { className: "entete-titres" }, el("b", { className: "libelle-classement", textContent: `Titres ${deMois(d)}` }),
    el("button", { type: "button", textContent: NOMS_TITRE.includes(c.titre(c.moi().uid)) ? `Je suis ${nomTitre(c.moi().uid)} ›` : "Roi ou Reine ? ›", onclick: choisirTitre })), carte];
}

function choisirTitre() {
  const { el } = c, moi = c.moi().uid;
  c.ouvrirFeuille([el("h3", { textContent: "Quand je gagne, je suis…", tabIndex: -1, autofocus: true }),
    el("div", { className: "puces trois" }, ...NOMS_TITRE.map((nom) => el("button", { type: "button", textContent: nom,
      className: c.titre(moi) === nom ? "on" : "", ariaPressed: String(c.titre(moi) === nom),
      onclick: () => { c.ecrire(store.majMembre(moi, { titre: nom })); c.fermerFiche(); } }))),
    el("p", { className: "sous", textContent: "Par exemple « Reine de la lessive » ou « As du balai »." }),
    el("div", { className: "actions" }, el("button", { type: "button", textContent: "Annuler", onclick: c.fermerFiche }))], () => {});
}

// ---------- Les mercis ----------
const cleMerci = () => "nous2-merci-" + c.moi().uid;
const mercisNonVus = () => { const vu = Number(localStorage.getItem(cleMerci())) || 0; return c.liste().filter((x) => x.qui === c.moi().uid && x.merci > vu); };
// L'autre m'a dit merci et je ne l'ai pas encore vu : point rouge sur l'onglet.
export const aVoir = () => mercisNonVus().length > 0;

function confettis(depuis) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const r = depuis.getBoundingClientRect(), couleurs = ["#ff8a65", "#d6456f", "#f5a524", "#5b7cfa", "#2f9e6b"];
  for (let i = 0; i < 28; i++) {
    const angle = Math.random() * 2 * Math.PI, force = 50 + Math.random() * 90, coeur = i % 4 === 0;
    const b = c.el("i", { className: "confetti" + (coeur ? " en-coeur" : ""), textContent: coeur ? "♥" : "" });
    b.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px;--c:${couleurs[i % 5]};--x:${Math.cos(angle) * force}px;--y:${Math.sin(angle) * force - 50}px;--r:${Math.random() * 720 - 360}deg`;
    document.body.append(b);
    setTimeout(() => b.remove(), 1500);
  }
}

function direMerci(x, bouton) {
  if (x.merci) return c.ecrire(store.modifier("reglages", x.id, { merci: store.effacer() }));
  confettis(bouton);
  c.ecrire(store.modifier("reglages", x.id, { merci: Date.now() }));
  c.toast(`Merci envoyé à ${c.prenom(x.qui)} ♥`);
}

// À l'ouverture du Ménage : les mercis reçus depuis la dernière fois, une seule fois par téléphone.
function feterMercis(tableau) {
  const recus = document.hidden ? [] : mercisNonVus();
  if (!recus.length) return;
  localStorage.setItem(cleMerci(), Math.max(...recus.map((x) => x.merci)));
  const autre = c.personnes().find((uid) => uid !== c.moi().uid);
  c.toast(`${autre ? c.prenom(autre) : "L'autre"} te dit merci pour ${recus.length > 1 ? `${recus.length} tâches` : `« ${recus[0].tache} »`} ♥`);
  confettis(tableau);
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
    const aMoi = x.qui === c.moi().uid;
    const b = el("div", { className: "carte ligne-menage" + (c.estNouveau(x) ? " nouvelle" : "") },
      el("button", { type: "button", className: "ouvrir-tache", onclick: () => ouvrirTache(x) }, c.avatar(x.qui),
        el("span", {}, el("b", { textContent: x.tache }), el("small", { textContent: `${c.prenom(x.qui)} · ${x.jour ? c.dateCourte(versDate(x.jour).getTime()) : ""}` }))));
    // Le cœur : un bouton sur les tâches de l'autre, un simple signe sur les miennes quand j'ai été remercié.
    if (!aMoi) b.append(el("button", { type: "button", className: "merci" + (x.merci ? " on" : ""), textContent: x.merci ? "♥" : "♡", ariaPressed: String(!!x.merci),
      ariaLabel: `Dire merci à ${c.prenom(x.qui)} pour ${x.tache}`, onclick: (e) => direMerci(x, e.currentTarget) }));
    else if (x.merci) b.append(el("span", { className: "merci-recu", textContent: "merci ♥" }));
    if (c.estNouveau(x)) b.append(el("span", { className: "nouveau", textContent: "nouveau" }));
    return b;
  });
  if (total > combien) lignes.push(el("button", { type: "button", textContent: "Voir plus", onclick: () => { combien += 50; afficher(liste, false); } }));

  liste.classList.toggle("anim", animer);
  liste.replaceChildren(maison.creer(el), choix, tableau, ...carteTitres(), ...(total
    ? [el("b", { className: "libelle-classement", textContent: "Qui fait quoi" }), el("div", { className: "carte taches-menage" }, ...lignesTaches),
      el("b", { className: "libelle-classement", textContent: "Historique" }), ...lignes]
    : [el("p", { className: "rien", textContent: VIDES[periode] + " Touche ＋ quand tu viens de faire une tâche." })]));
  maison.animer(c.liste(), iso(new Date()));
  feterMercis(tableau);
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
      if (changes.qui && faite.merci) changes.merci = store.effacer();   // le merci était pour l'autre
      if (Object.keys(changes).length) c.ecrire(store.modifier("reglages", faite.id, changes));
    } else {
      // Cette tâche fait-elle gagner un titre ce mois-ci ?
      const mois = moisDe(new Date()), avant = titresDu(mois), apres = titresDu(mois, [...c.liste(), valeurs]);
      const gagne = apres.find((t, i) => t.porteur === qui && avant[i].porteur !== qui);
      c.ecrire(store.creer("reglages", { type: "menage", ...valeurs, auteur: c.moi().uid, cree: Date.now() }));
      const pourMoi = qui === c.moi().uid;
      if (gagne) c.toast(`👑 ${pourMoi ? "Te voilà" : c.prenom(qui) + " devient"} ${nomTitre(qui)} ${gagne.suite} !`);
      else c.toast(pourMoi ? "Noté, merci ♥" : `Noté pour ${c.prenom(qui)} ♥`);
    }
    c.fermerFiche();
  });
}

// Bouton ＋
export const ajouter = () => ouvrirTache();
