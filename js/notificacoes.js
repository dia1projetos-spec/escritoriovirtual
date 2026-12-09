// Notificações: pedir permissão, registrar o aparelho (push pelo Firebase) e mostrar avisos locais.
import { app, db, doc, setDoc, deleteDoc, VAPID_KEY } from "./firebase.js";
export const suportado = () => "Notification" in window && "serviceWorker" in navigator;
export const estado = () => (suportado() ? Notification.permission : "indisponivel"); // default | granted | denied | indisponivel
export const prefs = () => { try { return { msg: true, online: true, ...JSON.parse(localStorage.getItem("notifPrefs") || "{}") }; } catch { return { msg: true, online: true }; } };
export const gravarPrefs = p => localStorage.setItem("notifPrefs", JSON.stringify(p));
const pushDisponivel = () => !!VAPID_KEY;

// Registra este aparelho para receber push com o app fechado (precisa da chave VAPID e das Cloud Functions)
async function registrarPush(uid) {
  if (!pushDisponivel()) return null;
  const { getMessaging, getToken, isSupported } = await import("https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging.js");
  if (!(await isSupported())) return null;
  const reg = await navigator.serviceWorker.ready, token = await getToken(getMessaging(app), { vapidKey: VAPID_KEY, serviceWorkerRegistration: reg });
  if (token) { const p = prefs(); await setDoc(doc(db, "fcmTokens", token), { uid, msg: p.msg, online: p.online, ts: Date.now() }, { merge: true }); localStorage.setItem("fcmToken", token); }
  return token;
}
export async function ativar(uid) {
  if (!suportado()) return "indisponivel";
  const r = await Notification.requestPermission(); if (r !== "granted") return r;
  try { await registrarPush(uid); } catch { /* sem push de servidor: seguem os avisos locais */ }
  return r;
}
export async function atualizarPrefs(uid, p) { gravarPrefs(p); const t = localStorage.getItem("fcmToken"); if (t) await setDoc(doc(db, "fcmTokens", t), { uid, msg: p.msg, online: p.online, ts: Date.now() }, { merge: true }); }
export async function desativarPush() { const t = localStorage.getItem("fcmToken"); if (t) { await deleteDoc(doc(db, "fcmTokens", t)).catch(() => {}); localStorage.removeItem("fcmToken"); } }
// Aviso local (usa o service worker, que funciona também no celular)
export async function mostrar(titulo, corpo, { tag, url } = {}) {
  if (estado() !== "granted") return;
  try { const reg = await navigator.serviceWorker.ready; await reg.showNotification(titulo, { body: corpo, icon: "icons/icon-192.png", badge: "icons/icon-192.png", tag, data: { url: url || "app.html" } }); } catch {}
}
export async function reativarSePermitido(uid) { if (estado() === "granted") { try { await registrarPush(uid); } catch {} } }
