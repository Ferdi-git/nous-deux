// « Tu préfères » : une question par jour, la même pour vous deux. On voit la réponse de l'autre quand on a répondu tous les deux.
// Un document par mois : reglages/prefere-AAAA-MM = { uid: { "AAAA-MM-JJ": 0 ou 1 } }.
import * as store from "./store.js";

let c = null;            // outils fournis par app.js
let mois = null, doc = {}, stop = null;
export const init = (outils) => { c = outils; };

// Pour changer les questions : modifier cette liste, [emoji, choix, emoji, autre choix]. En ajouter à la fin.
export const QUESTIONS = [
  ["🏔️", "Une semaine à la montagne", "🏖️", "Une semaine à la mer"], ["🍕", "Pizza tous les vendredis", "🍣", "Sushi tous les vendredis"], ["🌅", "Se lever avec le soleil", "🌙", "Se coucher très tard"],
  ["🎬", "Un film au ciné", "🛋️", "Une série sous le plaid"], ["🧀", "Raclette", "🫕", "Fondue"], ["🚆", "Un long voyage en train", "🚗", "Un road trip en voiture"],
  ["☔", "Une journée de pluie à la maison", "☀️", "Une journée de soleil dehors"], ["🍰", "Le dessert d'abord", "🥗", "Pas de dessert"], ["🎤", "Un concert debout", "🎭", "Une pièce assis"],
  ["🏕️", "Dormir sous la tente", "🏨", "Dormir à l'hôtel"], ["🐱", "Un chat de plus", "🐶", "Un chien de plus"], ["🥐", "Croissant", "🍫", "Pain au chocolat"],
  ["📵", "Un week-end sans téléphone", "📺", "Un mois sans séries"], ["🍝", "Cuisiner à deux", "🥡", "Commander à deux"], ["🎢", "Un parc d'attractions", "🏛️", "Un grand musée"],
  ["❄️", "Un hiver sans fin", "🔥", "Un été sans fin"], ["🕺", "Danser devant tout le monde", "🎙️", "Chanter devant tout le monde"], ["🔮", "Connaître l'avenir", "⏪", "Revivre un jour du passé"],
  ["🏙️", "Un appart en ville", "🌳", "Une maison à la campagne"], ["🧳", "Partir demain sans rien prévoir", "🗺️", "Tout organiser six mois avant"], ["🍔", "Burger", "🌮", "Tacos"],
  ["🎁", "Une surprise", "📝", "Choisir son cadeau"], ["🏊", "La piscine", "🌊", "Les vagues"], ["🍿", "Pop-corn sucré", "🧂", "Pop-corn salé"],
  ["🚀", "Aller dans l'espace", "🐠", "Aller au fond de l'océan"], ["👻", "Un film d'horreur", "😭", "Un film qui fait pleurer"], ["🥞", "Crêpes", "🧇", "Gaufres"],
  ["💤", "Une grasse matinée", "😴", "Une longue sieste"], ["🎲", "Une soirée jeux", "🍷", "Une soirée resto"], ["🗼", "Un week-end à Paris", "🛶", "Un week-end à Venise"],
  ["🦸", "Voler", "👀", "Être invisible"], ["🍓", "Fraises", "🍒", "Cerises"], ["🎄", "Noël en famille", "✈️", "Noël au bout du monde"],
  ["🧊", "Avoir toujours un peu froid", "🥵", "Avoir toujours un peu chaud"], ["📚", "Lire le livre", "🎞️", "Voir le film"], ["🚲", "Tout faire à vélo", "🚶", "Tout faire à pied"],
  ["🍦", "Glace en cornet", "🥄", "Glace en pot"], ["🎸", "Savoir jouer de tout", "🗣️", "Parler toutes les langues"], ["🌶️", "Trop épicé", "🧂", "Trop salé"],
  ["🏰", "Une nuit dans un château", "🌲", "Une nuit dans une cabane"], ["☕", "Café", "🍵", "Thé"], ["🧹", "Faire la vaisselle", "🧺", "Étendre le linge"],
  ["⛷️", "Ski", "🛷", "Luge"], ["🍟", "Les frites", "🥔", "La purée"], ["🎂", "Une grande fête d'anniversaire", "🕯️", "Un dîner à deux"],
  ["🌌", "Regarder les étoiles", "🌇", "Regarder le coucher du soleil"], ["🐧", "Voir des manchots", "🦒", "Voir des girafes"], ["🎧", "Choisir la musique", "🧭", "Choisir la route"],
  ["🍜", "Ramen", "🥟", "Raviolis"], ["💌", "Une lettre écrite à la main", "📞", "Un appel de deux heures"], ["🏆", "Gagner à tous les jeux", "🍀", "Ne jamais perdre ses clés"],
  ["🥖", "Vivre sans pain", "🧀", "Vivre sans fromage"], ["🌧️", "Marcher sous la pluie", "🌬️", "Marcher contre le vent"], ["🛁", "Un long bain", "🚿", "Une douche brûlante"],
  ["🎨", "Repeindre le salon", "🪴", "Le remplir de plantes"], ["🍫", "Chocolat noir", "🥛", "Chocolat au lait"], ["🚁", "Voir la ville d'en haut", "🚤", "La voir depuis l'eau"],
  ["🕰️", "Dix minutes d'avance", "🏃", "Dix minutes de retard"], ["🧦", "Dormir en chaussettes", "🦶", "Dormir pieds nus"], ["🎰", "10 000 € ce soir", "📅", "100 € chaque mois pour toujours"],
];
export const duJour = (jour) => QUESTIONS[Math.floor(Date.parse(jour + "T00:00:00Z") / 864e5) % QUESTIONS.length];

