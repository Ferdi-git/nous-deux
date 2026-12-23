// Tout ce qui parle à Supabase est ici. Les autres fichiers ne connaissent que ces fonctions.
//
// L'app marche aussi sans réseau :
// - une copie de vos données est gardée sur le téléphone (IndexedDB « nous2 »), et s'affiche dès l'ouverture ;
// - chaque écriture s'affiche tout de suite, attend dans une file, et part dès que le réseau est là.
import { URL_SUPABASE, CLE_SUPABASE } from "./supabase-config.js";
import * as demenagement from "./demenagement.js";

const CLE_SESSION = "nous2-auth";          // où la bibliothèque range la connexion
const CLE_MOI = "nous2-moi";               // qui est connecté : permet de s'ouvrir sans attendre le réseau
// « supabase » vient de supabase.js, chargé par index.html.
export const sb = globalThis.supabase.createClient(URL_SUPABASE, CLE_SUPABASE, { auth: { storageKey: CLE_SESSION, detectSessionInUrl: false } });

const lireLocal = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const erreurCode = (code) => Object.assign(new Error(code), { code });

// ---------- Copie gardée sur le téléphone ----------
// Si le téléphone refuse (navigation privée…), l'app marche quand même, mais seulement avec du réseau.
const base = new Promise((ok) => {
  try {
    const r = indexedDB.open("nous2", 1);
    r.onupgradeneeded = () => { r.result.createObjectStore("fiches", { keyPath: "cle" }); r.result.createObjectStore("file", { keyPath: "n" }); };
    r.onsuccess = () => ok(r.result);
    r.onerror = r.onblocked = () => ok(null);
  } catch { ok(null); }
});
async function local(table, faire, mode = "readwrite") {
  const db = await base;
  if (!db) return null;
  return new Promise((ok) => {
    try {
      const t = db.transaction(table, mode);
      const r = faire(t.objectStore(table));
      t.oncomplete = () => ok(r?.result ?? null);
      t.onerror = t.onabort = () => ok(null);
    } catch { ok(null); }
  });
}

// ---------- État ----------
let moi = null;                // { uid, email }
let dire = () => {};           // prévient app.js quand on se connecte ou se déconnecte
let fiches = new Map();        // "col/id" → { cle, col, id, data, version } : ce que dit le serveur
let file = [];                 // écritures pas encore confirmées, dans l'ordre
let charge = false;            // on a de quoi afficher (copie du téléphone, ou première synchronisation)
const ecoutes = new Set();     // { col, garde, cb, erreur, avant }
const cleDe = (col, id) => col + "/" + id;

// Change un champ, même au fond d'un objet, sans modifier l'original. v undefined = effacer. (Même règle que poser() dans la base.)
function poser(d, [k, ...reste], v) {
  const copie = { ...d };
  if (!reste.length) { if (v === undefined) delete copie[k]; else copie[k] = v; return copie; }
  const sous = d[k], objet = sous && typeof sous === "object" && !Array.isArray(sous);
  if (!objet && v === undefined) return copie;
  copie[k] = poser(objet ? sous : {}, reste, v);
  return copie;
}
function appliquer(data, op) {
  if (op.mode === "supprimer") return undefined;
  if (op.mode === "remplacer") return op.champs;
  if (!data && op.mode === "modifier") return undefined;
  return op.champs.reduce((d, { c, v }) => poser(d, c, v), data || {});
}

// Les fiches d'une collection, avec mes écritures en attente par-dessus.
function vue(col) {
  const m = new Map();
  for (const f of fiches.values()) if (f.col === col) m.set(f.id, f.data);
  for (const op of file) if (op.col === col) {
    const d = appliquer(m.get(op.id), op);
    if (d) m.set(op.id, d); else m.delete(op.id);
  }
  return m;
}

