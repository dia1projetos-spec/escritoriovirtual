// Avatar = personagem COMPLETO criado pelo admin, com versões (ex.: Rick social, Rick esportivo).
// avatares/{id}: { nome, designados: [uid], versoes: [{ id, nome, url, anims: { parado, andar, sentar } }] }
export const idCurto = () => Math.random().toString(36).slice(2, 10);
// Todas as versões disponíveis para uma pessoa (dos avatares designados a ela)
export const versoesDe = (defs, uid) => defs.filter(a => (a.designados || []).includes(uid))
  .flatMap(a => (a.versoes || []).filter(v => v.url).map(v => ({ ...v, avatarId: a.id, avatarNome: a.nome, chave: `${a.id}__${v.id}` })));
// A versão escolhida (só vale se for uma das designadas); senão, a primeira disponível
export const escolhida = (defs, uid, chave) => { const l = versoesDe(defs, uid); return l.find(v => v.chave === chave) || l[0] || null; };
