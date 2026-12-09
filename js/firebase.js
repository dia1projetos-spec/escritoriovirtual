import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut, createUserWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc, updateDoc, addDoc, deleteDoc, collection, getDocs, onSnapshot, query, where } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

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
// Notificações com o app FECHADO (opcional): cole aqui a chave "Web Push certificates" do Firebase (Configurações do projeto → Cloud Messaging).
export const VAPID_KEY = "";

export const app = initializeApp(cfg);
export const auth = getAuth(app);
export const db = getFirestore(app);
export { onAuthStateChanged, signInWithEmailAndPassword, signOut, doc, getDoc, setDoc, updateDoc, addDoc, deleteDoc, collection, onSnapshot, query, where };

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
  const f = new FormData(); f.append("file", file, file.name || "img.png"); f.append("upload_preset", CLOUD.preset);
  const r = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD.name}/auto/upload`, { method: "POST", body: f });
  const j = await r.json();
  if (!j.secure_url) throw new Error(j.error?.message || "Falha no upload");
  return j.secure_url;
}

// Cria usuário sem deslogar o admin (usa um app Firebase secundário).
export async function createUser(email, senha, nome, role) {
  const a = getAuth(initializeApp(cfg, "sec" + Date.now()));
  const c = await createUserWithEmailAndPassword(a, email, senha);
  await setDoc(doc(db, "users", c.user.uid), { email, nome, role, ativo: true, avatar: {} });
  await setDoc(doc(db, "perfis", c.user.uid), { nome, avatar: {} });
  await signOut(a);
  return c.user.uid;
}

// Imagem de uma peça para um movimento (parado/andar/sentar); se não houver, usa a imagem base.
export const urlDe = (it, mov) => it?.anims?.[mov] || it?.url;

// Senha de sala: guardamos só um hash (SHA-256 com sal). A conferência é feita no navegador.
export async function hashSenha(sal, senha) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(sal + ":" + senha));
  return [...new Uint8Array(d)].map(x => x.toString(16).padStart(2, "0")).join("");
}
export const novoId = () => crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36);

// Força as imagens estáticas (PNG/JPG/WebP) a terem exatamente o mesmo tamanho (512x512).
// GIF/SVG seguem como enviados (o jogo os exibe no mesmo quadro quadrado).
const estatica = f => /^image\/(png|jpe?g|webp)$/.test(f.type);
// Apaga (deixa transparente) o fundo liso que toca as bordas da imagem. Só age se os 4 cantos têm a mesma cor.
function tirarFundo(ctx, W, H, tol = 40) {
  const img = ctx.getImageData(0, 0, W, H), d = img.data, at = (x, y) => (y * W + x) * 4;
  const cantos = [[0, 0], [W - 1, 0], [0, H - 1], [W - 1, H - 1]].map(([x, y]) => [d[at(x, y)], d[at(x, y) + 1], d[at(x, y) + 2]]);
  const dif = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  if (cantos.some(c => dif(c, cantos[0]) > tol)) return;
  const bg = cantos[0], visto = new Uint8Array(W * H), pilha = [];
  const tenta = (x, y) => { if (x < 0 || y < 0 || x >= W || y >= H || visto[y * W + x]) return; const i = at(x, y);
    if (dif([d[i], d[i + 1], d[i + 2]], bg) > tol) return; visto[y * W + x] = 1; pilha.push(x, y); };
  for (let x = 0; x < W; x++) { tenta(x, 0); tenta(x, H - 1); } for (let y = 0; y < H; y++) { tenta(0, y); tenta(W - 1, y); }
  while (pilha.length) { const y = pilha.pop(), x = pilha.pop(); d[at(x, y) + 3] = 0; tenta(x + 1, y); tenta(x - 1, y); tenta(x, y + 1); tenta(x, y - 1); }
  ctx.putImageData(img, 0, 0);
}
async function medir(file, recorte) {
  const bmp = await createImageBitmap(file);
  const c0 = document.createElement("canvas"); c0.width = bmp.width; c0.height = bmp.height;
  const x0 = c0.getContext("2d", { willReadFrequently: true }); x0.drawImage(bmp, 0, 0);
  if (file.type === "image/jpeg") tirarFundo(x0, bmp.width, bmp.height); // JPG não tem transparência: remove o fundo liso das bordas
  let [sx, sy, sw, sh] = [0, 0, bmp.width, bmp.height];
  if (recorte) { // corta as margens transparentes
    const { data } = x0.getImageData(0, 0, bmp.width, bmp.height); let a = bmp.width, b = bmp.height, c = -1, d = -1;
    for (let y = 0; y < bmp.height; y++) for (let x = 0; x < bmp.width; x++)
      if (data[(y * bmp.width + x) * 4 + 3] > 12) { if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > d) d = y; }
    if (c >= a && d >= b) [sx, sy, sw, sh] = [a, b, c - a + 1, d - b + 1];
  }
  return { c0, sx, sy, sw, sh, lado: Math.max(bmp.width, bmp.height) };
}
async function pintar512(m, k, tam, base) {
  const w = Math.round(m.sw * k), h = Math.round(m.sh * k), c1 = document.createElement("canvas"); c1.width = c1.height = tam;
  c1.getContext("2d").drawImage(m.c0, m.sx, m.sy, m.sw, m.sh, Math.round((tam - w) / 2), base ? tam - h : Math.round((tam - h) / 2), w, h);
  const blob = await new Promise(r => c1.toBlob(r, "image/png"));
  return new File([blob], "img.png", { type: "image/png" });
}
// Corpos, roupas e movimentos: encaixa no quadrado 512x512 sem deformar.
export async function normalizar(file, { recorte = false, tam = 512 } = {}) {
  if (!estatica(file)) return file;
  const m = await medir(file, recorte);
  return pintar512(m, Math.min(tam / m.sw, tam / m.sh), tam, recorte);
}
// Objetos: todos os ângulos do MESMO objeto usam a mesma escala (o lado de perfil não vira gigante),
// cortando margens e apoiando a base no chão. Recebe uma lista (itens podem ser null).
export async function normalizarGrupo(files, { tam = 512 } = {}) {
  const ms = await Promise.all(files.map(f => f && estatica(f) ? medir(f, true) : null)), ok = ms.filter(Boolean);
  if (!ok.length) return files;
  const k0 = Math.min(tam / Math.max(...ok.map(m => m.sw / m.lado)), tam / Math.max(...ok.map(m => m.sh / m.lado)));
  return Promise.all(files.map((f, i) => ms[i] ? pintar512(ms[i], k0 / ms[i].lado, tam, true) : f));
}