export function suivre() {
  const m = c.jourParis().slice(0, 7);
  if (m === mois && stop) return;
  stop?.(); mois = m; doc = {};
  stop = store.ecouterDoc("reglages", "prefere-" + m, (d) => { doc = d; c.rafraichir(); }, () => {});
}
export function arreter() { stop?.(); stop = null; mois = null; doc = {}; }

export function bloc() {
  const { el } = c, moi = c.moi().uid, autre = c.autreUid(), jour = c.jourParis();
  const q = duJour(jour), mienne = doc[moi]?.[jour], sienne = autre ? doc[autre]?.[jour] : undefined;
  const dit = mienne !== undefined, ouvert = dit && sienne !== undefined;
  const repondre = (n) => { if (!ouvert) c.ecrire(store.majChampJour("reglages", "prefere-" + jour.slice(0, 7), moi, { [jour]: n })); };
  const moitie = (n) => el("button", { type: "button", className: `choix-prefere cote${n}` + (mienne === n ? " on" : ""), ariaPressed: String(mienne === n), disabled: ouvert, onclick: () => repondre(n) },
    el("span", { textContent: q[n * 2] }), el("b", { textContent: q[n * 2 + 1] }),
    el("span", { className: "qui-prefere" }, ...(mienne === n ? [c.avatar(moi)] : []), ...(ouvert && sienne === n ? [c.avatar(autre)] : [])));
  // Les jours du mois où vous avez répondu tous les deux.
  const jours = Object.keys(doc[moi] || {}).filter((j) => autre && doc[autre]?.[j] !== undefined), accords = jours.filter((j) => doc[moi][j] === doc[autre][j]).length;
  const bas = ouvert ? `${mienne === sienne ? "Vous êtes d'accord ♥" : "Pas d'accord, il va falloir en parler !"}${jours.length > 1 ? ` D'accord ${accords} fois sur ${jours.length} ce mois-ci.` : ""}`
    : dit ? `En attente de ${autre ? c.prenom(autre) : "l'autre"}…` : sienne !== undefined ? `${c.prenom(autre)} a déjà répondu, à toi !` : "Réponse secrète, tant que vous n'avez pas répondu tous les deux.";
  return el("section", { className: "carte prefere" }, el("b", { textContent: "Tu préfères…" }), el("div", { className: "deux-prefere" }, moitie(0), el("i", { textContent: "ou" }), moitie(1)), el("small", { textContent: bas }));
}
