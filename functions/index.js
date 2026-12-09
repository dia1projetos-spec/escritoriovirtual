// Notificações push (opcional). Envia aviso ao celular quando chega uma mensagem ou quando alguém fica online.
// Precisa do plano Blaze do Firebase. Deploy: firebase deploy --only functions
const { onDocumentCreated, onDocumentWritten } = require("firebase-functions/v2/firestore");
const { initializeApp } = require("firebase-admin/app");
const { getFirestore } = require("firebase-admin/firestore");
const { getMessaging } = require("firebase-admin/messaging");
initializeApp();
const db = getFirestore();

async function enviar(docs, data) {
  const tokens = docs.map(d => d.id); if (!tokens.length) return;
  for (let i = 0; i < tokens.length; i += 500) {
    const lote = tokens.slice(i, i + 500), r = await getMessaging().sendEachForMulticast({ tokens: lote, data });
    // remove aparelhos que não existem mais
    await Promise.all(r.responses.map((x, k) => !x.success && /not-registered|invalid-registration/.test(x.error?.code || "") ? db.collection("fcmTokens").doc(lote[k]).delete() : null));
  }
}

exports.novaMensagem = onDocumentCreated("mensagens/{id}", async e => {
  const m = e.data.data(), s = await db.collection("fcmTokens").where("uid", "==", m.para).where("msg", "==", true).get();
  await enviar(s.docs, { title: `Mensagem de ${m.deNome || "alguém"}`, body: String(m.texto || "").slice(0, 120), tag: "msg-" + e.params.id, url: "app.html" });
});

exports.ficouOnline = onDocumentWritten("presenca/{uid}", async e => {
  const antes = e.data.before.exists ? e.data.before.data() : null, depois = e.data.after.exists ? e.data.after.data() : null;
  if (!depois) return;
  if (antes && (depois.ts || 0) - (antes.ts || 0) < 5 * 60 * 1000) return;   // já estava online: não avisa de novo
  const s = await db.collection("fcmTokens").where("online", "==", true).get();
  await enviar(s.docs.filter(d => d.data().uid !== e.params.uid), { title: `${depois.nome || "Alguém"} está online`, body: "Entre para conversar.", tag: "online-" + e.params.uid, url: "app.html" });
});
