// Objetos da sala: desenhar, arrastar, empilhar (decorativos), trocar ângulo e excluir.
export const ANGS = ["frente", "direita", "costas", "esquerda"];
export const srcObj = (d, ang) => d?.angulos?.[ang] || d?.url;
export const ehPC = d => !!d && (d.tipo === "eletronico" || /computador/i.test(d.nome || ""));
const BOX_W = .16, BOX_H = .16 * 16 / 9; // caixa do objeto, em fração da cena
const novoId = () => crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36);
const lim = v => Math.min(1, Math.max(0, v));

export function editorObjetos({ cena, cont, lista, catalogo, aoMudar }) {
  let sel = -1, ativo = false;
  const barra = Object.assign(document.createElement("div"), { className: "barra-obj", hidden: true });
  cena.append(barra);
  // z-index: um objeto "em cima" de outro fica logo à frente dele; os demais seguem a posição no chão (y)
  const zDe = (o, n = 0) => { const b = o.sobre && lista.find(x => x.id === o.sobre); return b && n < 6 ? zDe(b, n + 1) + 1 : Math.round(o.y * 1000); };
  const filhos = id => { const r = [], f = x => lista.filter(y => y.sobre === x).forEach(y => { r.push(y); f(y.id); }); f(id); return r; };
  function acharBase(o) { // só objetos decorativos podem ficar em cima de outros
    delete o.sobre;
    if (catalogo[o.ref]?.tipo !== "decorativo") return;
    const ex = new Set([o.id, ...filhos(o.id).map(f => f.id)]);
    const c = lista.filter(b => !ex.has(b.id) && Math.abs(o.x - b.x) < BOX_W / 2 && o.y <= b.y + .01 && o.y > b.y - BOX_H * .85);
    if (c.length) o.sobre = c.sort((a, b) => zDe(b) - zDe(a))[0].id;
  }
  function render() {
    lista.forEach(o => { o.id ||= novoId(); });
    cont.innerHTML = lista.map((o, i) => { const d = catalogo[o.ref];
      return d ? `<div class="ob${i === sel ? " sel" : ""}${o.sobre ? " em-cima" : ""}" data-i="${i}" data-id="${o.id}" style="left:${o.x * 100}%;top:${o.y * 100}%;z-index:${zDe(o)}"><img src="${srcObj(d, o.ang)}" alt=""></div>` : ""; }).join("");
    const o = lista[sel], d = o && catalogo[o.ref];
    barra.hidden = !ativo || !d;
    if (barra.hidden) return;
    const angs = ANGS.filter(a => d.angulos?.[a]);
    barra.innerHTML = (angs.length > 1 ? angs.map(a => `<button data-a="${a}" class="${(o.ang || "frente") === a ? "on" : ""}">${a}</button>`).join("") : "<span>só 1 ângulo</span>") + '<button data-del class="del">Excluir</button>';
  }
  barra.onclick = e => {
    e.stopPropagation(); const o = lista[sel]; if (!o) return;
    if (e.target.dataset.a) o.ang = e.target.dataset.a;
    if (e.target.hasAttribute("data-del")) { lista.splice(sel, 1); lista.forEach(y => { if (y.sobre === o.id) delete y.sobre; }); sel = -1; }
    render(); aoMudar();
  };
  cont.onpointerdown = e => {
    if (!ativo) return;
    const el0 = e.target.closest(".ob");
    if (!el0) { sel = -1; render(); return; }
    sel = +el0.dataset.i; render();
    const o = lista[sel], grupo = [o, ...filhos(o.id)], orig = grupo.map(g => [g.x, g.y]), r0 = cena.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY;
    const mover = ev => { const dx = (ev.clientX - x0) / r0.width, dy = (ev.clientY - y0) / r0.height;
      grupo.forEach((g, k) => { g.x = lim(orig[k][0] + dx); g.y = lim(orig[k][1] + dy);
        const el = cont.querySelector(`.ob[data-id="${g.id}"]`); if (el) { el.style.left = g.x * 100 + "%"; el.style.top = g.y * 100 + "%"; el.style.zIndex = zDe(g); } }); };
    const fim = () => { removeEventListener("pointermove", mover); removeEventListener("pointerup", fim); acharBase(o); render(); aoMudar(); };
    addEventListener("pointermove", mover); addEventListener("pointerup", fim);
    e.preventDefault(); e.stopPropagation();
  };
  return {
    render,
    usar(l) { lista = l; sel = -1; render(); },
    adicionar(ref, x = .5, y = .75) { const o = { id: novoId(), ref, ang: "frente", x, y }; lista.push(o); acharBase(o); sel = lista.length - 1; render(); aoMudar(); },
    setAtivo(b) { ativo = b; cont.classList.toggle("editando", b); if (!b) sel = -1; render(); }
  };
}
