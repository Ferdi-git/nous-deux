// Ce que partagent les gestes au doigt : la fiche du bas, « Noter à la chaîne » et « Ce soir ».
// Règle : tant que le doigt est posé, l'objet EST le doigt (aucune transition). Au lâcher, une transition finit le mouvement.

// Vitesse du dernier mouvement, en px/ms. Un doigt qui s'arrête avant de lâcher n'a plus de vitesse.
export function vitesse() {
  let x = 0, y = 0, t = 0, vx = 0, vy = 0;
  return {
    debut(px, py, quand) { x = px; y = py; t = quand; vx = vy = 0; },
    bouge(px, py, quand) {
      if (px === x && py === y) return;
      const duree = Math.max(quand - t, 4);
      vx = (px - x) / duree; vy = (py - y) / duree;
      x = px; y = py; t = quand;
    },
    fin: (quand) => (quand - t > 50 ? { vx: 0, vy: 0 } : { vx, vy }),
  };
}

// Où est l'objet à l'écran en ce moment, même au milieu d'une animation : on peut ainsi le rattraper sans saut.
export function position(objet) {
  const m = new DOMMatrixReadOnly(getComputedStyle(objet).transform);
  return { x: m.m41, y: m.m42 };
}

const ELAN = 0.5;                      // px/ms : au-delà, un petit coup de doigt suffit
const DEPART = 240;                           // ms

// Le geste horizontal choisi : 1 à droite, -1 à gauche, 0 si la carte doit revenir. Un coup de doigt en sens inverse annule.
export function sens(d, v, seuil) {
  if (Math.abs(v) > ELAN) return Math.sign(v) === Math.sign(d) && Math.abs(d) > 15 ? Math.sign(d) : 0;
  return Math.abs(d) >= seuil ? Math.sign(d) : 0;
}

// La carte du dessus s'en va dans la direction (dx, dy), celle de dessous monte à sa place, puis on appelle fini.
export function envoler(carte, dx, dy, fini) {
  const loin = Math.max(innerWidth, 500) / (Math.hypot(dx, dy) || 1) * 1.3;
  carte.style.transition = `transform ${DEPART}ms var(--sortie), opacity ${DEPART}ms var(--sortie)`;
  carte.style.transform = `translate(${dx * loin}px, ${dy * loin}px) rotate(${Math.sign(dx) * 24}deg)`;
  carte.style.opacity = "0";
  carte.parentElement.querySelector(".carte-noter:not(.dessus)")?.classList.add("monte");
  setTimeout(fini, DEPART);
}
export function revenir(carte) {
  carte.style.transition = "transform .3s var(--sortie)";
  carte.style.transform = "";
}
