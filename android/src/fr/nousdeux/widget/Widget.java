package fr.nousdeux.widget;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.net.Uri;
import android.view.View;
import android.widget.RemoteViews;
import java.time.Instant;
import java.time.format.DateTimeFormatter;
import org.json.JSONException;
import org.json.JSONObject;

/** Le widget : dessiné avec ce que Serveur a gardé sur le téléphone. */
public class Widget extends AppWidgetProvider {
  static final String SITE = "https://ferdi-git.github.io/nous-deux/";
  // Les mêmes que dans humeur.js.
  private static final String[] HUMEURS = {"😊", "Bien", "🥰", "Love", "🤩", "Au top", "😌", "Zen", "🥺", "Câlin svp", "😋", "Faim", "😴", "Dodo", "😐", "Bof", "😔", "Triste", "😰", "Stress", "😤", "Grrr", "🤒", "Malade"};

  @Override public void onUpdate(Context c, AppWidgetManager g, int[] ids) {
    dessiner(c);
    Tache.programmer(c);
    Tache.maintenant(c);
  }
  @Override public void onDisabled(Context c) { Tache.arreter(c); }

  static void dessiner(Context c) {
    AppWidgetManager.getInstance(c).updateAppWidget(new ComponentName(c, Widget.class), vue(c));
  }

  static String nomHumeur(String emoji) {
    for (int i = 0; i < HUMEURS.length; i += 2) if (HUMEURS[i].equals(emoji)) return HUMEURS[i + 1];
    return "";
  }
  private static String heure(long ms) { return DateTimeFormatter.ofPattern("HH:mm").withZone(Serveur.PARIS).format(Instant.ofEpochMilli(ms)); }

  static RemoteViews vue(Context c) {
    RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget);
    if (!Serveur.connecte(c)) {
      v.setTextViewText(R.id.nom, "Nous Deux");
      v.setTextViewText(R.id.detail, "Touche pour te connecter");
      v.setOnClickPendingIntent(android.R.id.background, PendingIntent.getActivity(c, 0, new Intent(c, Accueil.class), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
      return v;
    }
    SharedPreferences p = Serveur.prefs(c);
    String jour = Serveur.jour().toString(), hier = Serveur.jour().minusDays(1).toString(), nom = p.getString("nom", "Nous Deux");
    String emoji = jour.equals(p.getString("humeurJour", "")) ? p.getString("humeur", "") : "", humeur = nomHumeur(emoji);
    if (humeur.isEmpty()) emoji = "";

    // La photo d'aujourd'hui, sinon celle d'hier. Plus ancienne : on ne la montre plus.
    String quelle = p.getString("photo", "");
    boolean celleDuJour = quelle.startsWith("photo-" + jour), recente = celleDuJour || quelle.startsWith("photo-" + hier);
    Bitmap image = recente ? BitmapFactory.decodeFile(Serveur.photo(c).getPath()) : null;
    if (image != null) v.setImageViewBitmap(R.id.photo, image);
    v.setViewVisibility(R.id.photo, image != null ? View.VISIBLE : View.GONE);
    v.setViewVisibility(R.id.ombre, image != null ? View.VISIBLE : View.GONE);
    v.setViewVisibility(R.id.grand, image == null ? View.VISIBLE : View.GONE);
    v.setTextViewText(R.id.grand, emoji.isEmpty() ? "♥" : emoji);

    v.setTextViewText(R.id.nom, emoji.isEmpty() ? nom : nom + " " + emoji);
    String quand = image == null ? "" : celleDuJour ? "photo " + heure(p.getLong("photoCree", 0)) : "photo d'hier";
    v.setTextViewText(R.id.detail, humeur.isEmpty() ? quand.isEmpty() ? "Humeur ?" : quand.replace("photo", "Photo") : quand.isEmpty() ? humeur : humeur + " · " + quand);

    String trajet = trajet(p.getString("arrive", ""), System.currentTimeMillis());
    v.setViewVisibility(R.id.arrive, trajet.isEmpty() ? View.GONE : View.VISIBLE);
    v.setTextViewText(R.id.arrive, trajet);
    v.setViewVisibility(R.id.partir, View.VISIBLE);
    v.setOnClickPendingIntent(R.id.partir, ouvrir(c, 1, SITE + "?ouvrir=arrive"));
    v.setOnClickPendingIntent(android.R.id.background, ouvrir(c, 2, SITE));
    return v;
  }

  /** « Vers 18:45 », ou vide. L'heure plutôt que « dans 12 min » : le widget ne se redessine pas chaque minute. */
  static String trajet(String json, long maintenant) {
    if (json.isEmpty()) return "";
    try {
      JSONObject t = new JSONObject(json);
      long fin = t.getLong("cree") + t.getLong("minutes") * 60000;
      if (maintenant > fin + 30 * 60000) return "";
      String mot = t.optString("message");
      return "🏠 Vers " + heure(fin) + (mot.isEmpty() ? "" : "\n« " + mot + " »");
    } catch (JSONException e) { return ""; }
  }

  private static PendingIntent ouvrir(Context c, int n, String adresse) {
    Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(adresse)).addCategory(Intent.CATEGORY_BROWSABLE).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
    return PendingIntent.getActivity(c, n, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
  }
}
