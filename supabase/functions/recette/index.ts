// Lit une page de recette et renvoie son nom et ses ingrédients. L'app ne peut pas le faire seule : les sites de cuisine
// n'acceptent pas d'être lus depuis une autre page web. Réservée à nous deux, et rien n'est gardé.
import { createClient } from "npm:@supabase/supabase-js@2.121.0";
import { lireRecette } from "./lire.js";

const CORS = {
  "Access-Control-Allow-Origin": "https://ferdi-git.github.io",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Vary": "Origin",
};
const MAX = 3_000_000;       // octets lus au plus
const base = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, { auth: { persistSession: false, autoRefreshToken: false } });
const reponse = (corps: unknown, status = 200) => Response.json(corps, { status, headers: CORS });

// Seulement de vrais sites, sur Internet : jamais une adresse interne.
const interne = (ip: string) => /^(0|10|127|169\.254|192\.168|192\.0\.0|172\.(1[6-9]|2\d|3[01])|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])|198\.1[89]|2(2[4-9]|[345]\d))\./.test(ip)
  || /^(::|f[cd]|fe[89ab]|ff|64:ff9b:|2002:)/i.test(ip);
async function verifier(url: URL) {
  const hote = url.hostname.toLowerCase();
  if (url.protocol !== "https:" || url.port || url.username || !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(hote) || /\.(local|localhost|internal|home|lan|arpa)$/.test(hote)) throw new Error("adresse");
  const ips = (await Promise.all(["A", "AAAA"].map((t) => Deno.resolveDns(hote, t as "A").catch(() => [])))).flat();
  if (ips.some(interne)) throw new Error("adresse");
}

async function lirePage(lien: string): Promise<string> {
  let url = new URL(lien);
  if (url.protocol === "http:") url.protocol = "https:";
  const signal = AbortSignal.timeout(12000);
  for (let saut = 0; saut < 5; saut++) {
    await verifier(url);
    const r = await fetch(url, { redirect: "manual", signal, headers: { "User-Agent": "Mozilla/5.0 (compatible; lecteur-de-recettes)", "Accept": "text/html", "Accept-Language": "fr,en;q=0.7" } });
    const suite = r.status >= 300 && r.status < 400 && r.headers.get("location");
    if (suite) { await r.body?.cancel(); url = new URL(suite, url); continue; }
    if (!r.ok || !r.body) { await r.body?.cancel(); throw new Error("refuse"); }
    const morceaux: Uint8Array[] = [];
    let taille = 0;
    for await (const m of r.body) { morceaux.push(m); if ((taille += m.length) > MAX) break; }
    const jeu = /charset=["']?([\w-]+)/i.exec(r.headers.get("content-type") || "")?.[1] || "utf-8";
    const octets = new Uint8Array(await new Blob(morceaux as BlobPart[]).arrayBuffer());
    try { return new TextDecoder(jeu).decode(octets); } catch { return new TextDecoder().decode(octets); }
  }
  throw new Error("refuse");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const jeton = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const { data } = await base.auth.getUser(jeton);
  if (!data?.user?.app_metadata?.uid) return reponse({ erreur: "non-connecte" }, 401);
  try {
    const { lien } = await req.json();
    if (typeof lien !== "string" || lien.length > 2000) throw new Error("adresse");
    const recette = lireRecette(await lirePage(lien));
    return reponse(recette || { erreur: "sans-recette" });
  } catch (e) {
    const m = (e as Error).message;
    return reponse({ erreur: ["refuse", "adresse"].includes(m) ? m : "injoignable" });
  }
});
