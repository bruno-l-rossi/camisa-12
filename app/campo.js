// Monta as linhas do campo a partir da formação ("4-2-3-1") e da posição de cada titular.
export function linhas(f, tit) {
  const a = p => p.position?.abbreviation || '';
  const alt = p => { const x = a(p); return x === 'G' ? 0 : /^(CD|LB|RB|SW)/.test(x) && x !== 'SW' ? 1 : /^(DM|SW)/.test(x) ? 2 : /^(CM|LM|RM|M$|LWB|RWB)/.test(x) ? 3 : /^AM/.test(x) ? 4 : /^CF/.test(x) ? 5 : 6; };
  const cx = p => { const x = a(p); return /^L/.test(x) ? -2 : /^R/.test(x) ? 2 : /-L$/.test(x) ? -1 : /-R$/.test(x) ? 1 : 0; };
  const n = [1, ...String(f || '').split('-').map(Number)], o = [...tit].sort((x, y) => alt(x) - alt(y));
  if (n.some(x => !x) || n.reduce((x, y) => x + y, 0) !== tit.length) return null;
  let i = 0; return n.map(q => o.slice(i, i += q).sort((x, y) => cx(x) - cx(y)));
}
export const curto = p => { const n = p.athlete.shortName || p.athlete.displayName; return n.replace(/^\S\.\s+/, ''); };
