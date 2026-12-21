// Déménagement de Firebase vers Supabase, une seule fois par personne.
// L'app envoie soit { jeton } (elle était déjà connectée à Firebase : rien à retaper), soit { email, mdp } (l'ancien mot de passe).
// Firebase vérifie que c'est bien la personne, puis on crée son compte ici et on copie les données qu'elle a le droit de lire.
// Rien n'est modifié ni effacé dans Firebase.
import { createClient } from "npm:@supabase/supabase-js@2.121.0";

// Valeurs publiques de l'ancien projet Firebase.
const PROJET = "nous-deux-3e999";
const CLE = "AIzaSyBy5j4l-3TEO7HVbbcWIWXPpbclTMl8Eos";
const NOUS = ["fI68VemDCacaZ85s1N1FBicbfdB3", "95UnGJHsEURVAbGTD4FwoVaLanH3"];
const COLLECTIONS = ["membres", "notes", "envies", "personnes", "restos", "films", "jeux", "repas", "plats", "sorties", "reglages", "suggestions"];
const BASE = `projects/${PROJET}/databases/(default)/documents`;

const CORS = {
  "Access-Control-Allow-Origin": "https://ferdi-git.github.io",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Vary": "Origin",
};
class Refus extends Error {
  constructor(public code: string, public statut = 400) { super(code); }
}

const admin = createClient(Deno.env.get("SUPABASE_URL")!,
  JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}").default || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  { auth: { persistSession: false, autoRefreshToken: false } });

// deno-lint-ignore no-explicit-any
type Json = any;
async function google(url: string, corps: unknown, jeton = ""): Promise<Json> {
  const r = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(jeton ? { Authorization: `Bearer ${jeton}` } : {}) },
    body: JSON.stringify(corps),
  });
  const d = await r.json();
  if (r.ok) return d;
  console.error("google", url.split("?")[0], r.status, JSON.stringify(d.error?.message ?? d).slice(0, 300));
  if (r.status >= 500 || r.status === 429) throw new Refus("firebase-indisponible", 503);
  throw new Refus("identifiants-invalides", 401);
}

// Une valeur Firestore ({ stringValue: "…" }) → une valeur JSON.
export function valeur(v: Json): unknown {
  const [type, x] = Object.entries(v)[0] as [string, Json];
  switch (type) {
    case "nullValue": return null;
    case "integerValue": return Number(x);
    case "doubleValue": return Number(x);
    case "arrayValue": return (x.values || []).map(valeur);
    case "mapValue": return champs(x.fields);
    case "timestampValue": return Date.parse(x);
    default: return x;   // texte, booléen…
  }
}
const champs = (f: Json = {}) => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, valeur(v)]));

type Fiche = { col: string; id: string; data: Json; maj: string };
const enFiche = (col: string, d: Json): Fiche =>
  ({ col, id: decodeURIComponent(d.name.slice(d.name.lastIndexOf("/") + 1)), data: champs(d.fields), maj: d.updateTime });

// Lit une requête par pages de 20 (les photos sont lourdes) et donne chaque page à « ranger ».
async function lire(jeton: string, col: string, filtre: Json, ranger: (l: Fiche[]) => Promise<void>) {
  let apres: Json = null;
  for (;;) {
    const lignes: Json[] = await google(`https://firestore.googleapis.com/v1/${BASE}:runQuery`, { structuredQuery: {
      from: [{ collectionId: col }],
      ...(filtre ? { where: { fieldFilter: { field: { fieldPath: filtre.champ }, op: "EQUAL", value: filtre.valeur } } } : {}),
      orderBy: [{ field: { fieldPath: "__name__" }, direction: "ASCENDING" }],
      ...(apres ? { startAt: { values: [{ referenceValue: apres }], before: false } } : {}),
      limit: 20,
    } }, jeton);
    const docs = lignes.map((l) => l.document).filter(Boolean);
    if (docs.length) await ranger(docs.map((d) => enFiche(col, d)));
    if (docs.length < 20) return;
    apres = docs.at(-1).name;
  }
}

