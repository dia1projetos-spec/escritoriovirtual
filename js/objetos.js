// Objetos da sala: desenhar, arrastar, trocar ângulo e excluir. Usado pelo editor do admin e pela sala do usuário.
export const ANGS = ["frente", "direita", "costas", "esquerda"];
export const srcObj = (d, ang) => d?.angulos?.[ang] || d?.url;

export function editorObjetos({ cena, cont, lista, catalogo, aoMudar }) {
  let sel = -1, ativo = false;
  const barra = Object.assign(document.createElement("div"), { className: "barra-obj", hidden: true });
  cena.append(barra);
  const pos = (el, o) => { el.style.left = o.x * 100 + "%"; el.style.top = o.y * 100 + "%"; el.style.zIndex = Math.round(o.y * 1000); };

  function render() {
    cont.innerHTML = lista.map((o, i) => { const d = catalogo[o.ref];
      return d ? `<div class="ob${i === sel ? " sel" : ""}" data-i="${i}" style="left:${o.x * 100}%;top:${o.y * 100}%;z-index:${Math.round(o.y * 1000)}"><img src="${srcObj(d, o.ang)}" alt=""></div>` : ""; }).join("");
    const o = lista[sel], d = o && catalogo[o.ref];
    barra.hidden = !ativo || !d;
    if (barra.hidden) return;
    const angs = ANGS.filter(a => d.angulos?.[a]);
    barra.innerHTML = (angs.length > 1 ? angs.map(a => `<button data-a="${a}" class="${(o.ang || "frente") === a ? "on" : ""}">${a}</button>`).join("") : "<span>só 1 ângulo</span>") + '<button data-del class="del">Excluir</button>';
  }
  barra.onclick = e => {
    e.stopPropagation(); const o = lista[sel]; if (!o) return;
    if (e.target.dataset.a) o.ang = e.target.dataset.a;
    if (e.target.hasAttribute("data-del")) { lista.splice(sel, 1); sel = -1; }
    render(); aoMudar();
  };
  cont.onpointerdown = e => {
    if (!ativo) return;
    const el0 = e.target.closest(".ob");
    if (!el0) { sel = -1; render(); return; }
    sel = +el0.dataset.i; render();
    const el = cont.querySelector(`.ob[data-i="${sel}"]`), o = lista[sel];
    const mover = ev => { const r = cena.getBoundingClientRect();
      o.x = Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width)); o.y = Math.min(1, Math.max(0, (ev.clientY - r.top) / r.height)); pos(el, o); };
    const fim = () => { removeEventListener("pointermove", mover); removeEventListener("pointerup", fim); aoMudar(); };
    addEventListener("pointermove", mover); addEventListener("pointerup", fim);
    e.preventDefault(); e.stopPropagation();
  };
  return {
    render,
    usar(l) { lista = l; sel = -1; render(); },
    adicionar(ref, x = .5, y = .75) { lista.push({ ref, ang: "frente", x, y }); sel = lista.length - 1; render(); aoMudar(); },
    setAtivo(b) { ativo = b; cont.classList.toggle("editando", b); if (!b) sel = -1; render(); }
  };
}
