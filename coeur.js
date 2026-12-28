// Thèmes de couleur, et la date du jour à Paris.

// Les 5 thèmes. Les couleurs complètes sont dans style.css (html[data-t=...]).
// a et b : les deux couleurs de la pastille. barre : le bandeau du haut, le jour et la nuit.
export const THEMES = {
  rose:  { nom: "Rose",  emoji: "🌸", a: "#ffd9e3", b: "#c2416b", barre: "#c2416b", barreNuit: "#5c1d37" },
  ocean: { nom: "Océan", emoji: "🌊", a: "#cfe1ff", b: "#2259b5", barre: "#2259b5", barreNuit: "#17386f" },
  sauge: { nom: "Sauge", emoji: "🌿", a: "#cdebd6", b: "#2f7350", barre: "#2f7350", barreNuit: "#1c4a33" },
  peche: { nom: "Pêche", emoji: "🍑", a: "#ffdcc4", b: "#c44a12", barre: "#c44a12", barreNuit: "#6b2c0f" },
  nuit:  { nom: "Nuit",  emoji: "🌙", a: "#b39cff", b: "#35286b", barre: "#35286b", barreNuit: "#35286b" },
};
const valide = (t) => (THEMES[t] ? t : "rose");

export function appliquerTheme(t) {
  t = valide(t);
  document.documentElement.dataset.t = t;
  try { localStorage.setItem("nous2-theme", t); } catch {}
  // Couleur de la barre d'état (Android).
  for (const m of document.querySelectorAll('meta[name="theme-color"]')) m.content = m.media.includes("dark") ? THEMES[t].barreNuit : THEMES[t].barre;
}
// Au démarrage : le dernier thème utilisé, pour ne pas voir l'app clignoter.
try { appliquerTheme(localStorage.getItem("nous2-theme")); } catch { appliquerTheme("rose"); }

// La journée change à minuit, heure de Paris (sert au vote du repas).
export const jourParis = () => new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris" }).format(new Date());
