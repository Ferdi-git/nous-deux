// Thèmes de couleur, et la date du jour à Paris.

// Les 5 thèmes. Les couleurs complètes sont dans style.css (html[data-t=...]).
export const THEMES = {
  rose:  { nom: "Rose",  emoji: "🌸", a: "#ff8a65", b: "#d6456f", barre: "#ffe3e8" },
  ocean: { nom: "Océan", emoji: "🌊", a: "#3fc1e0", b: "#2f6fdb", barre: "#d8eaff" },
  sauge: { nom: "Sauge", emoji: "🌿", a: "#a3c76b", b: "#3d8b5f", barre: "#dcefdf" },
  peche: { nom: "Pêche", emoji: "🍑", a: "#ffb347", b: "#e8662a", barre: "#ffe2cc" },
  nuit:  { nom: "Nuit",  emoji: "🌙", a: "#f472b6", b: "#a78bfa", barre: "#15122a" },
};
const valide = (t) => (THEMES[t] ? t : "rose");

export function appliquerTheme(t) {
  t = valide(t);
  document.documentElement.dataset.t = t;
  try { localStorage.setItem("nous2-theme", t); } catch {}
  // Couleur de la barre d'état (Android).
  for (const m of document.querySelectorAll('meta[name="theme-color"]')) m.content = t === "nuit" ? THEMES.nuit.barre : m.media.includes("dark") ? "#140f11" : THEMES[t].barre;
}
// Au démarrage : le dernier thème utilisé, pour ne pas voir l'app clignoter.
try { appliquerTheme(localStorage.getItem("nous2-theme")); } catch { appliquerTheme("rose"); }

// La journée change à minuit, heure de Paris (sert au vote du repas).
export const jourParis = () => new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris" }).format(new Date());
