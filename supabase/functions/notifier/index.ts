// Envoie une notification au téléphone de l'autre. Appelée seulement par la base (voir les migrations),
// avec le secret rangé dans push_reglages : jamais par l'app.
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const SITE = "https://ferdi-git.github.io/nous-deux/";
const base = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

// Jamais le nom d'un cadeau ici : la notification s'affiche sur l'écran verrouillé.
const MESSAGES: Record<string, (nom: string, emoji: string, minutes: number, texte: string) => { titre: string; texte: string }> = {
  photo: (nom) => ({ titre: `📷 La photo du jour de ${nom}`, texte: "Touche pour la voir." }),
  humeur: (nom, emoji) => ({ titre: `${emoji} L'humeur de ${nom}`, texte: "Et toi, comment tu te sens ?" }),
  cadeau: (nom) => ({ titre: `🎁 ${nom} a ajouté une idée cadeau`, texte: "À voir dans l'onglet Cadeaux." }),
  arrive: (nom, _, minutes, texte) => ({ titre: `🏠 ${nom} arrive dans ${minutes} min`, texte: texte ? `« ${texte} »` : "Touche pour répondre." }),
  reponse: (nom, _, __, texte) => ({ titre: `💬 ${nom} t'a répondu`, texte: texte || "Touche pour voir." }),
};

const reponse = (corps: unknown, status = 200) => Response.json(corps, { status });

Deno.serve(async (req) => {
  const { data: r, error } = await base.from("push_reglages").select("*").eq("id", 1).single();
  if (error) return reponse({ erreur: "réglages illisibles" }, 500);
  if (req.headers.get("x-secret") !== r.secret) return reponse({ erreur: "refusé" }, 401);

  // Premier appel : la fonction fabrique elle-même la paire de clés, qui ne sort jamais de la base.
  if (!r.cle_publique) {
    const cles = webpush.generateVAPIDKeys();
    const { error: e } = await base.from("push_reglages")
      .update({ cle_publique: cles.publicKey, cle_privee: cles.privateKey }).eq("id", 1).is("cle_publique", null);
    return e ? reponse({ erreur: "clés non enregistrées" }, 500) : reponse({ cles: "créées" });
  }

  const { type, uid, nom, emoji, minutes, texte } = await req.json();
  const message = Object.hasOwn(MESSAGES, type) && uid ? MESSAGES[type](nom || "Ton amour", emoji || "💗", minutes || 0, texte || "") : null;
  if (!message) return reponse({ erreur: "message inconnu" }, 400);

  const { data: abonnes, error: e2 } = await base.from("push_abonnements").select("*").neq("uid", uid);
  if (e2) return reponse({ erreur: "abonnements illisibles" }, 500);

  const envois = await Promise.all(abonnes.map(async (a) => {
    try {
      const d = webpush.generateRequestDetails(
        { endpoint: a.endpoint, keys: { p256dh: a.p256dh, auth: a.auth } },
        JSON.stringify({ ...message, type }),
        { vapidDetails: { subject: SITE, publicKey: r.cle_publique, privateKey: r.cle_privee }, TTL: 86400, urgency: "high" },
      );
      const rep = await fetch(d.endpoint, { method: d.method, headers: d.headers as HeadersInit, body: d.body });
      const detail = rep.ok ? "" : (await rep.text()).slice(0, 200);
      // 404 ou 410 : l'app a été désinstallée ou les notifications coupées sur ce téléphone.
      if (rep.status === 404 || rep.status === 410) await base.from("push_abonnements").delete().eq("endpoint", a.endpoint);
      if (!rep.ok) console.error("envoi refusé", rep.status, detail);
      return rep.status;
    } catch (e) {
      console.error("envoi impossible", e);
      return 0;
    }
  }));
  return reponse({ envois });
});