async function copier(jeton: string, uid: string) {
  const debut = new Date().toISOString();
  const { data: faits, error } = await admin.from("comptes").select("uid, importe").not("importe", "is", null).order("importe").limit(1);
  if (error) throw error;
  // L'autre a déjà tout copié : je n'apporte que mes idées secrètes, et ce qui a changé dans Firebase depuis
  // (sinon une fiche effacée ici reviendrait).
  const depuis = faits[0] ? Date.parse(faits[0].importe) : 0;
  let total = 0;
  const ranger = async (l: Fiche[]) => {
    const garder = l.filter((f) => Date.parse(f.maj) > depuis || (f.col === "idees" && f.data.secret !== false));
    if (!garder.length) return;
    const { data, error } = await admin.rpc("importer", { docs: garder });
    if (error) throw error;
    total += data;
  };
  for (const col of COLLECTIONS) await lire(jeton, col, null, ranger);
  await lire(jeton, "idees", { champ: "secret", valeur: { booleanValue: false } }, ranger);
  await lire(jeton, "idees", { champ: "auteur", valeur: { stringValue: uid } }, ranger);
  // Noté seulement à la fin : si la copie est coupée, elle recommence en entier la fois d'après.
  const fin = await admin.from("comptes").update({ importe: debut }).eq("uid", uid);
  if (fin.error) throw fin.error;
  console.log("copie terminée", total);
}

async function demenager(corps: Json) {
  let jeton: string, uid: string, email: string;
  const mdp = typeof corps.mdp === "string" ? corps.mdp : "";
  if (typeof corps.jeton === "string" && corps.jeton) {
    const r = await google(`https://securetoken.googleapis.com/v1/token?key=${CLE}`, { grant_type: "refresh_token", refresh_token: corps.jeton });
    jeton = r.id_token;
    const u = (await google(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${CLE}`, { idToken: jeton })).users[0];
    uid = u.localId; email = u.email;
  } else if (typeof corps.email === "string" && mdp) {
    const r = await google(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${CLE}`, { email: corps.email.trim(), password: mdp, returnSecureToken: true });
    jeton = r.idToken; uid = r.localId; email = r.email;
  } else throw new Refus("demande-invalide");
  if (!NOUS.includes(uid) || !email) throw new Refus("compte-inconnu", 403);

  const lu = await admin.from("comptes").select("*").eq("uid", uid).maybeSingle();
  if (lu.error) throw lu.error;
  let compte = lu.data;
  if (!compte) {
    const { data, error } = await admin.auth.admin.createUser({ email, email_confirm: true, ...(mdp ? { password: mdp } : {}), app_metadata: { uid } });
    if (error) throw error;
    compte = { uid, user_id: data.user.id, mdp: !!mdp, importe: null };
    const ecrit = await admin.from("comptes").insert({ uid, user_id: compte.user_id, mdp: compte.mdp });
    if (ecrit.error) { await admin.auth.admin.deleteUser(compte.user_id); throw ecrit.error; }
  } else if (mdp) {
    // L'ancien mot de passe ne sert qu'une fois : ensuite, seul celui d'ici compte.
    if (compte.mdp) throw new Refus("identifiants-invalides", 401);
    const { error } = await admin.auth.admin.updateUserById(compte.user_id, { password: mdp });
    if (error) throw error;
    const ecrit = await admin.from("comptes").update({ mdp: true }).eq("uid", uid);
    if (ecrit.error) throw ecrit.error;
  }
  if (!compte.importe) await copier(jeton, uid);

  // Un code à usage unique que l'app échange tout de suite contre sa connexion (aucun e-mail n'est envoyé).
  const lien = await admin.auth.admin.generateLink({ type: "magiclink", email });
  if (lien.error) throw lien.error;
  return { code: lien.data.properties.hashed_token };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    if (req.method !== "POST") throw new Refus("demande-invalide", 405);
    return Response.json(await demenager(await req.json()), { headers: CORS });
  } catch (e) {
    if (!(e instanceof Refus)) console.error("demenagement", e);
    const r = e instanceof Refus ? e : new Refus("copie-impossible", 500);
    return Response.json({ erreur: r.code }, { status: r.statut, headers: CORS });
  }
});
