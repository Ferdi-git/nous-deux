// Page d'installation : affiche la bonne explication selon le téléphone.

const ua = navigator.userAgent;
// Les iPad récents se présentent comme des Mac : on les reconnaît à l'écran tactile.
const estIOS = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
const estAndroid = /Android/.test(ua);
// Navigateurs intégrés aux apps (Instagram, Facebook, Messenger, Snapchat, TikTok, LINE…) :
// sur iPhone, ils ne proposent pas « Sur l'écran d'accueil ».
const estDansUneApp = /FBAN|FBAV|FB_IAB|Instagram|Snapchat|musical_ly|BytedanceWebview|Line\/|MicroMessenger|LinkedInApp|Twitter/i.test(ua);
// Déjà ouverte depuis l'icône de l'écran d'accueil ?
const estInstallee = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;

let invitation = null; // fenêtre d'installation fournie par Chrome (Android, ordinateur)

function montrer(id) {
  for (const s of document.querySelectorAll("main > section")) s.hidden = s.id !== id;
}

function toast(message) {
  const t = document.getElementById("toast");
  t.textContent = message;
  t.hidden = false;
  t.classList.add("la");
  clearTimeout(toast.minuteur);
  toast.minuteur = setTimeout(() => (t.hidden = true), 3000);
}

// Choix de l'écran au chargement.
if (estInstallee) montrer("deja");
else if (estIOS) montrer(estDansUneApp ? "ios-autre" : "ios");
else if (estAndroid) montrer("android-manuel"); // remplacé par le gros bouton si Chrome le permet
else montrer("ordi");

// Chrome (Android et ordinateur) prévient quand l'app peut s'installer en un clic.
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault(); // on garde l'invitation pour notre propre bouton
  invitation = e;
  if (!estInstallee) montrer("android");
});

document.getElementById("btn-installer").onclick = async () => {
  if (!invitation) return montrer("android-manuel");
  invitation.prompt();
  const { outcome } = await invitation.userChoice;
  invitation = null; // une invitation ne sert qu'une fois
  if (outcome !== "accepted") montrer("android-manuel");
};

// L'installation est terminée (Chrome).
window.addEventListener("appinstalled", () => {
  invitation = null;
  montrer("deja");
});

// Boutons « Copier le lien ».
for (const b of document.querySelectorAll(".copier")) {
  b.onclick = async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      toast("Lien copié !");
    } catch {
      prompt("Copie ce lien :", location.href);
    }
  };
}

// Le service worker est aussi nécessaire ici pour que Chrome propose l'installation.
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
