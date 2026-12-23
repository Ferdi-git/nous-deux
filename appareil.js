// L'appareil photo dans l'app : on voit l'image en direct, on prend la photo, sans quitter Nous Deux.
// (Passer par l'appli photo du téléphone peut faire fermer Nous Deux entre-temps, et la photo est perdue.)
let c = null;            // outils fournis par app.js (el)
export const init = (outils) => { c = outils; };

const dialogue = Object.assign(document.createElement("dialog"), { className: "appareil" });
document.body.append(dialogue);
const DEUX = "nous2-camera-deux";          // « des deux côtés » : une photo avec chaque caméra, le selfie en médaillon
const CLE = "nous2-camera";                 // la dernière caméra choisie : "user" (selfie) ou "environment" (arrière)
let flux = null, demande = 0;               // demande : ignore une caméra qui répond après la fermeture

function arreter() {
  demande++;
  flux?.getTracks().forEach((t) => t.stop());
  flux = null;
}
dialogue.addEventListener("close", arreter);

// surPhoto(image) : la photo prise, en data:image/jpeg. surGalerie() : on préfère une photo déjà prise.
export function ouvrir({ surPhoto, surGalerie }) {
  const { el } = c;
  let cote = localStorage.getItem(CLE) === "user" ? "user" : "environment";
  let deux = localStorage.getItem(DEUX) === "1", premiere = null;    // premiere : la photo déjà prise, en attente de l'autre côté
  const video = el("video", { autoplay: true, muted: true, playsInline: true });
  const message = el("p", { hidden: true });
  const fermer = () => { arreter(); dialogue.close(); };
  const prendre = el("button", { type: "button", className: "declencheur", ariaLabel: "Prendre la photo", disabled: true });
  const tourner = el("button", { type: "button", className: "rond", ariaLabel: "Changer de caméra", textContent: "🔄" });
  const galerie = el("button", { type: "button", className: "rond", ariaLabel: "Choisir dans la galerie", textContent: "🖼️",
    onclick: () => { fermer(); surGalerie(); } });

  const option = el("button", { type: "button", className: "deux-cotes", textContent: "🤳 Des deux côtés", onclick: () => { deux = !deux; localStorage.setItem(DEUX, deux ? "1" : ""); dessinerOption(); } });
  const dessinerOption = () => { option.classList.toggle("on", deux); option.ariaPressed = String(deux); };
  dessinerOption();
  const suite = el("div", { className: "suite-photo", hidden: true });
  const finir = (toile) => { const image = toile.toDataURL("image/jpeg", 0.92); fermer(); surPhoto(image); };
  // Assemble : la première photo en grand, la seconde en médaillon en haut à gauche.
  function assembler(grande, petite) {
    const t = grande.getContext("2d"), l = grande.width * 0.32, h = l * petite.height / petite.width, m = grande.width * 0.04, r = l * 0.14, b = grande.width * 0.009;
    t.setTransform(1, 0, 0, 1, 0, 0);
    t.fillStyle = "#fff"; t.beginPath(); t.roundRect(m - b, m - b, l + 2 * b, h + 2 * b, r + b); t.fill();
    t.save(); t.beginPath(); t.roundRect(m, m, l, h, r); t.clip(); t.drawImage(petite, m, m, l, h); t.restore();
    return grande;
  }

  async function demarrer() {
    arreter();
    const n = demande;
    prendre.disabled = tourner.disabled = true;
    message.hidden = true;
    try {
      const f = await navigator.mediaDevices.getUserMedia({ audio: false,
        video: { facingMode: { ideal: cote }, width: { ideal: 1920 }, height: { ideal: 1440 } } });
      if (n !== demande) return f.getTracks().forEach((t) => t.stop());
      flux = f;
      video.srcObject = f;
      // Un selfie se regarde comme dans un miroir.
      video.classList.toggle("miroir", cote === "user");
      await video.play();
      if (n === demande) prendre.disabled = false;
    } catch (e) {
      if (n !== demande) return;
      message.textContent = e.name === "NotAllowedError"
        ? "L'appareil photo est bloqué. Autorise-le dans les réglages du téléphone, ou choisis une photo avec 🖼️."
        : "L'appareil photo ne répond pas. Tu peux choisir une photo avec 🖼️.";
      if (premiere) message.textContent = "L'autre caméra ne répond pas. Tu peux garder la première photo.";
      message.hidden = false;
    }
    if (n === demande) tourner.disabled = false;
  }

  tourner.onclick = () => {
    cote = cote === "user" ? "environment" : "user";
    localStorage.setItem(CLE, cote);
    demarrer();
  };
  prendre.onclick = () => {
    // On garde exactement ce qui est à l'écran : même cadrage (l'image déborde du cadre), même sens.
    const L = video.videoWidth, H = video.videoHeight;
    if (!L || !H) return;
    const forme = video.clientWidth / video.clientHeight;
    const l = Math.min(L, H * forme), h = Math.min(H, L / forme);
    const toile = Object.assign(document.createElement("canvas"), { width: Math.round(l), height: Math.round(h) });
    const t = toile.getContext("2d");
    if (cote === "user") { t.translate(toile.width, 0); t.scale(-1, 1); }
    t.drawImage(video, (L - l) / 2, (H - h) / 2, l, h, 0, 0, toile.width, toile.height);
    if (premiere) return finir(assembler(premiere, toile));
    if (!deux) return finir(toile);
    // La première est prise : on passe tout de suite à l'autre caméra.
    premiere = toile;
    cote = cote === "user" ? "environment" : "user";
    option.hidden = true; suite.hidden = false; tourner.style.visibility = galerie.style.visibility = "hidden";
    suite.replaceChildren(el("b", { textContent: cote === "user" ? "À ton tour, souris !" : "Et maintenant, ce que tu vois" }), el("button", { type: "button", textContent: "Garder la première seule", onclick: () => finir(premiere) }));
    demarrer();
  };

  dialogue.replaceChildren(
    el("button", { type: "button", className: "rond fermer-appareil", ariaLabel: "Fermer", textContent: "✕", onclick: fermer }),
    el("div", { className: "viseur" }, video, message, option, suite),
    el("div", { className: "commandes" }, galerie, prendre, tourner));
  dialogue.onvisible = demarrer;
  dialogue.showModal();
  demarrer();
}

// L'app passe à l'arrière-plan : on libère la caméra, et on la reprend au retour.
document.addEventListener("visibilitychange", () => {
  if (!dialogue.open) return;
  if (document.hidden) arreter(); else dialogue.onvisible();
});
