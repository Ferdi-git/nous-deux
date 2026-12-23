package fr.nousdeux.widget;

import android.content.Context;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.util.Base64;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.ZoneId;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Parle à Supabase, avec le compte de la personne. Ne fait que lire. Le mot de passe n'est jamais gardé. */
final class Serveur {
  static String BASE = "https://hnjrhlxzijhdilonhplb.supabase.co";
  // Clé publique, la même que dans supabase-config.js : ce sont les règles de la base qui protègent les données.
  private static final String CLE = "sb_publishable__xjL5uGsGcXXVWJu9x72_w_0iVpWDnc";
  static final ZoneId PARIS = ZoneId.of("Europe/Paris");

  static final class Refus extends IOException {
    final int statut; final String code;
    Refus(int statut, String code) { super(code); this.statut = statut; this.code = code; }
  }

  static SharedPreferences prefs(Context c) { return c.getSharedPreferences("nousdeux", Context.MODE_PRIVATE); }
  static boolean connecte(Context c) { return prefs(c).contains("refresh"); }
  static File photo(Context c) { return new File(c.getFilesDir(), "photo.jpg"); }
  static LocalDate jour() { return LocalDate.now(PARIS); }

  // ---------- Connexion ----------
  static synchronized void connecter(Context c, String email, String mdp) throws IOException, JSONException {
    JSONObject preuve = new JSONObject().put("email", email.trim()).put("password", mdp), s;
    try {
      s = new JSONObject(appeler("POST", "/auth/v1/token?grant_type=password", null, preuve));
    } catch (Refus e) {
      if (!e.code.equals("invalid_credentials")) throw e;
      // Peut-être l'ancien mot de passe, pas encore repris de Firebase : comme dans l'app (demenagement.js).
      JSONObject code = new JSONObject(appeler("POST", "/functions/v1/demenagement", null, new JSONObject().put("email", email.trim()).put("mdp", mdp)));
      s = new JSONObject(appeler("POST", "/auth/v1/verify", null, new JSONObject().put("type", "email").put("token_hash", code.getString("code"))));
    }
    JSONObject compte = s.getJSONObject("user").optJSONObject("app_metadata");
    String uid = compte == null ? "" : compte.optString("uid");
    if (uid.isEmpty()) throw new Refus(403, "compte-inconnu");
    oublier(c);
    prefs(c).edit().putString("uid", uid).commit();
    garder(c, s);
  }

  static synchronized void oublier(Context c) {
    prefs(c).edit().clear().commit();
    photo(c).delete();
  }

  private static void garder(Context c, JSONObject s) throws JSONException {
    prefs(c).edit().putString("acces", s.getString("access_token")).putString("refresh", s.getString("refresh_token"))
        .putLong("fin", System.currentTimeMillis() + s.optLong("expires_in", 3600) * 1000).commit();
  }

  private static String jeton(Context c) throws IOException, JSONException {
    SharedPreferences p = prefs(c);
    if (System.currentTimeMillis() < p.getLong("fin", 0) - 60000) return p.getString("acces", "");
    try {
      garder(c, new JSONObject(appeler("POST", "/auth/v1/token?grant_type=refresh_token", null, new JSONObject().put("refresh_token", p.getString("refresh", "")))));
    } catch (Refus e) {
      // Vrai refus (déconnecté ailleurs) : il faut se reconnecter. Une panne du serveur, elle, ne déconnecte pas.
      if (e.statut == 400 || e.statut == 401 || e.statut == 403) oublier(c);
      throw e;
    }
    return p.getString("acces", "");
  }