const aPrevenir = new Set();
function prevenir(...cols) {
  if (!aPrevenir.size) queueMicrotask(() => {
    const changees = new Set(aPrevenir);
    aPrevenir.clear();
    if (!charge) return;
    const vues = {};
    for (const e of [...ecoutes]) {
      if (!changees.has(e.col) && !changees.has("*")) continue;
      const liste = [...(vues[e.col] ??= vue(e.col))].filter(([id, d]) => e.garde(d, id)).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
      // Rien de nouveau pour cette écoute : on ne redessine pas l'écran.
      if (e.avant && e.avant.length === liste.length && liste.every(([id, d], i) => e.avant[i][0] === id && e.avant[i][1] === d)) continue;
      e.avant = liste;
      if (ecoutes.has(e)) e.cb(liste.map(([id, d]) => ({ id, ...d })));
    }
  });
  for (const c of cols) aPrevenir.add(c);
}

// ---------- Lire ----------
function suivre(col, garde, cb, erreur) {
  const e = { col, garde, cb, erreur, avant: null };
  ecoutes.add(e);
  prevenir(col);
  return () => ecoutes.delete(e);
}
export const ecouter = (col, cb, erreur) => suivre(col, () => true, cb, erreur);
// Seulement les fiches où champ == valeur.
export const ecouterSi = (col, champ, valeur, cb, erreur) => suivre(col, (d) => d[champ] === valeur, cb, erreur);
// Comme ecouterSi, avec plusieurs valeurs possibles (sert à la photo du jour).
export const ecouterParmi = (col, champ, valeurs, cb, erreur) => suivre(col, (d) => valeurs.includes(d[champ]), cb, erreur);
// Une seule fiche ({} si elle n'existe pas encore).
export const ecouterDoc = (col, id, cb, erreur) => suivre(col, (d, i) => i === id, ([f]) => { const { id: _, ...d } = f || {}; cb(d); }, erreur);

// ---------- Écrire ----------
const EFFACER = Symbol("effacer");
// Valeur spéciale : efface un champ quand on l'envoie à modifier().
export const effacer = () => EFFACER;
const changement = (c, v) => (v === EFFACER ? { c } : { c, v });
// { a: { b: 1 } } → [{ c: ["a", "b"], v: 1 }] : les autres champs de « a » restent en place.
const enChemins = (o, avant = []) => Object.entries(o).flatMap(([k, v]) => (v === undefined ? []
  : v && typeof v === "object" && !Array.isArray(v) && Object.keys(v).length ? enChemins(v, [...avant, k]) : [changement([...avant, k], v)]));

let numero = 0;
// La promesse est tenue quand le serveur a accepté l'écriture. Sans réseau, elle attend.
function ecrire(col, id, mode, champs = null) {
  if (!moi) return Promise.reject(erreurCode("non-connecte"));
  numero = Math.max(numero + 1, Date.now() * 1000);
  const op = { n: numero, uid: moi.uid, col, id, mode, champs };
  const aGarder = { ...op };                    // sans la promesse, que le téléphone ne sait pas ranger
  local("file", (t) => t.put(aGarder));
  const promesse = new Promise((ok, non) => { op.ok = ok; op.non = non; });
  file.push(op);
  prevenir(col);
  vider();
  return promesse;
}
const LETTRES = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
const nouvelId = () => [...crypto.getRandomValues(new Uint8Array(20))].map((n) => LETTRES[n % LETTRES.length]).join("");

