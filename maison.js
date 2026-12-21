// La maison vivante, en haut du Ménage : une seule maison pour vous deux.
// Elle grandit avec le nombre total de tâches faites et ne rétrécit pas avec le temps ; elle s'empoussière quand personne ne fait rien.
// Rien n'est enregistré : tout se calcule à partir des tâches.
import { versDate } from "./sorties.js";

// Pour changer le jeu : le nom de chaque niveau et le nombre de tâches (à vous deux) pour l'atteindre.
const NIVEAUX = [["Cabane", 0], ["Maisonnette", 10], ["Maison fleurie", 30], ["Grande maison", 60], ["Maison de rêve", 100]];
const TAILLES = [.7, .82, .92, 1, 1.06];
// Les humeurs : à partir de combien de jours sans aucune tâche, et la phrase affichée.
const HUMEURS = [[0, "La maison brille, merci vous deux ♥"], [2, "Un petit coup de balai ?"], [4, "Les fleurs ont besoin de vous…"], [7, "Chut, elle dort. Une tâche la réveille !"]];

// ---------- Le dessin ----------
// data-l : visible dès ce niveau ; data-sale : dès cette humeur ; data-propre : jusqu'à cette humeur ; data-seul : dans cette humeur seulement.
const fleur = (x,y,h,c,l)=>`<g data-l="${l}"><g class="tige"><path d="M${x} ${y}V${y-h}" stroke="#4c9a56" stroke-width="3" stroke-linecap="round"/><path d="M${x} ${y-h*.35}q8-1 9-8q-8 0-9 8" fill="#4c9a56"/>${[0,72,144,216,288].map(a=>`<circle cx="${x+5*Math.sin(a*Math.PI/180)}" cy="${y-h-5*Math.cos(a*Math.PI/180)}" r="4.2" fill="${c}"/>`).join('')}<circle cx="${x}" cy="${y-h}" r="3.4" fill="#ffd35c"/></g></g>`;
const oiseau = (x,y,c,s)=>`<g transform="translate(${x} ${y}) scale(${s} 1)"><path d="M-9-7l-8-3 3 8z" fill="${c}"/><ellipse cx="0" cy="-7" rx="10" ry="8" fill="${c}"/><circle cx="7" cy="-13" r="6" fill="${c}"/><path d="M12-14l6 2-6 2z" fill="#f5a524"/><path d="M-5-8q5 7 9 0" fill="#fff" opacity=".45"/><circle data-propre="2" cx="8.5" cy="-14" r="1.5" fill="#2b2226"/><path data-sale="3" d="M6.5-14q2 2 4 0" stroke="#2b2226" stroke-width="1.4" fill="none"/></g>`;
const feuille = (x,y,r,c)=>`<path d="M${x} ${y}q6-7 12 0q-6 6-12 0" fill="${c}" transform="rotate(${r} ${x} ${y})"/>`;
const eclat = (x,y,r)=>`<path class="eclat" d="M${x} ${y-r}q${r*.15} ${r*.85} ${r} ${r}q${-r*.85} ${r*.15} ${-r} ${r}q${-r*.15} ${-r*.85} ${-r} ${-r}q${r*.85} ${-r*.15} ${r} ${-r}" fill="#ffd35c" stroke="#fff" stroke-width="1"/>`;
const herbe = (x,y)=>`<path d="M${x} ${y}q-2-12-8-16M${x} ${y}q0-14 2-21M${x} ${y}q3-10 10-14" stroke="#8a8f4a" stroke-width="3" fill="none" stroke-linecap="round"/>`;
const DESSIN = `<svg class="scene-maison" viewBox="0 0 360 280" role="img" aria-label="Votre maison"><g fill="none">
<g class="etoiles-nuit" fill="#fff">${[[30,30],[84,58],[130,22],[228,34],[336,84],[196,14],[20,96]].map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="1.7"/>`).join('')}</g>
<circle cx="306" cy="48" r="22" fill="var(--astre)"/>
<g fill="var(--nuage)" opacity=".85"><path d="M44 72a13 13 0 0 1 4-25a18 18 0 0 1 34-3a14 14 0 0 1 6 28z"/></g>
<g data-sale="2" fill="#b9b3bd"><path d="M262 78a16 16 0 0 1 4-31a22 22 0 0 1 42-4a17 17 0 0 1 8 35z"/></g>
<path d="M0 190q90-50 190-14t170-22v126H0z" fill="var(--col1)"/>
<path d="M0 216q120-34 220-10t140-14v88H0z" fill="var(--col2)"/>
<path d="M0 238q180-14 360 0v42H0z" fill="var(--herbe)"/>
<path d="M166 238h28q4 22 26 42h-78q22-20 24-42" fill="#f3d9b5"/>
<g data-l="3"><path d="M50 242q3-36 0-70h16q-3 34 2 70z" fill="#a5714e"/><g fill="#5aab62"><circle cx="58" cy="142" r="34"/><circle cx="33" cy="162" r="23"/><circle cx="83" cy="162" r="23"/></g><g fill="#7cc47a"><circle cx="50" cy="134" r="17"/></g><g fill="#ee5d6c"><circle cx="38" cy="158" r="5"/><circle cx="72" cy="140" r="5"/><circle cx="80" cy="168" r="5"/></g></g>
<g class="corps"><g class="respire">
 <g data-l="4"><path d="M240 178h62v62h-62z" fill="var(--mur)"/><path d="M234 182l12-26h50l14 26z" fill="#c94f6d"/><rect x="258" y="194" width="30" height="26" rx="5" fill="var(--vitre)" stroke="#fff" stroke-width="4"/><path d="M273 194v26" stroke="#fff" stroke-width="3"/><path d="M254 224h38v7h-38z" fill="#b57a55"/><g fill="#ff9ab5"><circle cx="261" cy="222" r="4.5"/><circle cx="273" cy="221" r="5"/><circle cx="285" cy="222" r="4.5"/></g></g>
 <g data-l="2"><path d="M212 78h20v44h-20z" fill="#b8604f"/><path d="M208 72h28v10h-28z" fill="#9c4d40"/></g>
 <g data-l="2"><g class="fume" data-propre="0" fill="#fff"><circle cx="222" cy="62" r="6"/><circle cx="226" cy="54" r="7"/><circle cx="222" cy="58" r="5"/></g></g>
 <path d="M116 136h128v104H116z" fill="var(--mur)"/>
 <path d="M116 226h128v14H116z" fill="#e7b9a0"/>
 <path d="M98 146L172 80q8-7 16 0l74 66q4 8-6 8H104q-10 0-6-8" fill="#e2607e"/>
 <path d="M104 154h152q10 0 6-8l-6-5q-76 9-152 0l-6 5q-4 8 6 8" fill="#c94f6d"/>
 <circle cx="180" cy="117" r="14" fill="var(--vitre)" stroke="#fff" stroke-width="5"/><path d="M180 104v26M167 117h26" stroke="#fff" stroke-width="3"/>
 <path d="M164 240v-22a16 16 0 0 1 32 0v22z" fill="#4f8fc0" stroke="#fff" stroke-width="3"/><circle cx="189" cy="224" r="2.4" fill="#ffd35c"/>
 <g data-propre="2" fill="#2b2226"><g class="oeil"><circle cx="147" cy="177" r="7"/><circle cx="149.5" cy="174.5" r="2.4" fill="#fff"/></g><g class="oeil"><circle cx="213" cy="177" r="7"/><circle cx="215.5" cy="174.5" r="2.4" fill="#fff"/></g></g>
 <g data-sale="3" stroke="#2b2226" stroke-width="3.5" stroke-linecap="round"><path d="M139 177q8 7 16 0M205 177q8 7 16 0"/></g>
 <g fill="#ff9ab5" opacity=".75"><ellipse cx="134" cy="190" rx="8" ry="5"/><ellipse cx="226" cy="190" rx="8" ry="5"/></g>
 <g stroke="#2b2226" stroke-width="3.5" stroke-linecap="round"><path data-propre="0" d="M168 182q12 16 24 0z" fill="#d6456f" stroke-linejoin="round"/><path data-seul="1" d="M171 187q9 5 18 0"/><path data-seul="2" d="M171 190q9-6 18 0"/></g><ellipse data-seul="3" cx="180" cy="190" rx="4" ry="5" fill="#2b2226"/>
 <g data-sale="1" fill="#8d7b6b" opacity=".55"><g opacity=".45"><ellipse cx="128" cy="216" rx="11" ry="7"/><ellipse cx="228" cy="212" rx="12" ry="8"/><circle cx="215" cy="222" r="5"/><circle cx="140" cy="164" r="5"/></g></g>
 <g data-sale="2"><g stroke="#fff" stroke-width="1.700"><path d="M244 155l-30 0M244 155l-24 20M244 155v32M222 155q0 8 6 13q7 6 16 7M232 155q1 8 12 9"/></g><g fill="#8d7b6b" opacity=".3"><ellipse cx="150" cy="130" rx="16" ry="6"/><ellipse cx="216" cy="136" rx="14" ry="5"/><ellipse cx="180" cy="206" rx="20" ry="4"/></g></g>
 ${oiseau(148,103,"#5b7cfa",1)}${oiseau(209,100,"#ff6f9b",-1)}
 <g data-l="5"><g transform="translate(276 157)" fill="#f0a04b"><path d="M-12 0q-4-20 8-22q14 1 12 22z"/><path d="M7-2q14 2 12-12" stroke="#f0a04b" stroke-width="5" stroke-linecap="round" fill="none"/><circle cx="-5" cy="-25" r="9"/><path d="M-13-28l0-11 8 5zM3-28l0-11-8 5z"/><g fill="#2b2226"><circle cx="-8.5" cy="-26" r="1.5"/><circle cx="-1.5" cy="-26" r="1.5"/></g></g></g>
 <g data-sale="3" class="zz" fill="var(--zz)" font-weight="800" font-family="system-ui,sans-serif"><text x="243" y="122" font-size="15">z</text><text x="254" y="106" font-size="20">z</text><text x="269" y="86" font-size="27">Z</text></g>
