// Avatar = corpo + versões (conjuntos de roupa) criados pelo admin. A pessoa só escolhe a versão.
export const ORDEM = ["calca", "camisa", "sapato", "cabelo"];
const ok1 = (v, e) => !v || v === "todos" || v === e;
// Versão da roupa que serve no corpo (sexo/tipo); null se não existir
export const camada = (r, a) => {
  if (r.variantes) { const v = r.variantes[`${a?.sexo}_${a?.tipo}`]; return v ? { id: r.id, nome: r.nome, url: v.url, anims: v.anims } : null; }
  return ok1(r.sexo, a?.sexo) && ok1(r.tipo, a?.tipo) ? r : null; // roupas antigas (uma imagem só)
};
export const camadasDe = (a, corpos, roupas) => [corpos.find(c => c.id === a?.corpo), ...ORDEM.map(k => { const r = roupas.find(x => x.id === a?.[k]); return r && camada(r, a); })].filter(Boolean);
// def = documento avatares/{uid}; devolve o avatar "resolvido" da versão escolhida (ou da primeira)
export function resolver(def, versaoId, corpos) {
  if (!def) return null; const c = corpos.find(x => x.id === def.corpo); if (!c) return null;
  const v = (def.versoes || []).find(x => x.id === versaoId) || (def.versoes || [])[0];
  return { sexo: c.sexo, tipo: c.tipo, corpo: c.id, versao: v?.id, ...(v?.roupas || {}) };
}
export const idCurto = () => Math.random().toString(36).slice(2, 10);