export const creer = (col, data) => ecrire(col, nouvelId(), "remplacer", data);
export const supprimer = (col, id) => ecrire(col, id, "supprimer");
export const ecrireDoc = (col, id, data) => ecrire(col, id, "remplacer", data);
// maNote : undefined = inchangée, 0 = retirée, 1 à 5 = nouvelle note.
// On n'écrit que "ratings.<monUid>" : la note de l'autre n'est jamais écrasée.
export function modifier(col, id, champs, uid, maNote) {
  const l = Object.entries(champs).filter(([, v]) => v !== undefined).map(([k, v]) => changement(k.split("."), v));
  if (maNote !== undefined) l.push(changement(["ratings", uid], maNote === 0 ? EFFACER : maNote));
  return ecrire(col, id, "modifier", l);
}
// Modifie seulement les champs donnés de MA fiche membre (prénom, thème…).
export const majMembre = (uid, champs) => ecrire("membres", uid, "fusionner", enChemins(champs));
// Une fiche par jour où chacun n'écrit que SON champ (notes d'envie du repas…). champs null = effacer mon champ.
export const majChampJour = (col, id, uid, champs) =>
  ecrire(col, id, "fusionner", champs === null ? [changement([uid], EFFACER)] : enChemins({ [uid]: champs }));

// ---------- File d'attente ----------
// Pas de réseau, serveur en panne, ou connexion à renouveler (401) : on réessaiera. Le reste est un vrai refus.
const passager = (r) => !r.status || r.status >= 500 || [401, 408, 429].includes(r.status);
const codeDe = (e) => (e.code === "42501" ? "permission-denied" : e.code === "P0002" ? "not-found" : e.code || e.message || "inconnu");

let vidange = false, essais = 0, minuteurFile;
async function vider() {
  if (vidange) return;
  vidange = true;
  clearTimeout(minuteurFile);
  try {
    while (moi && file.length) {
      const op = file[0];
      const r = await sb.rpc("ecrire", { p_col: op.col, p_id: op.id, p_mode: op.mode, p_champs: op.champs }).then((x) => x, () => ({ status: 0, error: {} }));
      if (file[0] !== op) continue;               // on s'est déconnecté entre-temps
      if (r.error && passager(r)) {
        minuteurFile = setTimeout(vider, Math.min(60000, 2000 * 2 ** essais++));
        return;
      }
      essais = 0;
      file.shift();
      local("file", (t) => t.delete(op.n));
      if (r.error) { prevenir(op.col); op.non?.(erreurCode(codeDe(r.error))); continue; }
      const l = r.data?.[0];
      if (l) ranger({ col: op.col, id: op.id, data: l.data, version: l.version }); else oublier(op.col, op.id);
      op.ok?.({ id: op.id });
    }
  } finally { vidange = false; }
}

// ---------- Synchroniser ----------
let touchees = new Set();      // fiches changées pendant une synchronisation : elles sont plus fraîches qu'elle
function ranger({ col, id, data, version }) {
  const cle = cleDe(col, id), f = { cle, col, id, data, version: Number(version) };
  touchees.add(cle);
  prevenir(col);
  if ((fiches.get(cle)?.version ?? -1) >= f.version) return;
  fiches.set(cle, f);
  local("fiches", (t) => t.put(f));
}
function oublier(col, id) {
  const cle = cleDe(col, id);
  touchees.add(cle);
  prevenir(col);
  if (fiches.delete(cle)) local("fiches", (t) => t.delete(cle));
}
// Les photos du jour passées restent sur le serveur, sans être téléchargées.
const ancienne = (col, id) => {
  const j = col === "reglages" && /^photo-(\d{4}-\d\d-\d\d)-/.exec(id)?.[1];
  return !!j && Date.now() - Date.parse(j) > 3 * 86400000;
};

// Tout ce que ce téléphone a reçu, tel quel, sauf les photos du jour (sert à la copie, copie.js).
export const tout = () => [...new Set([...fiches.values()].map((f) => f.col))].flatMap((col) => [...vue(col)].filter(([, d]) => d.type !== "photo").map(([id, data]) => ({ col, id, data })));

