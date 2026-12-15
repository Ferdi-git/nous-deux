// Tout ce qui parle à Firebase est ici. app.js ne connaît que ces fonctions.
import { firebaseConfig } from "./firebase-config.js";

const V = "https://www.gstatic.com/firebasejs/13.5.0";
const [{ initializeApp }, A, F] = await Promise.all([
  import(`${V}/firebase-app.js`),
  import(`${V}/firebase-auth.js`),
  import(`${V}/firebase-firestore.js`),
]);

export const configuree = firebaseConfig.apiKey !== "A_REMPLACER";
let auth, db;
if (configuree) {
  const app = initializeApp(firebaseConfig);
  auth = A.getAuth(app);
  // Cache local : l'app s'ouvre hors ligne et synchronise au retour du réseau.
  db = F.initializeFirestore(app, {
    localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }),
  });
}

export const surConnexion = (cb) => A.onAuthStateChanged(auth, cb);
export const connecter = (email, mdp) => A.signInWithEmailAndPassword(auth, email, mdp);
export const deconnecter = () => A.signOut(auth);

export const ecouter = (col, cb, erreur) =>
  F.onSnapshot(F.collection(db, col), (s) => cb(s.docs.map((d) => ({ id: d.id, ...d.data() }))), erreur);

export const creer = (col, data) => F.addDoc(F.collection(db, col), data);
export const supprimer = (col, id) => F.deleteDoc(F.doc(db, col, id));
// Valeur spéciale : efface un champ quand on l'envoie à modifier().
export const effacer = () => F.deleteField();
export const ecrireMembre = (uid, nom) => F.setDoc(F.doc(db, "membres", uid), { nom });

// maNote : undefined = inchangée, 0 = retirée, 1 à 5 = nouvelle note.
// On n'écrit que "ratings.<monUid>" : la note de l'autre n'est jamais écrasée.
export function modifier(col, id, champs, uid, maNote) {
  const maj = { ...champs };
  if (maNote !== undefined) maj[`ratings.${uid}`] = maNote === 0 ? F.deleteField() : maNote;
  return F.updateDoc(F.doc(db, col, id), maj);
}

// Écoute seulement les documents où champ == valeur (sert aux idées cadeaux secrètes).
export const ecouterSi = (col, champ, valeur, cb, erreur) =>
  F.onSnapshot(F.query(F.collection(db, col), F.where(champ, "==", valeur)),
    (s) => cb(s.docs.map((d) => ({ id: d.id, ...d.data() }))), erreur);

// Modifie seulement les champs donnés de MON document membre (prénom, thème…).
export const majMembre = (uid, champs) => F.setDoc(F.doc(db, "membres", uid), champs, { merge: true });

// « Je t'aime » du jour : un document par jour, un champ par personne.
export const ecouterJour = (jour, cb, erreur) =>
  F.onSnapshot(F.doc(db, "jetaime", jour), (d) => cb(d.exists() ? d.data() : {}), erreur);
export const direJeTaime = (jour, uid, theme) =>
  F.setDoc(F.doc(db, "jetaime", jour), { [uid]: { t: Date.now(), ts: F.serverTimestamp(), theme } }, { merge: true });   // ts = heure du serveur, juste pour départager

// Un document par jour où chacun n'écrit que SON champ (notes d'envie du repas…). champs null = effacer mon champ.
export const ecouterDoc = (col, id, cb, erreur) =>
  F.onSnapshot(F.doc(db, col, id), (d) => cb(d.exists() ? d.data() : {}), erreur);
export const majChampJour = (col, id, uid, champs) =>
  F.setDoc(F.doc(db, col, id), { [uid]: champs === null ? F.deleteField() : champs }, { merge: true });
export const ecrireDoc = (col, id, data) => F.setDoc(F.doc(db, col, id), data);
