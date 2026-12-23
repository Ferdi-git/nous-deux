// Notifications sur le téléphone : photo du jour, humeur, « J'arrive » et idées cadeaux de l'autre.
// Ici, on inscrit seulement CE téléphone. L'envoi se fait dans Supabase (dossier supabase/) : la base prévient
// l'autre quand quelque chose est enregistré, jamais pour une idée secrète.
import * as store from "./store.js";

let c = null;            // outils fournis par app.js
let actif = false;       // ce téléphone est inscrit
export const init = (outils) => { c = outils; };

const possible = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
const iphone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const installee = navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;
const COUPEES = "nous2-notifs-coupees", PLUS_TARD = "nous2-notifs-plus-tard";

const inscription = async () => (await navigator.serviceWorker.ready).pushManager;
const octets = (cle) => Uint8Array.from(atob(cle.replace(/-/g, "+").replace(/_/g, "/")), (x) => x.charCodeAt(0));

async function appeler(fonction, valeurs) {
  const { data, error } = await store.sb.rpc(fonction, valeurs);
  if (error) throw error;
  return data;
}

async function inscrire() {
  const gestion = await inscription();
  let abo = await gestion.getSubscription();
  if (!abo) {
    const cle = await appeler("push_cle");
    if (!cle) throw new Error("clé absente");
    abo = await gestion.subscribe({ userVisibleOnly: true, applicationServerKey: octets(cle) });
  }
  const { endpoint, keys } = abo.toJSON();
  await appeler("push_inscrire", { p_endpoint: endpoint, p_p256dh: keys.p256dh, p_auth: keys.auth });
  actif = true;
}

async function desinscrire() {
  actif = false;
  const abo = await (await inscription()).getSubscription();
  if (!abo) return;
  // Le téléphone d'abord : même sans réseau, il ne recevra plus rien.
  await abo.unsubscribe();
  await appeler("push_desinscrire", { p_endpoint: abo.endpoint });
}

// À chaque ouverture : le téléphone change parfois d'adresse tout seul, on redonne la bonne.
export async function synchroniser() {
  actif = false;
  if (!possible || Notification.permission !== "granted" || localStorage.getItem(COUPEES)) return;
  try { await inscrire(); c.rafraichir(); } catch { /* sans réseau : ce sera pour la prochaine ouverture */ }
}

// Avant de se déconnecter : ce téléphone ne doit plus recevoir les notifications de ce compte.
export async function oublier() {
  if (!possible || Notification.permission !== "granted") return;
  await Promise.race([desinscrire().catch(() => {}), new Promise((ok) => setTimeout(ok, 3000))]);
}

async function activer() {
  // La question du téléphone doit suivre directement le toucher (obligatoire sur iPhone).
  const reponse = await Notification.requestPermission();
  if (reponse !== "granted") {
    if (reponse === "denied") aide();
    return;
  }
  try {
    await inscrire();
    localStorage.removeItem(COUPEES);
    c.toast("Notifications activées ♥");
  } catch (e) {
    c.toast("Notifications impossibles pour l'instant. Réessaie avec du réseau.");
    console.error(e);
  }
  c.rafraichir();
}

async function couper() {
  localStorage.setItem(COUPEES, "1");
  try { await desinscrire(); } catch (e) { console.error(e); }
  c.toast("Notifications coupées sur ce téléphone");
  c.rafraichir();
}

function aide() {
  const { el } = c;
  const texte = !possible
    ? (iphone && !installee ? "Sur iPhone, il faut d'abord ajouter l'app à l'écran d'accueil (iOS 16.4 ou plus récent), puis l'ouvrir depuis son icône."
      : "Ce navigateur ne sait pas recevoir de notifications. Sur Android, ouvre l'app avec Chrome.")
    : iphone ? "Elles sont bloquées. Ouvre Réglages › Notifications › Nous Deux, puis touche « Autoriser les notifications »."
      : "Elles sont bloquées. Reste appuyé sur l'icône de l'app, touche ⓘ, puis Notifications, et autorise-les.";
  c.ouvrirFeuille([
    el("h3", { textContent: "🔔 Notifications", tabIndex: -1, autofocus: true }),
    el("p", { textContent: texte }),
    ...(!possible && iphone && !installee ? [el("a", { href: "installer.html", textContent: "Voir comment l'installer ›" })] : []),
    el("button", { className: "principal", textContent: "D'accord" }),
  ], c.fermerFiche);
}

// La ligne dans le profil. fermer : referme le profil avant d'agir.
export function ligne(fermer) {
  const { el } = c;
  const bloquees = !possible || Notification.permission === "denied";
  return el("button", { type: "button", className: "lien-idees", onclick: () => { fermer(); (bloquees ? aide : actif ? couper : activer)(); } },
    el("span", {}, "🔔 Notifications"),
    el("span", { textContent: bloquees ? "Comment faire ?" : actif ? "Activées · couper" : "Activer" }), "›");
}

// L'invitation en haut d'« Aujourd'hui », tant qu'on n'a pas répondu.
export function invitation() {
  const { el } = c;
  if (!possible || Notification.permission !== "default" || localStorage.getItem(PLUS_TARD)) return [];
  return [el("div", { className: "invite-notifs" },
    el("b", { textContent: "🔔 Recevoir les notifications ?" }),
    el("span", { textContent: `Photo du jour, humeur, « J'arrive » et idées cadeaux${c.nomAutre() ? " de " + c.nomAutre() : ""}.` }),
    el("div", { className: "actions" },
      el("button", { type: "button", textContent: "Plus tard", onclick: () => { localStorage.setItem(PLUS_TARD, "1"); c.rafraichir(); } }),
      el("button", { type: "button", className: "principal", textContent: "Autoriser", onclick: activer })))];
}