// Les photos du jour entre deux dates ("AAAA-MM-JJ"), dans l'ordre. Demandées au serveur : il faut du réseau.
// Par petits paquets, chacune pèse environ 200 Ko. avance(déjà reçues, total) sert à afficher où on en est.
export async function photosPassees(debut, fin, avance = () => {}) {
  const lire = async (requete) => { const { data, error } = await requete; if (error) throw erreurCode(codeDe(error)); return data; };
  const table = () => sb.from("documents");
  const ids = [];
  for (let de = 0; ; de += 1000) {
    const l = await lire(table().select("id").eq("col", "reglages").eq("data->>type", "photo").gte("data->>photoJour", debut).lte("data->>photoJour", fin).order("id").range(de, de + 999));
    ids.push(...l.map((f) => f.id));
    if (l.length < 1000) break;
  }
  const photos = [];
  for (let n = 0; n < ids.length; n += 10) {
    photos.push(...(await lire(table().select("id, data").eq("col", "reglages").in("id", ids.slice(n, n + 10)))).map((f) => ({ id: f.id, ...f.data })));
    avance(photos.length, ids.length);
  }
  return photos.sort((a, b) => a.photoJour.localeCompare(b.photoJour) || (a.cree || 0) - (b.cree || 0));
}

let enCours = false, encore = false, minuteurSynchro, essaisSynchro = 0;
// Compare la liste des versions du serveur à la copie du téléphone, et ne télécharge que ce qui a changé.
async function synchroniser() {
  if (enCours) { encore = true; return; }
  enCours = true; encore = false;
  clearTimeout(minuteurSynchro);
  touchees = new Set();
  const uid = moi?.uid;
  const lire = async (requete) => {
    const r = await requete.then((x) => x, () => ({ status: 0, error: {} }));
    if (r.error) throw Object.assign(erreurCode(codeDe(r.error)), { passager: passager(r) });
    if (moi?.uid !== uid) throw Object.assign(erreurCode("change"), { change: true });
    return r.data;
  };
  try {
    if (!uid) return;
    const serveur = new Map();
    for (let de = 0; ; de += 1000) {             // 1000 lignes : le maximum que le serveur donne d'un coup
      const l = await lire(sb.from("documents").select("col, id, version").order("col").order("id").range(de, de + 999));
      for (const f of l) if (!ancienne(f.col, f.id)) serveur.set(cleDe(f.col, f.id), f);
      if (l.length < 1000) break;
    }
    for (const f of [...fiches.values()]) if (!serveur.has(f.cle) && !touchees.has(f.cle)) oublier(f.col, f.id);
    const parCol = {};
    for (const [cle, f] of serveur) if (fiches.get(cle)?.version !== Number(f.version)) (parCol[f.col] ??= []).push(f.id);
    // Par petits paquets : certaines fiches portent des photos.
    const paquets = Object.entries(parCol).flatMap(([col, ids]) => Array.from({ length: Math.ceil(ids.length / 25) }, (_, i) => [col, ids.slice(i * 25, i * 25 + 25)]));
    await Promise.all(Array.from({ length: 4 }, async () => {
      for (let p; (p = paquets.shift()); )
        for (const f of await lire(sb.from("documents").select("col, id, data, version").eq("col", p[0]).in("id", p[1])))
          if (!touchees.has(cleDe(f.col, f.id))) ranger(f);
    }));
    essaisSynchro = 0;
    localStorage.setItem("nous2-copie", uid);
  } catch (e) {
    if (e.change) { encore = !!moi; return; }
    if (e.passager) minuteurSynchro = setTimeout(synchroniser, Math.min(60000, 3000 * 2 ** essaisSynchro++));
    else for (const x of ecoutes) x.erreur?.(e);
  } finally {
    enCours = false;
    if (moi?.uid === uid && moi && !charge) { charge = true; prevenir("*"); }
    if (encore) synchroniser();
  }
}

// Le serveur nous prévient de chaque changement de l'autre.
let canal = null;
function brancher() {
  canal = sb.channel("documents").on("postgres_changes", { event: "*", schema: "public", table: "documents" }, (p) => {
    if (p.eventType === "DELETE") return p.old?.id ? oublier(p.old.col, p.old.id) : synchroniser();
    if (p.errors?.length || !p.new?.data) return synchroniser();   // trop gros pour ce canal : on va le chercher
    if (!ancienne(p.new.col, p.new.id)) ranger(p.new);
  }).subscribe((etat) => { if (etat === "SUBSCRIBED") synchroniser(); });
}
const reveil = () => { if (moi && !document.hidden) { vider(); synchroniser(); } };
addEventListener("online", reveil);
document.addEventListener("visibilitychange", reveil);