</g></g>
<g data-l="3" fill="#fff" stroke="#e8d8d0" stroke-width="1">${[8,24,40,56,72,88].map(x=>`<path d="M${x} 258v-20l5-6 5 6v20z"/>`).join('')}<path d="M4 242h100v5H4z"/></g>
<g data-l="4"><path d="M322 262v-30" stroke="#a5714e" stroke-width="5"/><path d="M306 234v-10a9 9 0 0 1 9-9h18a9 9 0 0 1 9 9v10z" fill="#5b7cfa"/><path d="M324 230l-5-5a3 3 0 0 1 5-3a3 3 0 0 1 5 3z" fill="#fff"/></g>
<g data-l="5"><path d="M80 128Q100 142 116 132" stroke="#7a5a50" stroke-width="2"/><path d="M70 122Q88 160 112 146" stroke="#7a5a50" stroke-width="2"/>${[[76,133,"#ffd35c"],[86,145,"#ff8a65"],[98,149,"#7fd0f0"],[108,147,"#ffd35c"]].map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="4.5" fill="${p[2]}"/>`).join('')}</g>
${fleur(140,262,14,"#ff8a65",1)}${fleur(228,262,24,"#ff7fa3",2)}${fleur(118,264,26,"#8f8bf5",2)}${fleur(252,266,20,"#ffb347",3)}${fleur(272,260,28,"#ff7fa3",3)}${fleur(96,268,18,"#ffb347",4)}${fleur(292,268,22,"#8f8bf5",4)}${fleur(30,272,18,"#ff7fa3",5)}${fleur(60,272,22,"#ff8a65",5)}${fleur(344,270,20,"#ffb347",5)}
<g data-sale="1">${feuille(150,268,20,"#c98a3e")}${feuille(206,254,-30,"#b8713a")}${feuille(240,274,10,"#c98a3e")}${feuille(108,274,-15,"#b8713a")}</g>
<g data-sale="2">${herbe(126,250)}${herbe(238,250)}${herbe(310,272)}${feuille(176,262,40,"#c98a3e")}${feuille(284,272,-20,"#b8713a")}${feuille(70,276,15,"#c98a3e")}</g>
<g data-propre="0">${eclat(104,96,9)}${eclat(262,122,8)}${eclat(126,64,6)}${eclat(250,84,6)}${eclat(318,128,7)}</g>
</g></svg>`;

function regler(svg, niveau, humeur) {
  svg.dataset.h = humeur;
  svg.querySelector(".corps").style.transform = `scale(${TAILLES[niveau]})`;
  svg.querySelectorAll("[data-l]").forEach((e) => e.classList.toggle("la", niveau + 1 >= +e.dataset.l));
  svg.querySelectorAll("[data-sale]").forEach((e) => e.classList.toggle("vu", humeur >= +e.dataset.sale));
  svg.querySelectorAll("[data-propre]").forEach((e) => e.classList.toggle("vu", humeur <= +e.dataset.propre));
  svg.querySelectorAll("[data-seul]").forEach((e) => e.classList.toggle("vu", humeur === +e.dataset.seul));
}

// ---------- Les règles ----------
// taches : toutes les tâches faites. aujourdhui : "AAAA-MM-JJ".
export function etat(taches, aujourdhui) {
  const n = taches.length;
  const niveau = NIVEAUX.findLastIndex(([, seuil]) => n >= seuil);
  const suivant = NIVEAUX[niveau + 1];
  const dernier = taches.map((x) => x.jour || "").sort().at(-1);
  const jours = dernier ? Math.max(0, Math.round((versDate(aujourdhui) - versDate(dernier)) / 864e5)) : 0;
  const humeur = HUMEURS.findLastIndex(([seuil]) => jours >= seuil);
  return { n, niveau, humeur, reste: suivant ? suivant[1] - n : 0,
    progres: suivant ? (n - NIVEAUX[niveau][1]) / (suivant[1] - NIVEAUX[niveau][1]) : 1 };
}

// La carte est gardée d'un affichage à l'autre, pour que la maison change en douceur.
let carte = null, avant = null;

export function creer(el) {
  if (!carte) {
    carte = el("div", { className: "carte carte-maison" }, el("div", { className: "dessin-maison", innerHTML: DESSIN,
      onanimationend: (e) => { if (e.animationName === "maison-saute") e.currentTarget.classList.remove("fete"); } }),
      el("div", { className: "infos-maison" }, el("p"), el("div", {}, el("b"), el("small")), el("div", { className: "barre" }, el("i"))));
  }
  return carte;
}

// À appeler une fois la carte à l'écran.
export function animer(taches, aujourdhui) {
  const e = etat(taches, aujourdhui), dessin = carte.querySelector(".dessin-maison");
  void carte.offsetWidth;   // l'ancien état doit être affiché pour que le changement soit animé
  regler(dessin.firstElementChild, e.niveau, e.humeur);
  carte.querySelector("p").textContent = e.n ? HUMEURS[e.humeur][1] : "Votre maison attend sa première tâche.";
  carte.querySelector("b").textContent = `Niveau ${e.niveau + 1} · ${NIVEAUX[e.niveau][0]}`;
  carte.querySelector("small").textContent = e.reste ? `encore ${e.reste} tâche${e.reste > 1 ? "s" : ""}` : "au complet";
  carte.querySelector(".barre i").style.width = `${e.progres * 100}%`;
  if (avant && e.n > avant) dessin.classList.add("fete");   // une tâche de plus : elle saute de joie
  avant = e.n;
}