  // ---------- Lire ----------
  /** Met à jour ce que le widget montre. Lève une erreur sans réseau : l'ancien contenu reste. */
  static synchronized void actualiser(Context c) throws IOException, JSONException {
    if (!connecte(c)) return;
    String jeton = jeton(c), moi = prefs(c).getString("uid", "");
    SharedPreferences.Editor e = prefs(c).edit();
    JSONArray membres = lire(jeton, "col=eq.membres&select=id,nom:data->>nom,humeur:data->humeur");
    String autre = "";
    for (int i = 0; i < membres.length(); i++) {
      JSONObject m = membres.getJSONObject(i);
      if (m.getString("id").equals(moi) || m.isNull("nom")) continue;
      autre = m.getString("id");
      JSONObject h = m.optJSONObject("humeur");
      e.putString("nom", m.getString("nom")).putString("humeur", h == null ? "" : h.optString("emoji")).putString("humeurJour", h == null ? "" : h.optString("jour"));
    }
    if (autre.isEmpty()) { e.putLong("lu", System.currentTimeMillis()).commit(); return; }

    LocalDate j = jour();
    String auj = "photo-" + j + "-" + autre, hier = "photo-" + j.minusDays(1) + "-" + autre, trajet = "arrive-" + autre;
    // D'abord les versions seulement : une photo pèse 200 Ko, on ne la reprend que si elle a changé.
    JSONArray l = lire(jeton, "col=eq.reglages&id=in.(" + enc("\"" + auj + "\",\"" + hier + "\"") + ")&select=id,version,cree:data->cree&order=id.desc&limit=1");
    if (l.length() == 0) { photo(c).delete(); e.remove("photo"); }
    else {
      JSONObject p = l.getJSONObject(0);
      String version = p.getString("id") + "/" + p.get("version");
      if (!version.equals(prefs(c).getString("photo", "")) || !photo(c).exists()) {
        JSONArray d = lire(jeton, "col=eq.reglages&id=eq." + enc(p.getString("id")) + "&select=image:data->>image");
        if (d.length() > 0 && garderPhoto(c, d.getJSONObject(0).optString("image"))) e.putString("photo", version).putLong("photoCree", p.optLong("cree"));
      }
    }
    JSONArray a = lire(jeton, "col=eq.reglages&id=eq." + enc(trajet) + "&select=data");
    if (a.length() == 0) e.remove("arrive"); else e.putString("arrive", a.getJSONObject(0).getJSONObject("data").toString());
    e.putLong("lu", System.currentTimeMillis()).commit();
  }

  private static boolean garderPhoto(Context c, String image) throws IOException {
    String debut = "data:image/jpeg;base64,";
    if (!image.startsWith(debut)) return false;
    byte[] octets;
    try { octets = Base64.decode(image.substring(debut.length()), Base64.DEFAULT); } catch (IllegalArgumentException x) { return false; }
    Bitmap b = BitmapFactory.decodeByteArray(octets, 0, octets.length);
    if (b == null) return false;
    // Un widget n'accepte pas de grandes images.
    float k = Math.min(1f, 800f / Math.max(b.getWidth(), b.getHeight()));
    if (k < 1) b = Bitmap.createScaledBitmap(b, Math.max(1, Math.round(b.getWidth() * k)), Math.max(1, Math.round(b.getHeight() * k)), true);
    File neuf = new File(c.getFilesDir(), "photo.tmp");
    try (FileOutputStream f = new FileOutputStream(neuf)) { b.compress(Bitmap.CompressFormat.JPEG, 88, f); }
    return neuf.renameTo(photo(c));
  }

  private static JSONArray lire(String jeton, String requete) throws IOException, JSONException {
    return new JSONArray(appeler("GET", "/rest/v1/documents?" + requete.replace(">", "%3E"), jeton, null));
  }
  private static String enc(String s) throws IOException { return URLEncoder.encode(s, "UTF-8"); }

  private static String appeler(String methode, String chemin, String jeton, JSONObject corps) throws IOException {
    HttpURLConnection h = (HttpURLConnection) new URL(BASE + chemin).openConnection();
    try {
      h.setRequestMethod(methode);
      h.setConnectTimeout(15000); h.setReadTimeout(30000);
      h.setRequestProperty("apikey", CLE);
      if (jeton != null) h.setRequestProperty("Authorization", "Bearer " + jeton);
      if (corps != null) {
        h.setDoOutput(true);
        h.setRequestProperty("Content-Type", "application/json");
        h.getOutputStream().write(corps.toString().getBytes(StandardCharsets.UTF_8));
      }
      int statut = h.getResponseCode();
      String texte = texte(statut < 400 ? h.getInputStream() : h.getErrorStream());
      if (statut < 400) return texte;
      String code = "";
      try { JSONObject o = new JSONObject(texte); code = o.optString("error_code", o.optString("erreur", o.optString("code"))); } catch (JSONException x) { /* pas du JSON */ }
      throw new Refus(statut, code);
    } finally { h.disconnect(); }
  }
  private static String texte(InputStream i) throws IOException {
    if (i == null) return "";
    ByteArrayOutputStream s = new ByteArrayOutputStream();
    byte[] t = new byte[8192];
    for (int n; (n = i.read(t)) > 0; ) s.write(t, 0, n);
    i.close();
    return s.toString("UTF-8");
  }
}
