// Computador simulado: área de trabalho, arquivos (pastas, texto, PDF, Word, vídeo...), compartilhar, mensagens, fundo e senha da sala.
import { db, doc, setDoc, updateDoc, addDoc, deleteDoc, collection, onSnapshot, query, where, upload, normalizar, hashSenha } from "./firebase.js";

const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const FUNDOS = ["linear-gradient(135deg,#1e1b4b,#0e7490)", "linear-gradient(135deg,#0f172a,#7c3aed)", "linear-gradient(135deg,#052e16,#16a34a)", "linear-gradient(135deg,#431407,#ea580c)", "linear-gradient(135deg,#111827,#475569)"];
const ROT = { pasta: "PASTA", texto: "TXT", pdf: "PDF", word: "DOC", video: "VÍDEO", imagem: "IMG", outro: "ARQ" };
const tipoDe = f => { const n = (f.name || "").toLowerCase(), t = f.type || "";
  if (t.startsWith("video/") || /\.(mp4|webm|mov|m4v)$/.test(n)) return "video"; if (t === "application/pdf" || n.endsWith(".pdf")) return "pdf";
  if (/\.(docx?|rtf|odt)$/.test(n)) return "word"; if (t.startsWith("image/")) return "imagem"; return "outro"; };

export function criarPc(ctx) {
  const me = ctx.me, raiz = ctx.raiz;
  let meusAt = [], pubAt = [], formAt = false, confirmandoAt = null;
  let unsubs = [], meus = [], comigo = [], aba = "meus", pasta = null, aberto = null, app = null, ocupado = false, confirmando = null, abaMsg = "recebidas";
  raiz.innerHTML = `<div class="monitor"><div class="tela">
    <button class="bt sec sair-pc" type="button">Sair do computador</button>
    <div class="desk">
      <button class="ico" data-app="arquivos"><span class="i">AR</span>Arquivos</button>
      <button class="ico" data-app="msgs"><span class="i">MS</span>Mensagens<b class="bd" hidden></b></button>
      <button class="ico" data-app="config"><span class="i">CF</span>Configurações</button>
      <button class="ico" data-app="atalhos"><span class="i">LK</span>Links</button>
      <div class="desk-at"></div>
    </div>
    <div class="jan" hidden><div class="jt"><b class="jtt"></b><button class="bt sec jx" type="button">Fechar</button></div><div class="pcav" hidden></div><div class="jc"></div></div>
    <div class="menu-ini" hidden><button data-app="arquivos">Arquivos</button><button data-app="msgs">Mensagens</button><button data-app="config">Configurações</button><button data-app="atalhos">Links</button><button data-sair>Desligar</button></div>
    <div class="tarefas"><button class="bt ini" type="button">Iniciar</button><span class="tt"></span><span class="esp"></span><span class="rel"></span></div>
  </div></div>`;
  const q = s => raiz.querySelector(s), tela = q(".tela"), jan = q(".jan"), jc = q(".jc"), menu = q(".menu-ini");
  const nomeDe = id => ctx.getPerfis()[id]?.nome || "Alguém";
  // Aviso fixo no topo da janela (não some ao rolar a lista)
  let tAviso = 0;
  const errMsg = er => /permission|insufficient/i.test(er?.message || "") ? "Sem permissão no Firebase. Publique as regras mais recentes (firestore.rules) e recarregue." : (er?.message || String(er));
  const aviso = t => { const b = q(".pcav"); if (!b) return; b.textContent = t || ""; b.hidden = !t; b.classList.toggle("erro", /^(Erro|Sem permiss)/.test(t || "")); clearTimeout(tAviso); if (t) tAviso = setTimeout(() => { b.hidden = true; }, 7000); };

  function fundo() {
    const f = ctx.getPerfis()[me.uid]?.fundoPc;
    if (!f) tela.style.background = FUNDOS[0]; else if (f.startsWith("grad:")) tela.style.background = FUNDOS[+f.slice(5)] || FUNDOS[0];
    else tela.style.background = `center/cover no-repeat url("${f}")`;
  }
  const relogio = () => q(".rel").textContent = new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  function badge() { const n = ctx.getMsgs().length, b = q(".bd"); b.textContent = n; b.hidden = !n; }

  // ---------- janelas ----------
  function abrirApp(nome) {
    app = nome; aberto = null; ocupado = false; menu.hidden = true; jan.hidden = false;
    q(".jtt").textContent = { arquivos: "Arquivos", msgs: "Mensagens", config: "Configurações", atalhos: "Links" }[nome]; q(".tt").textContent = q(".jtt").textContent;
    ({ arquivos: arquivosUI, msgs: msgsUI, config: configUI, atalhos: () => atalhosUI() })[nome]();
  }
  function fecharApp() { app = null; aberto = null; jan.hidden = true; q(".tt").textContent = ""; }
  raiz.onclick = e => {
    const a = e.target.closest("[data-app]"); if (a) return abrirApp(a.dataset.app);
    if (e.target.closest(".ini")) { menu.hidden = !menu.hidden; return; }
    if (!e.target.closest(".menu-ini")) menu.hidden = true;
    if (e.target.closest(".jx")) return fecharApp();
    if (e.target.closest(".sair-pc") || e.target.closest("[data-sair]")) return fechar();
  };

  // ---------- Arquivos ----------
  const erroSnap = e => { aviso("Sem permissão para ler os arquivos. Publique o firestore.rules novo."); };
  const filhos = id => meus.filter(x => x.pai === id);
  const todosDesc = id => filhos(id).flatMap(x => [x, ...todosDesc(x.id)]);
  function arquivosUI() {
    if (aba === "meus" && pasta && !meus.find(x => x.id === pasta)) pasta = null;
    const lista = aba === "meus" ? meus.filter(x => (x.pai || null) === pasta).sort((a, b) => (a.tipo === "pasta" ? 0 : 1) - (b.tipo === "pasta" ? 0 : 1) || a.nome.localeCompare(b.nome)) : comigo;
    const cam = []; for (let p = pasta; p;) { const f = meus.find(x => x.id === p); if (!f) break; cam.unshift(f); p = f.pai || null; }
    jc.innerHTML = `<div class="abas2"><button data-t="meus" class="${aba === "meus" ? "on" : ""}">Meus arquivos</button><button data-t="comigo" class="${aba === "comigo" ? "on" : ""}">Compartilhados comigo (${comigo.length})</button></div>
      ${aba === "meus" ? `<div class="crumbs"><button data-p="">Início</button>${cam.map(f => ` / <button data-p="${f.id}">${esc(f.nome)}</button>`).join("")}</div>
      <div class="barra2"><button class="bt" data-a="pasta">Nova pasta</button><button class="bt" data-a="texto">Novo texto</button><label class="bt up">Enviar arquivo<input type="file" hidden multiple accept=".pdf,.doc,.docx,.txt,video/*,image/*"></label></div>` : ""}
      <div class="pn" hidden></div>
      <div class="lista">${lista.map(f => `<div class="fl" data-id="${f.id}"><span class="k k-${f.kind || f.tipo}">${ROT[f.kind || f.tipo] || "ARQ"}</span><button class="nm" data-a="abrir">${esc(f.nome)}</button>${aba === "comigo" ? `<small>de ${esc(nomeDe(f.dono))}</small>` : (f.compartilhado || []).length ? `<small>compartilhado com ${(f.compartilhado || []).length}</small>` : ""}<span class="esp"></span>
        ${aba === "meus" ? `${f.tipo === "pasta" ? "" : '<button class="mini" data-a="comp">Compartilhar</button>'}<button class="mini" data-a="ren">Renomear</button><button class="mini ${confirmando === f.id ? "perigo" : ""}" data-a="exc">${confirmando === f.id ? "Confirmar exclusão" : "Excluir"}</button>` : ""}</div>`).join("") || '<p class="vazio">Nada aqui ainda.</p>'}</div><p class="pcmsg msgx"></p>`;
  }
  function pedirNome(titulo, valor = "") {
    return new Promise(res => { ocupado = true; const bar = jc.querySelector(".pn"); bar.hidden = false;
      bar.innerHTML = `<form><label>${esc(titulo)} <input maxlength="80" value="${esc(valor)}"></label><button class="bt">OK</button><button type="button" class="bt sec">Cancelar</button></form>`;
      const f = bar.firstChild, inp = f.querySelector("input"); inp.focus(); inp.select();
      const fim = v => { ocupado = false; bar.hidden = true; res(v); };
      f.onsubmit = e => { e.preventDefault(); fim(inp.value.trim() || null); }; f.querySelector(".sec").onclick = () => fim(null); });
  }
  const novo = d => addDoc(collection(db, "arquivos"), { dono: me.uid, pai: pasta, compartilhado: [], ts: Date.now(), ...d });
  async function excluir(f) { const lote = f.tipo === "pasta" ? [f, ...todosDesc(f.id)] : [f]; for (const x of lote) await deleteDoc(doc(db, "arquivos", x.id)); }
  function visualizar(f) {
    aberto = f; const meu = f.dono === me.uid, k = f.kind;
    const corpo = k === "texto" ? `<textarea class="txt-arq" maxlength="20000" ${meu ? "" : "readonly"}>${esc(f.texto || "")}</textarea>${meu ? '<button class="bt" data-a="salvtxt">Salvar</button>' : ""}`
      : k === "pdf" ? `<iframe class="vis" src="${esc(f.url)}"></iframe>`
      : k === "word" ? `<iframe class="vis" src="https://docs.google.com/gview?embedded=1&url=${encodeURIComponent(f.url)}"></iframe>`
      : k === "video" ? `<video class="vis" controls src="${esc(f.url)}"></video>` : k === "imagem" ? `<img class="vis" src="${esc(f.url)}" alt="">` : "";
    jc.innerHTML = `<div class="barra2"><button class="bt sec" data-a="voltar">Voltar</button><b>${esc(f.nome)}</b>${meu ? "" : `<small>de ${esc(nomeDe(f.dono))}</small>`}${f.url ? `<a class="bt sec" href="${esc(f.url)}" target="_blank" rel="noopener">Abrir / baixar</a>` : ""}</div>${corpo}<p class="pcmsg msgx"></p>`;
  }
  function compartilharUI(f) {
    aberto = f; const ja = f.compartilhado || [], outros = Object.entries(ctx.getPerfis()).filter(([id]) => id !== me.uid && !ja.includes(id));
    jc.innerHTML = `<div class="barra2"><button class="bt sec" data-a="voltar">Voltar</button><b>Compartilhar: ${esc(f.nome)}</b></div>
      <p class="msgx">A pessoa escolhida poderá ver este arquivo (somente leitura) em "Compartilhados comigo".</p>
      <div class="barra2"><select id="cpDest">${outros.map(([id, x]) => `<option value="${id}">${esc(x.nome)}</option>`).join("") || "<option value=''>Ninguém para compartilhar</option>"}</select><button class="bt" data-a="cpok">Compartilhar</button></div>
      <h4>Quem pode ver</h4>${ja.map(id => `<div class="fl"><span>${esc(nomeDe(id))}</span><span class="esp"></span><button class="mini" data-rm="${id}">Remover</button></div>`).join("") || '<p class="vazio">Só você.</p>'}<p class="pcmsg msgx"></p>`;
  }
  jc.onclick = async e => {
    const t = e.target, a = t.dataset.a, fl = t.closest(".fl"), f = fl && [...meus, ...comigo].find(x => x.id === fl.dataset.id);
    try {
      if (t.dataset.t) { aba = t.dataset.t; pasta = null; confirmando = null; return arquivosUI(); }
      if (t.dataset.p !== undefined && t.closest(".crumbs")) { pasta = t.dataset.p || null; return arquivosUI(); }
      if (a === "pasta") { const n = await pedirNome("Nome da pasta"); if (n) await novo({ tipo: "pasta", kind: "pasta", nome: n }); }
      else if (a === "texto") { const n = await pedirNome("Nome do arquivo de texto", "Novo texto"); if (n) { const r = await novo({ tipo: "arquivo", kind: "texto", nome: n, texto: "" }); visualizar({ id: r?.id, dono: me.uid, kind: "texto", nome: n, texto: "" }); } }
      else if (a === "abrir" && f) { if (f.tipo === "pasta") { pasta = f.id; arquivosUI(); } else visualizar(f); }
      else if (a === "ren" && f) { const n = await pedirNome("Novo nome", f.nome); if (n) await updateDoc(doc(db, "arquivos", f.id), { nome: n }); }
      else if (a === "exc" && f) {
        if (confirmando === f.id) { confirmando = null; await excluir(f); arquivosUI(); aviso("Excluído."); }
        else { confirmando = f.id; arquivosUI(); aviso("Clique em “Confirmar exclusão” para apagar " + (f.tipo === "pasta" ? "a pasta e tudo que está dentro dela." : "o arquivo."));
          const id = f.id; setTimeout(() => { if (confirmando === id) { confirmando = null; if (app === "arquivos" && !aberto && !ocupado) arquivosUI(); } }, 6000); } }
      else if (a === "comp" && f) compartilharUI(f);
      else if (a === "voltar") { aberto = null; arquivosUI(); }
      else if (a === "salvtxt" && aberto) { await updateDoc(doc(db, "arquivos", aberto.id), { texto: jc.querySelector(".txt-arq").value, ts: Date.now() }); aviso("Salvo."); }
      else if (a === "cpok" && aberto) { const id = jc.querySelector("#cpDest").value; if (id) { aberto.compartilhado = [...(aberto.compartilhado || []), id]; await updateDoc(doc(db, "arquivos", aberto.id), { compartilhado: aberto.compartilhado }); compartilharUI(aberto); aviso("Compartilhado."); } }
      else if (t.dataset.rm && aberto) { aberto.compartilhado = (aberto.compartilhado || []).filter(x => x !== t.dataset.rm); await updateDoc(doc(db, "arquivos", aberto.id), { compartilhado: aberto.compartilhado }); compartilharUI(aberto); }
      else if (t.dataset.fundo !== undefined || t.dataset.msgaba || t.dataset.del || t.dataset.sd !== undefined) await tratarOutros(e);
    } catch (er) { aviso("Erro: " + errMsg(er)); }
  };
  jc.onchange = async e => {
    if (e.target.matches(".up input")) { const arqs = [...e.target.files]; aviso("Enviando…");
      try { for (const f of arqs) { const url = await upload(f); await novo({ tipo: "arquivo", kind: tipoDe(f), nome: f.name, url }); } aviso("Enviado."); } catch (er) { aviso("Erro no envio: " + errMsg(er)); } }
    if (e.target.matches("#fundoUp")) { const f = e.target.files[0]; if (!f) return; aviso("Enviando imagem…"); try { await trocarFundo(await upload(f)); aviso("Fundo alterado."); } catch (er) { aviso("Erro: " + er.message); } }
  };

  // ---------- Mensagens ----------
  function msgsUI() {
    const ms = ctx.getMsgs(), outros = Object.entries(ctx.getPerfis()).filter(([id]) => id !== me.uid);
    jc.innerHTML = `<div class="abas2"><button data-msgaba="recebidas" class="${abaMsg === "recebidas" ? "on" : ""}">Recebidas (${ms.length})</button><button data-msgaba="escrever" class="${abaMsg === "escrever" ? "on" : ""}">Escrever</button></div>` +
      (abaMsg === "recebidas" ? (ms.map(m => `<div class="msg">${ctx.foto(m.de, m.deNome)}<div><b>${esc(m.deNome)}</b><small>${new Date(m.ts).toLocaleString("pt-BR")}</small><p>${esc(m.texto)}</p></div><button class="bt del" data-del="${m.id}">Excluir</button></div>`).join("") || '<p class="vazio">Nenhuma mensagem.</p>')
      : `<select id="msgDest">${outros.map(([id, x]) => `<option value="${id}">${esc(x.nome)}</option>`).join("") || "<option value=''>Nenhum outro usuário cadastrado ainda</option>"}</select><textarea id="msgTxt" maxlength="500" placeholder="Escreva sua mensagem…"></textarea><button class="bt" data-sd>Enviar</button>`) + '<p class="pcmsg msgx"></p>';
  }
  async function tratarOutros(e) {
    const t = e.target;
    if (t.dataset.msgaba) { abaMsg = t.dataset.msgaba; return msgsUI(); }
    if (t.dataset.del) { await deleteDoc(doc(db, "mensagens", t.dataset.del)); return aviso("Mensagem excluída."); }
    if (t.dataset.sd !== undefined) { const para = jc.querySelector("#msgDest").value, txt = jc.querySelector("#msgTxt").value.trim();
      if (!para) return aviso("Escolha um destinatário."); if (!txt) return aviso("Escreva a mensagem.");
      await addDoc(collection(db, "mensagens"), { para, de: me.uid, deNome: ctx.meuNome, texto: txt.slice(0, 500), ts: Date.now() }); jc.querySelector("#msgTxt").value = ""; aviso("Mensagem enviada."); }
    if (t.dataset.fundo !== undefined) { await trocarFundo(t.dataset.fundo === "" ? null : t.dataset.fundo); aviso("Fundo alterado."); }
  }

  // ---------- Configurações: fundo de tela e senha da sala ----------
  async function trocarFundo(v) {
    await setDoc(doc(db, "perfis", me.uid), { nome: ctx.meuNome, fundoPc: v }, { merge: true }); ctx.getPerfis()[me.uid] = { ...(ctx.getPerfis()[me.uid] || {}), fundoPc: v }; fundo();
  }
  function configUI() {
    const minhas = ctx.salas().filter(s => s.dono === me.uid);
    jc.innerHTML = `<h4>Fundo de tela</h4><div class="fundos">${FUNDOS.map((g, i) => `<button class="fd" style="background:${g}" data-fundo="grad:${i}" title="Cor ${i + 1}"></button>`).join("")}</div>
      <p><label class="bt up">Usar uma imagem minha<input id="fundoUp" type="file" hidden accept="image/png,image/jpeg,image/gif,image/webp"></label> <button class="bt sec" data-fundo="">Voltar ao padrão</button></p>
      ${minhas.length ? `<h4>Senha da minha sala</h4><p class="msgx">Defina uma senha para quem quiser entrar na sua sala. Você entra sempre sem senha.</p>
      <select id="selSala">${minhas.map(s => `<option value="${s.id}">${esc(s.nome)}${s.senhaHash ? " (com senha)" : " (sem senha)"}</option>`).join("")}</select>
      <input id="novaSenha" type="password" placeholder="Nova senha (mín. 4 caracteres)" autocomplete="new-password"><button class="bt" id="salvarSenha">Salvar senha</button> <button class="bt sec" id="tirarSenha">Remover senha</button>
      <h4>Convidados (entram sem senha)</h4><div id="convs"></div>` : ""}<p class="pcmsg msgx"></p>`;
    if (ctx.notificacoes) { const N = ctx.notificacoes, p0 = N.prefs();
      jc.insertAdjacentHTML("beforeend", `<h4>Notificações</h4><p class="msgx" id="nStatus"></p>
        <label class="chip"><input type="checkbox" id="nMsg"${p0.msg ? " checked" : ""}> Novas mensagens</label><label class="chip"><input type="checkbox" id="nOn"${p0.online ? " checked" : ""}> Quando alguém ficar online</label>
        <p><button class="bt" id="nAtivar">Ativar notificações</button> <button class="bt sec" id="nTeste">Enviar um teste</button></p>`);
      const st = () => { jc.querySelector("#nStatus").textContent = { granted: "Ativadas neste aparelho.", denied: "Bloqueadas. Libere nas configurações do navegador ou do aparelho.", default: "Ainda não ativadas.", indisponivel: "Este navegador não permite notificações (no iPhone, instale o app na tela inicial)." }[N.estado()] || ""; jc.querySelector("#nAtivar").hidden = N.estado() === "granted"; };
      st(); jc.querySelector("#nAtivar").onclick = async () => { await N.ativar(); st(); };
      jc.querySelector("#nTeste").onclick = () => { N.mostrar("Notificação de teste", "Está funcionando!", { tag: "teste" }); aviso(N.estado() === "granted" ? "Teste enviado." : "Ative as notificações primeiro."); };
      jc.querySelector("#nMsg").onchange = jc.querySelector("#nOn").onchange = () => N.atualizar({ msg: jc.querySelector("#nMsg").checked, online: jc.querySelector("#nOn").checked }); }
    const gs = rem => async () => { const s = ctx.salas().find(x => x.id === jc.querySelector("#selSala").value); if (!s) return;
      try { if (rem) { await updateDoc(doc(db, "cenarios", s.id), { senhaHash: null, senhaSal: null }); s.senhaHash = s.senhaSal = null; aviso("Senha removida: a sala está livre."); }
        else { const v = jc.querySelector("#novaSenha").value; if (v.length < 4) return aviso("Use pelo menos 4 caracteres.");
          const sal = (crypto.randomUUID?.() || String(Math.random())).slice(0, 18), h = await hashSenha(sal, v); await updateDoc(doc(db, "cenarios", s.id), { senhaHash: h, senhaSal: sal }); s.senhaHash = h; s.senhaSal = sal; jc.querySelector("#novaSenha").value = ""; aviso("Senha da sala alterada."); }
        ctx.aoSalasMudarem(); } catch (er) { aviso("Erro: " + errMsg(er)); } };
    if (minhas.length) { jc.querySelector("#salvarSenha").onclick = gs(false); jc.querySelector("#tirarSenha").onclick = gs(true);
      const salaSel = () => ctx.salas().find(x => x.id === jc.querySelector("#selSala").value);
      const pintarConv = () => { const s = salaSel(), outros = Object.entries(ctx.getPerfis()).filter(([id]) => id !== me.uid);
        jc.querySelector("#convs").innerHTML = outros.map(([id, x]) => `<label class="chip"><input type="checkbox" value="${id}"${(s?.convidados || []).includes(id) ? " checked" : ""}> ${esc(x.nome)}</label>`).join("") || '<small class="msgx">Nenhum outro usuário cadastrado.</small>'; };
      jc.querySelector("#selSala").onchange = pintarConv; pintarConv();
      jc.querySelector("#convs").onchange = async () => { const s = salaSel(); if (!s) return; const ids = [...jc.querySelectorAll("#convs input:checked")].map(i => i.value);
        try { await updateDoc(doc(db, "cenarios", s.id), { convidados: ids }); s.convidados = ids; aviso("Convidados atualizados."); ctx.aoSalasMudarem(); } catch (er) { aviso("Erro: " + errMsg(er)); } };
    }
  }


  // ---------- Links (atalhos na área de trabalho) ----------
  const urlOk = v => { v = (v || "").trim(); if (!v) return null; if (!/^[a-z][a-z0-9+.-]*:/i.test(v)) v = "https://" + v; try { const u = new URL(v); return /^https?:$/.test(u.protocol) ? u.href : null; } catch { return null; } };
  const yt = (id, lista) => `https://www.youtube.com/embed/${id}${lista ? "?list=" + lista : ""}`;
  function embedUrl(u) { // vídeos do YouTube/Vimeo tocam dentro do computador; outros sites tentam abrir numa janela
    try { const x = new URL(u), h = x.hostname.replace(/^www\./, "");
      if (h === "youtu.be") return yt(x.pathname.slice(1));
      if (h.endsWith("youtube.com") || h === "youtube-nocookie.com") { const v = x.searchParams.get("v"), l = x.searchParams.get("list");
        if (x.pathname.startsWith("/watch") && v) return yt(v, l); const m = x.pathname.match(/^\/(shorts|embed|live)\/([\w-]{6,})/); if (m) return yt(m[2]);
        if (x.pathname === "/playlist" && l) return "https://www.youtube.com/embed/videoseries?list=" + l; }
      if (h === "vimeo.com") { const m = x.pathname.match(/\/(\d+)/); if (m) return "https://player.vimeo.com/video/" + m[1]; }
    } catch {} return u; }
  const todosAt = () => [...meusAt, ...pubAt.filter(x => x.dono !== me.uid)].sort((a, b) => (a.nome || "").localeCompare(b.nome || ""));
  const iconeAt = a => `<span class="i${a.icone ? " img" : ""}">${a.icone ? `<img src="${esc(a.icone)}" alt="">` : esc((a.nome || "?")[0].toUpperCase())}</span>`;
  function desenharAtalhos() { q(".desk-at").innerHTML = todosAt().map(a => `<button class="ico atalho" data-link="${a.id}" title="${esc(a.url)}">${iconeAt(a)}${esc(a.nome)}</button>`).join(""); }
  function abrirLink(a) {
    app = "link"; aberto = null; menu.hidden = true; jan.hidden = false; formAt = false; q(".jtt").textContent = a.nome; q(".tt").textContent = a.nome;
    const src = embedUrl(a.url), dentro = src !== a.url;
    jc.innerHTML = `<div class="barra2"><button class="bt sec" data-lk="lista">Gerenciar links</button><a class="bt" href="${esc(a.url)}" target="_blank" rel="noopener">Abrir em nova aba</a></div>
      <iframe class="vis link" src="${esc(src)}" allow="autoplay; fullscreen; picture-in-picture; encrypted-media; clipboard-write" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>
      ${dentro ? "" : '<p class="msgx">Se o site não aparecer aqui, ele não permite abrir dentro de outro site. Use “Abrir em nova aba”.</p>'}`;
  }
  function atalhosUI(edit) {
    formAt = !!edit; const admin = me.role === "admin", f = edit && edit !== "novo" ? meusAt.find(x => x.id === edit) || {} : {};
    const form = edit ? `<div class="atf"><h4>${f.id ? "Editar link" : "Novo link"}</h4>
      <label>Nome<input id="atNome" maxlength="40" value="${esc(f.nome || "")}" placeholder="Ex.: YouTube"></label>
      <label>Endereço (URL)<input id="atUrl" value="${esc(f.url || "")}" placeholder="https://www.youtube.com/watch?v=…"></label>
      <label>Figura do ícone (opcional) ${f.icone ? `<img class="atprev" src="${esc(f.icone)}" alt="">` : ""}<input id="atIcone" type="file" accept="image/png,image/jpeg,image/gif,image/webp"></label>
      ${admin ? `<label class="chip"><input type="checkbox" id="atPub"${f.publico ? " checked" : ""}> Visível no computador de todos os usuários</label>` : '<p class="msgx">Este link aparece só no seu computador.</p>'}
      <p><button class="bt" data-lk="salvar:${f.id || ""}">Salvar</button> <button class="bt sec" data-lk="lista">Cancelar</button></p></div>` : "";
    jc.innerHTML = `<div class="barra2"><button class="bt" data-lk="novo">Novo link</button></div>${form}
      <div class="lista">${todosAt().map(a => { const meu = a.dono === me.uid;
        return `<div class="fl">${iconeAt(a)}<span class="nm2">${esc(a.nome)}<small>${esc(a.url)}</small></span><small>${meu ? (a.publico ? "visível para todos" : "só eu") : "de " + esc(a.donoNome || "alguém")}</small><span class="esp"></span>
          <button class="mini" data-lk="abrir:${a.id}">Abrir</button>${meu ? `<button class="mini" data-lk="edit:${a.id}">Editar</button>` : ""}
          ${meu || admin ? `<button class="mini ${confirmandoAt === a.id ? "perigo" : ""}" data-lk="exc:${a.id}">${confirmandoAt === a.id ? "Confirmar exclusão" : "Excluir"}</button>` : ""}</div>`; }).join("") || '<p class="vazio">Nenhum link ainda. Toque em “Novo link”.</p>'}</div>`;
  }
  jc.addEventListener("click", async e => {
    const b = e.target.closest("[data-lk]"); if (!b) return; const [acao, id] = b.dataset.lk.split(":");
    try {
      if (acao === "novo") return atalhosUI("novo"); if (acao === "lista") { confirmandoAt = null; return atalhosUI(); }
      if (acao === "edit") return atalhosUI(id);
      if (acao === "abrir") { const a = [...meusAt, ...pubAt].find(x => x.id === id); if (a) abrirLink(a); return; }
      if (acao === "exc") { if (confirmandoAt === id) { confirmandoAt = null; await deleteDoc(doc(db, "atalhos", id)); aviso("Link excluído de todos os computadores."); atalhosUI(); }
        else { confirmandoAt = id; atalhosUI(); aviso("Clique em “Confirmar exclusão”. O link some de todos os computadores."); setTimeout(() => { if (confirmandoAt === id) { confirmandoAt = null; if (app === "atalhos" && !formAt) atalhosUI(); } }, 6000); } return; }
      if (acao === "salvar") {
        const nome = jc.querySelector("#atNome").value.trim(), url = urlOk(jc.querySelector("#atUrl").value), arq = jc.querySelector("#atIcone").files[0], pub = !!jc.querySelector("#atPub")?.checked;
        if (!nome) return aviso("Erro: dê um nome ao link."); if (!url) return aviso("Erro: endereço inválido. Use um link que comece com http ou https.");
        aviso("Salvando…"); const dados = { nome, url, publico: pub }; if (arq) dados.icone = await upload(await normalizar(arq));
        if (id) await updateDoc(doc(db, "atalhos", id), dados); else await addDoc(collection(db, "atalhos"), { ...dados, dono: me.uid, donoNome: ctx.meuNome, ts: Date.now() });
        formAt = false; aviso("Link salvo."); atalhosUI();
      }
    } catch (er) { aviso("Erro: " + errMsg(er)); }
  });
  raiz.addEventListener("click", e => { const b = e.target.closest("[data-link]"); if (!b) return; const a = [...meusAt, ...pubAt].find(x => x.id === b.dataset.link); if (a) abrirLink(a); });

  // ---------- abrir / fechar ----------
  function abrir() {
    raiz.hidden = false; fundo(); relogio(); badge(); menu.hidden = true; fecharApp();
    unsubs.forEach(u => u()); const col = collection(db, "arquivos");
    unsubs = [onSnapshot(query(col, where("dono", "==", me.uid)), s => { meus = s.docs.map(d => ({ id: d.id, ...d.data() })); if (app === "arquivos" && !aberto && !ocupado) arquivosUI(); }, erroSnap),
              onSnapshot(query(col, where("compartilhado", "array-contains", me.uid)), s => { comigo = s.docs.map(d => ({ id: d.id, ...d.data() })).filter(x => x.dono !== me.uid); if (app === "arquivos" && !aberto && !ocupado) arquivosUI(); }, erroSnap)];
    const at = collection(db, "atalhos"), rodar = () => { desenharAtalhos(); if (app === "atalhos" && !formAt) atalhosUI(); };
    unsubs.push(onSnapshot(query(at, where("dono", "==", me.uid)), s => { meusAt = s.docs.map(d => ({ id: d.id, ...d.data() })); rodar(); }, () => {}),
                onSnapshot(query(at, where("publico", "==", true)), s => { pubAt = s.docs.map(d => ({ id: d.id, ...d.data() })); rodar(); }, () => {}));
  }
  function fechar() { raiz.hidden = true; unsubs.forEach(u => u()); unsubs = []; app = null; }
  setInterval(relogio, 30000);
  return { abrir, fechar, msgsMudaram() { if (raiz.hidden) return; badge(); if (app === "msgs") msgsUI(); } };
}
