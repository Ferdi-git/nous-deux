package fr.nousdeux.widget;

import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;
import android.util.Log;

/** Va chercher les nouvelles en arrière-plan : toutes les 15 minutes environ (le minimum d'Android), avec du réseau. */
public class Tache extends JobService {
  private static final int REGULIERE = 1, TOUT_DE_SUITE = 2;

  private static JobInfo.Builder tache(Context c, int id) {
    return new JobInfo.Builder(id, new ComponentName(c, Tache.class)).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY);
  }
  static void programmer(Context c) {
    JobScheduler s = c.getSystemService(JobScheduler.class);
    if (s.getPendingJob(REGULIERE) == null) s.schedule(tache(c, REGULIERE).setPeriodic(15 * 60000).setPersisted(true).build());
  }
  static void maintenant(Context c) { c.getSystemService(JobScheduler.class).schedule(tache(c, TOUT_DE_SUITE).build()); }
  static void arreter(Context c) { c.getSystemService(JobScheduler.class).cancelAll(); }

  @Override public boolean onStartJob(JobParameters p) {
    new Thread(() -> {
      try { Serveur.actualiser(this); } catch (Exception e) { Log.w("NousDeux", "pas de nouvelles : " + e.getMessage()); }
      // Même sans réseau : une humeur d'hier ou un trajet fini doivent disparaître.
      try { Widget.dessiner(this); } finally { jobFinished(p, false); }
    }).start();
    return true;
  }
  @Override public boolean onStopJob(JobParameters p) { return false; }
}
