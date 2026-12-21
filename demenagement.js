// Passage de Firebase à Supabase (décembre 2026). Quand vous aurez tous les deux ouvert la nouvelle version, ce fichier
// et la fonction supabase/functions/demenagement pourront être retirés.
import { URL_SUPABASE, CLE_SUPABASE } from "./supabase-config.js";

const FAIT = "nous2-demenage";
export const termine = () => localStorage.setItem(FAIT, "1");

// La connexion que Firebase avait gardée sur ce téléphone, ou null.
export async function ancienJeton() {
  if (localStorage.getItem(FAIT)) return null;
  return new Promise((ok) => {
    try {
      const r = indexedDB.open("firebaseLocalStorageDb");
      r.onupgradeneeded = () => r.transaction.abort();      // elle n'existait pas : on ne la crée pas
      r.onerror = r.onblocked = () => ok(null);
      r.onsuccess = () => {
        const db = r.result;
        const finir = (x) => { db.close(); ok(x); };
        try {
          const q = db.transaction("firebaseLocalStorage").objectStore("firebaseLocalStorage").getAll();
          q.onerror = () => finir(null);
          q.onsuccess = () => finir(q.result.find((l) => String(l.fbase_key).startsWith("firebase:authUser:"))?.value?.stsTokenManager?.refreshToken || null);
        } catch { finir(null); }
      };
    } catch { ok(null); }
  });
}

// Copie les données (la première fois) et donne un code de connexion à usage unique.
export async function demander(preuve) {
  const p = document.querySelector("#chargement");
  if (p && preuve.jeton) p.textContent = "On déménage vos données, ça peut prendre une minute…";
  let r, d;
  try {
    r = await fetch(`${URL_SUPABASE}/functions/v1/demenagement`, {
      method: "POST", headers: { "Content-Type": "application/json", apikey: CLE_SUPABASE }, body: JSON.stringify(preuve),
    });
    d = await r.json();
  } catch { throw Object.assign(new Error("reseau"), { code: "reseau" }); }
  if (!r.ok || !d.code) throw Object.assign(new Error(d.erreur), { code: d.erreur || "copie-impossible" });
  return d.code;
}
