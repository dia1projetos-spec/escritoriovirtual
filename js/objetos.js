// Objetos da sala: desenhar, arrastar, redimensionar (estilo Canva), empilhar (decorativos), trocar ângulo e excluir.
export const ANGS = ["frente", "direita", "costas", "esquerda"];
export const srcObj = (d, ang) => d?.angulos?.[ang] || d?.url;
export const ehPC = d => !!d && (d.tipo === "eletronico" || /computador/i.test(d.nome || ""));
export const BOX_W = .16, BOX_H = .16 * 16 / 9; // tamanho padrão do objeto, em fração da cena
const novoId = () => crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36);
const lim = v => Math.min(1, Math.max(0, v));
const tam = o => ({ w: o.w || BOX_W, h: o.h || BOX_H });
const PONTOS = ["nw", "n", "ne", "e", "se", "s", "sw", "w"];

export function editorObjetos({ cena, cont, lista, catalogo, aoMudar, sobrepor }) {
  let sel = -1, ativo = false;
  const barra = Object.assign(document.createElement("div"), { className: "barra-obj", hidden: true });
  cena.append(barra);
  // z-index: um objeto "em cima" de outro fica logo à frente dele; os demais seguem a posição no chão (y)
  const zDe = (o, n = 0) => { const b = o.sobre && lista.find(x => x.id === o.sobre); return b && n < 6 ? zDe(b, n + 1) + 1 : Math.round(o.y * 1000); };
  const filhos = id => { const r = [], f = x => lista.filter(y => y.sobre === x).forEach(y => { r.push(y); f(y.id); }); f(id); return r; };
  const estilo = (el, o) => { const { w, h } = tam(o); el.style.left = o.x * 100 + "%"; el.style.top = o.y * 100 + "%"; el.style.width = w * 100 + "%"; el.style.height = h * 100 + "%"; el.style.zIndex = zDe(o); };
  function acharBase(o) { // só objetos decorativos podem ficar em cima de outros
    delete o.sobre;
    if (catalogo[o.ref]?.tipo !== "decorativo") return;
    const ex = new Set([o.id, ...filhos(o.id).map(f => f.id)]);
    const c = lista.filter(b => { const t = tam(b); return !ex.has(b.id) && Math.abs(o.x - b.x) < t.w / 2 && o.y <= b.y + .01 && o.y > b.y - t.h * .85; });
    if (c.length) o.sobre = c.sort((a, b) => zDe(b) - zDe(a))[0].id;
  }
  function render() {
    lista.forEach(o => { o.id ||= novoId(); });
    cont.innerHTML = lista.map((o, i) => { const d = catalogo[o.ref]; if (!d) return ""; const { w, h } = tam(o), over = sobrepor && sobrepor(o);
      return `<div class="ob${i === sel ? " sel" : ""}${o.sobre ? " em-cima" : ""}${d.tipo === "assento" ? " assento" : ""}" data-i="${i}" data-id="${o.id}" style="left:${o.x * 100}%;top:${o.y * 100}%;width:${w * 100}%;height:${h * 100}%;z-index:${zDe(o)}"><img src="${srcObj(d, o.ang)}" alt="">${over ? `<img class="sent" src="${over}" alt="">` : ""}${ativo && i === sel ? PONTOS.map(p => `<i class="h" data-h="${p}"></i>`).join("") : ""}</div>`; }).join("");
    const o = lista[sel], d = o && catalogo[o.ref];
    barra.hidden = !ativo || !d;
    if (barra.hidden) return;
    const angs = ANGS.filter(a => d.angulos?.[a]);
    barra.innerHTML = (angs.length > 1 ? angs.map(a => `<button data-a="${a}" class="${(o.ang || "frente") === a ? "on" : ""}">${a}</button>`).join("") : "<span>1 ângulo</span>") + '<button data-reset>Tamanho padrão</button><button data-del class="del">Excluir</button>';
  }
  barra.onclick = e => {
    e.stopPropagation(); const o = lista[sel]; if (!o) return;
    if (e.target.dataset.a) o.ang = e.target.dataset.a;
    if (e.target.hasAttribute("data-reset")) { delete o.w; delete o.h; acharBase(o); }
    if (e.target.hasAttribute("data-del")) { lista.splice(sel, 1); lista.forEach(y => { if (y.sobre === o.id) delete y.sobre; }); sel = -1; }
    render(); aoMudar();
  };
  cont.onpointerdown = e => {
    if (!ativo) return;
    const hd = e.target.closest(".h"), r0 = cena.getBoundingClientRect();
    if (hd && sel >= 0) { // ---- redimensionar: puxe uma alça (cantos mantêm a proporção; lados esticam só um eixo)
      const o = lista[sel], dir = hd.dataset.h, { w, h } = tam(o), L0 = o.x - w / 2, R0 = o.x + w / 2, T0 = o.y - h, B0 = o.y, el = cont.querySelector(`.ob[data-id="${o.id}"]`);
      const mover = ev => {
        const px = (ev.clientX - r0.left) / r0.width, py = (ev.clientY - r0.top) / r0.height; let L = L0, R = R0, T = T0, B = B0;
        if (dir.length === 2) {
          const fx = dir.includes("w") ? R0 : L0, fy = dir.includes("n") ? B0 : T0;
          const s = Math.max(.03 / w, .04 / h, Math.abs(px - fx) / w, Math.abs(py - fy) / h), nw = w * s, nh = h * s;
          if (dir.includes("w")) { L = fx - nw; R = fx; } else { L = fx; R = fx + nw; }
          if (dir.includes("n")) { T = fy - nh; B = fy; } else { T = fy; B = fy + nh; }
        } else {
          if (dir === "e") R = Math.max(L0 + .03, px); if (dir === "w") L = Math.min(R0 - .03, px);
          if (dir === "s") B = Math.max(T0 + .04, py); if (dir === "n") T = Math.min(B0 - .04, py);
        }
        o.w = +(R - L).toFixed(4); o.h = +(B - T).toFixed(4); o.x = lim((L + R) / 2); o.y = lim(B); if (el) estilo(el, o);
      };
      const fim = () => { removeEventListener("pointermove", mover); removeEventListener("pointerup", fim); acharBase(o); render(); aoMudar(); };
      addEventListener("pointermove", mover); addEventListener("pointerup", fim); e.preventDefault(); e.stopPropagation(); return;
    }
    const el0 = e.target.closest(".ob");
    if (!el0) { sel = -1; render(); return; }
    sel = +el0.dataset.i; render();
    const o = lista[sel], grupo = [o, ...filhos(o.id)], orig = grupo.map(g => [g.x, g.y]), x0 = e.clientX, y0 = e.clientY;
    const mover = ev => { const dx = (ev.clientX - x0) / r0.width, dy = (ev.clientY - y0) / r0.height;
      grupo.forEach((g, k) => { g.x = lim(orig[k][0] + dx); g.y = lim(orig[k][1] + dy); const el = cont.querySelector(`.ob[data-id="${g.id}"]`); if (el) estilo(el, g); }); };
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
