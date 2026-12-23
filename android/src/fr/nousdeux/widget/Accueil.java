package fr.nousdeux.widget;

import android.app.Activity;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.graphics.Color;
import android.os.Bundle;
import android.text.InputType;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup.LayoutParams;
import android.widget.Button;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

/** Le seul écran : se connecter une fois, puis poser le widget. */
public class Accueil extends Activity {
  private LinearLayout page;
  private boolean vivante = true;

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    page = new LinearLayout(this);
    page.setOrientation(LinearLayout.VERTICAL);
    page.setPadding(dp(24), dp(32), dp(24), dp(24));
    ScrollView s = new ScrollView(this);
    s.addView(page);
    setContentView(s);
    if (Serveur.connecte(this)) { pret(); actualiser(); } else connexion("");
  }
  @Override protected void onDestroy() { vivante = false; super.onDestroy(); }

  private int dp(int n) { return Math.round(n * getResources().getDisplayMetrics().density); }
  private <T extends View> T poser(T v, int hauteur, int marge) {
    LinearLayout.LayoutParams l = new LinearLayout.LayoutParams(LayoutParams.MATCH_PARENT, hauteur);
    l.topMargin = dp(marge);
    page.addView(v, l);
    return v;
  }
  private TextView texte(String t, int taille, boolean gras) {
    TextView v = new TextView(this);
    v.setText(t); v.setTextSize(taille); v.setTextColor(Color.parseColor(gras ? "#2b2226" : "#7a6b70"));
    if (gras) v.setTypeface(null, android.graphics.Typeface.BOLD);
    return poser(v, LayoutParams.WRAP_CONTENT, gras ? 12 : 8);
  }
  private Button bouton(String t, boolean principal, View.OnClickListener faire) {
    Button b = new Button(this);
    b.setText(t); b.setAllCaps(false); b.setTextSize(16); b.setOnClickListener(faire); b.setStateListAnimator(null);
    b.setBackgroundResource(principal ? R.drawable.bouton : R.drawable.champ);
    b.setTextColor(principal ? Color.WHITE : Color.parseColor("#2b2226"));
    return poser(b, dp(54), 14);
  }
  private EditText champ(String nom, int type, String remplissage) {
    EditText e = new EditText(this);
    e.setHint(nom); e.setInputType(type); e.setAutofillHints(remplissage); e.setSingleLine(true);
    e.setBackgroundResource(R.drawable.champ); e.setPadding(dp(14), 0, dp(14), 0); e.setTextSize(16); e.setTextColor(Color.parseColor("#2b2226"));
    return poser(e, dp(54), 12);
  }
  private void entete() {
    page.removeAllViews();
    ImageView i = new ImageView(this);
    i.setImageResource(R.mipmap.icone);
    i.setScaleType(ImageView.ScaleType.FIT_START);
    poser(i, dp(72), 0);
  }

  private void connexion(String erreur) {
    entete();
    texte("Le widget de Nous Deux", 26, true);
    texte("Connecte-toi une fois, avec le même e-mail et le même mot de passe que dans l'app.", 16, false);
    EditText email = champ("E-mail", InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS, View.AUTOFILL_HINT_EMAIL_ADDRESS);
    EditText mdp = champ("Mot de passe", InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD, View.AUTOFILL_HINT_PASSWORD);
    TextView etat = new TextView(this);
    etat.setText(erreur); etat.setTextColor(Color.parseColor("#c02a30")); etat.setTextSize(15);
    Button b = bouton("Se connecter", true, null);
    poser(etat, LayoutParams.WRAP_CONTENT, 12);
    b.setOnClickListener(v -> {
      String e = email.getText().toString(), m = mdp.getText().toString();
      if (e.trim().isEmpty() || m.isEmpty()) { etat.setText("Il faut l'e-mail et le mot de passe."); return; }
      b.setEnabled(false); b.setText("Connexion…"); etat.setText("");
      new Thread(() -> {
        String souci = null;
        try { Serveur.connecter(getApplicationContext(), e, m); }
        catch (Serveur.Refus x) { souci = x.statut < 500 ? "E-mail ou mot de passe incorrect." : "Le serveur ne répond pas. Réessaie dans un instant."; }
        catch (Exception x) { souci = "Pas de réseau : réessaie dans un instant."; }
        final String s = souci;
        runOnUiThread(() -> {
          if (!vivante) return;
          if (s == null) { pret(); actualiser(); } else { etat.setText(s); b.setEnabled(true); b.setText("Se connecter"); }
        });
      }).start();
    });
  }

  private void pret() {
    entete();
    texte("C'est prêt ♥", 26, true);
    texte("Voilà ce que montre ton widget. Il se met à jour tout seul, environ toutes les 15 minutes.", 16, false);
    FrameLayout cadre = new FrameLayout(this);
    cadre.addView(Widget.vue(this).apply(getApplicationContext(), cadre));
    poser(cadre, dp(260), 18);
    AppWidgetManager g = getSystemService(AppWidgetManager.class);
    if (g.isRequestPinAppWidgetSupported()) bouton("Ajouter à l'écran d'accueil", true, v -> g.requestPinAppWidget(new ComponentName(this, Widget.class), null, null));
    else texte("Pour le poser : reste appuyé sur l'écran d'accueil, puis Widgets, puis Nous Deux.", 16, true);
    bouton("Actualiser", false, v -> actualiser());
    bouton("Se déconnecter", false, v -> new Thread(() -> {
      Serveur.oublier(getApplicationContext());
      Widget.dessiner(getApplicationContext());
      runOnUiThread(() -> { if (vivante) connexion(""); });
    }).start());
    for (int i = page.getChildCount() - 1; i > 0; i--) if (page.getChildAt(i) instanceof Button) ((Button) page.getChildAt(i)).setGravity(Gravity.CENTER);
  }

  private void actualiser() {
    new Thread(() -> {
      boolean ok = true;
      try { Serveur.actualiser(getApplicationContext()); } catch (Exception e) { ok = false; }
      Widget.dessiner(getApplicationContext());
      final boolean bien = ok;
      runOnUiThread(() -> {
        if (!vivante) return;
        if (!Serveur.connecte(this)) { connexion("Il faut te reconnecter."); return; }
        pret();
        if (!bien) texte("Pas de réseau : ce sont les dernières nouvelles reçues.", 15, false);
      });
    }).start();
  }
}
