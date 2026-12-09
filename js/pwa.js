// PWA: registra o service worker e cuida do botão "Instalar app".
export const registrarSW = () => ("serviceWorker" in navigator ? navigator.serviceWorker.register("sw.js").catch(() => null) : Promise.resolve(null));
export const instalado = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
export const ehIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
export const podeInstalar = () => !!window.__bip;
export async function instalar() { const e = window.__bip; if (!e) return false; e.prompt(); const r = await e.userChoice; window.__bip = null; return r.outcome === "accepted"; }
// Liga um botão: aparece quando dá para instalar (Android/Chrome/Edge) ou, no iPhone, mostra como adicionar à tela inicial.
export function ligarBotaoInstalar(btn, dica) {
  if (!btn || instalado()) return;
  const mostrar = () => { btn.hidden = false; };
  if (podeInstalar() || ehIOS()) mostrar();
  addEventListener("beforeinstallprompt", mostrar); addEventListener("appinstalled", () => { btn.hidden = true; });
  btn.onclick = async () => { if (podeInstalar()) { await instalar(); btn.hidden = !podeInstalar(); } else if (dica) dica("No iPhone/iPad: toque em Compartilhar e depois em “Adicionar à Tela de Início”."); };
}