// ---------- Connexion ----------
async function definir(u) {
  if (u?.uid === moi?.uid) return;
  if (canal) { sb.removeChannel(canal); canal = null; }
  clearTimeout(minuteurFile); clearTimeout(minuteurSynchro);
  moi = u; fiches = new Map(); file = []; charge = false;
  if (u) localStorage.setItem(CLE_MOI, JSON.stringify(u));
  else { localStorage.removeItem(CLE_MOI); localStorage.removeItem("nous2-copie"); local("fiches", (t) => t.clear()); }
  dire(u);
  if (!u) return;
  const aMoi = localStorage.getItem("nous2-copie") === u.uid;
  if (!aMoi) await local("fiches", (t) => t.clear());
  const [gardees, attente] = await Promise.all([local("fiches", (t) => t.getAll(), "readonly"), local("file", (t) => t.getAll(), "readonly")]);
  if (moi !== u) return;
  for (const f of gardees || []) {
    if (ancienne(f.col, f.id)) local("fiches", (t) => t.delete(f.cle));
    else if (!fiches.has(f.cle)) fiches.set(f.cle, f);
  }
  const deja = new Set(file.map((o) => o.n));
  file = [...(attente || []).filter((o) => o.uid === u.uid && !deja.has(o.n)), ...file];
  if (aMoi) { charge = true; prevenir("*"); }
  brancher();
  vider();
  synchroniser();
}

const utilisateur = (session) => {
  const uid = session?.user?.app_metadata?.uid;
  return uid ? { uid, email: session.user.email } : null;
};

export async function surConnexion(cb) {
  dire = cb;
  // Déjà connecté la dernière fois : on ouvre tout de suite, même sans réseau.
  const connu = lireLocal(CLE_MOI), session = !!localStorage.getItem(CLE_SESSION);
  if (connu?.uid && session) definir(connu);
  sb.auth.onAuthStateChange((quoi, s) => {
    const u = utilisateur(s);
    // Hors de cet appel : la bibliothèque interdit de s'en servir pendant qu'elle nous prévient.
    if (u) setTimeout(() => definir(u));
    // Pas de session au démarrage : si elle est encore rangée sur le téléphone, c'est juste le réseau qui manque.
    else if (quoi === "SIGNED_OUT" || (quoi === "INITIAL_SESSION" && session && !localStorage.getItem(CLE_SESSION))) setTimeout(() => (moi ? definir(null) : dire(null)));
  });
  if (session) return;
  // Premier lancement depuis Firebase : on reprend la connexion et les données sans rien demander.
  const jeton = await demenagement.ancienJeton();
  if (!jeton) return dire(null);
  try { await ouvrirAvec({ jeton }); } catch { if (!moi) dire(null); }
}

async function ouvrirAvec(preuve) {
  const { error } = await sb.auth.verifyOtp({ token_hash: await demenagement.demander(preuve), type: "email" });
  if (error) throw erreurCode(error.code || "copie-impossible");
  demenagement.termine();
}

export async function connecter(email, mdp) {
  const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password: mdp });
  if (!error) return demenagement.termine();
  if (error.code !== "invalid_credentials") throw erreurCode(error.status ? error.code || "inconnu" : "reseau");
  await ouvrirAvec({ email: email.trim(), mdp });   // peut-être l'ancien mot de passe, pas encore repris
}

export async function deconnecter() {
  demenagement.termine();          // sinon l'ancienne connexion Firebase nous reconnecterait toute seule
  await sb.auth.signOut({ scope: "local" }).catch(() => {});
  localStorage.removeItem(CLE_SESSION);
  definir(null);
}
