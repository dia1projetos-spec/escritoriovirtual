// Objetos da sala: desenhar, arrastar, redimensionar (estilo Canva), empilhar (decorativos), trocar ângulo e excluir.
export const ANGS = ["frente", "direita", "costas", "esquerda"];
export const srcObj = (d, ang) => d?.angulos?.[ang] || d?.url;
export const ehPC = d => !!d && (d.tipo === "eletronico" || /computador/i.test(d.nome || ""));
export const BOX_W = .16, BOX_H = .16 * 16 / 9; // tamanho padrão do objeto, em fração da cena
const novoId = () => crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36);
const lim = v => Math.min(1, Math.max(0, v));
const tam = o => ({ w: o.w || BOX_W, h: o.h || BOX_H });
const PONTOS = ["nw", "n", "ne", "e", "se", "s", "sw", "w"];

export function editorObjetos({ cena, cont, lista, catalogo, aoMudar, sobrepor, ocultar }) {
  let sel = -1, ativo = false;
  const barra = Object.assign(document.createElement("div"), { className: "barra-obj", hidden: true });
  cena.append(barra);
  // z-index: um objeto "em cima" de outro fica logo à frente dele; os demais seguem a posição no chão (y)
  const zDe = (o, n = 0) => { const b = o.sobre && lista.find(x => x.id === o.sobre); return b && n < 6 ? zDe(b, n + 1) + 1 : Math.round(o.y * 1000); };
  const filhos = id => { const r = [], f = x => lista.filter(y => y.sobre === x).forEach(y => { r.push(y); f(y.id); }); f(id); return r; };
  const rotCss = o => `translate(-50%,-100%) rotate(${o.rot || 0}deg)`;
  const estilo = (el, o) => { const { w, h } = tam(o); el.style.left = o.x * 100 + "%"; el.style.top = o.y * 100 + "%"; el.style.width = w * 100 + "%"; el.style.height = h * 100 + "%"; el.style.zIndex = zDe(o); el.style.transform = rotCss(o); };
  function acharBase(o) { // só objetos decorativos podem ficar em cima de outros
    delete o.sobre;
    if (catalogo[o.ref]?.tipo !== "decorativo") return;
    const ex = new Set([o.id, ...filhos(o.id).map(f => f.id)]);
    const c = lista.filter(b => { const t = tam(b); return !ex.has(b.id) && Math.abs(o.x - b.x) < t.w / 2 && o.y <= b.y + .01 && o.y > b.y - t.h * .85; });
    if (c.length) o.sobre = c.sort((a, b) => zDe(b) - zDe(a))[0].id;
  }
  function render() {
    lista.forEach(o => { o.id ||= novoId(); });
    cont.innerHTML = lista.map((o, i) => { const d = catalogo[o.ref]; if (!d) return ""; const { w, h } = tam(o), over = sobrepor && sobrepor(o), oculta = ocultar && ocultar(o);
      return `<div class="ob${i === sel ? " sel" : ""}${o.sobre ? " em-cima" : ""}${d.tipo === "assento" ? " assento" : ""}" data-i="${i}" data-id="${o.id}" style="left:${o.x * 100}%;top:${o.y * 100}%;width:${w * 100}%;height:${h * 100}%;z-index:${zDe(o)};transform:${rotCss(o)}">${over ? `<img class="sent" src="${over}" alt="">` : oculta ? "" : `<img src="${srcObj(d, o.ang)}" alt="">`}${ativo && i === sel ? ["n", "e", "s", "w"].map(p => `<i class="eb" data-h="${p}"></i>`).join("") + PONTOS.map(p => `<i class="h" data-h="${p}"></i>`).join("") + '<i class="rot" data-rot-h></i>' : ""}</div>`; }).join("");
    const o = lista[sel], d = o && catalogo[o.ref];
    barra.hidden = !ativo || !d;
    if (barra.hidden) return;
    const angs = ANGS.filter(a => d.angulos?.[a]);
    barra.innerHTML = (angs.length > 1 ? angs.map(a => `<button data-a="${a}" class="${(o.ang || "frente") === a ? "on" : ""}">${a}</button>`).join("") : "<span>1 ângulo</span>") + '<button data-g90>Girar 90°</button><button data-reset>Tamanho e giro padrão</button><button data-del class="del">Excluir</button>';
  }
  barra.onclick = e => {
    e.stopPropagation(); const o = lista[sel]; if (!o) return;
    if (e.target.dataset.a) o.ang = e.target.dataset.a;
    if (e.target.hasAttribute("data-g90")) o.rot = (((o.rot || 0) + 90 + 180) % 360) - 180;
    if (e.target.hasAttribute("data-reset")) { delete o.w; delete o.h; delete o.rot; acharBase(o); }
    if (e.target.hasAttribute("data-del")) { lista.splice(sel, 1); lista.forEach(y => { if (y.sobre === o.id) delete y.sobre; }); sel = -1; }
    render(); aoMudar();
  };
  cont.onpointerdown = e => {
    if (!ativo) return;
    const hd = e.target.closest(".h, .eb"), r0 = cena.getBoundingClientRect();
    const rh = e.target.closest(".rot");
    if ((hd || rh) && sel >= 0) {
      const o = lista[sel], W = r0.width, H = r0.height, { w, h } = tam(o), wp = w * W, hp = h * H, th = (o.rot || 0) * Math.PI / 180, cth = Math.cos(th), sth = Math.sin(th);
      const C0 = { x: o.x * W, y: (o.y - h / 2) * H }, el = cont.querySelector(`.ob[data-id="${o.id}"]`), dir = hd?.dataset.h;
      const fim = () => { removeEventListener("pointermove", mover); removeEventListener("pointerup", fim); acharBase(o); render(); aoMudar(); };
      const mover = ev => {
        const P = { x: ev.clientX - r0.left, y: ev.clientY - r0.top };
        if (rh) { // ---- girar: arraste a bolinha de cima (Shift = passos de 15°)
          let a = Math.atan2(P.y - C0.y, P.x - C0.x) * 180 / Math.PI + 90; if (ev.shiftKey) a = Math.round(a / 15) * 15;
          o.rot = +(((a + 540) % 360) - 180).toFixed(1); if (el) estilo(el, o); return; }
        // ---- redimensionar no referencial do próprio objeto (cantos mantêm a proporção; lados esticam um eixo)
        const dx = P.x - C0.x, dy = P.y - C0.y, lx = dx * cth + dy * sth, ly = -dx * sth + dy * cth;
        let l = -wp / 2, r = wp / 2, t = -hp / 2, b = hp / 2; const mw = .03 * W, mh = .04 * H;
        if (dir.length === 2) {
          const fx = dir.includes("w") ? r : l, fy = dir.includes("n") ? b : t;
          const s2 = Math.max(mw / wp, mh / hp, Math.abs(lx - fx) / wp, Math.abs(ly - fy) / hp), nw = wp * s2, nh = hp * s2;
          if (dir.includes("w")) { l = fx - nw; r = fx; } else { l = fx; r = fx + nw; }
          if (dir.includes("n")) { t = fy - nh; b = fy; } else { t = fy; b = fy + nh; }
        } else {
          if (dir === "e") r = Math.max(l + mw, lx); if (dir === "w") l = Math.min(r - mw, lx);
          if (dir === "s") b = Math.max(t + mh, ly); if (dir === "n") t = Math.min(b - mh, ly);
        }
        const cl = { x: (l + r) / 2, y: (t + b) / 2 }, C = { x: C0.x + cl.x * cth - cl.y * sth, y: C0.y + cl.x * sth + cl.y * cth }, nhp = b - t;
        o.w = +((r - l) / W).toFixed(4); o.h = +(nhp / H).toFixed(4); o.x = lim(C.x / W); o.y = lim((C.y + nhp / 2) / H); if (el) estilo(el, o);
      };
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
