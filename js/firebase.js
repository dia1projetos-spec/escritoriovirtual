import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut, createUserWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc, updateDoc, addDoc, deleteDoc, collection, getDocs } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const cfg = {
  apiKey: "AIzaSyD5G1cHvddV43QwoT3rgYEomv6usiTnq0s",
  authDomain: "escritoriovirtual-41cd1.firebaseapp.com",
  projectId: "escritoriovirtual-41cd1",
  storageBucket: "escritoriovirtual-41cd1.firebasestorage.app",
  messagingSenderId: "812920882434",
  appId: "1:812920882434:web:96ddd868b67483711aee1b"
};
// Cloudinary: só nome da conta + preset "unsigned". NUNCA coloque a API Secret aqui.
export const CLOUD = { name: "v6wla33d", preset: "escritorio_unsigned" };

export const app = initializeApp(cfg);
export const auth = getAuth(app);
export const db = getFirestore(app);
export { signInWithEmailAndPassword, signOut, doc, getDoc, setDoc, updateDoc, addDoc, deleteDoc, collection };

// Protege páginas: só entra quem está logado E cadastrado pelo admin (existe em "users").
export function guard(adminOnly = false) {
  return new Promise(res => onAuthStateChanged(auth, async u => {
    if (!u) return location.href = "index.html";
    let s;
    try { s = await getDoc(doc(db, "users", u.uid)); }
    catch (e) { return location.href = "index.html?erro=" + encodeURIComponent("Erro ao ler o Firestore: " + e.code + " | UID: " + u.uid); }
    if (!s.exists() || s.data().ativo === false) {
      const why = !s.exists() ? "O documento users/" + u.uid + " não existe" : "O campo ativo está false";
      await signOut(auth);
      return location.href = "index.html?erro=" + encodeURIComponent(why);
    }
    const me = { uid: u.uid, ...s.data() };
    if (adminOnly && me.role !== "admin") return location.href = "app.html";
    res(me);
  }));
}

export const list = async n => (await getDocs(collection(db, n))).docs.map(d => ({ id: d.id, ...d.data() }));

export async function upload(file) {
  const f = new FormData(); f.append("file", file); f.append("upload_preset", CLOUD.preset);
  const r = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD.name}/image/upload`, { method: "POST", body: f });
  const j = await r.json();
  if (!j.secure_url) throw new Error(j.error?.message || "Falha no upload");
  return j.secure_url;
}

// Cria usuário sem deslogar o admin (usa um app Firebase secundário).
export async function createUser(email, senha, nome, role) {
  const a = getAuth(initializeApp(cfg, "sec" + Date.now()));
  const c = await createUserWithEmailAndPassword(a, email, senha);
  await setDoc(doc(db, "users", c.user.uid), { email, nome, role, ativo: true, avatar: {} });
  await signOut(a);
}

// Imagem de uma peça para um movimento (parado/andar/sentar); se não houver, usa a imagem base.
export const urlDe = (it, mov) => it?.anims?.[mov] || it?.url;
