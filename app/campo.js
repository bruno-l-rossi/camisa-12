// Monta as linhas do campo, da esquerda pra direita, a partir da formação ("4-2-3-1") e dos titulares.
// Cada número é o lugar do jogador na formação (formationPlace). Conferido em jogos já disputados de 6 ligas.
const LUGARES = {
  '4-2-3-1': '1|3 6 5 2|4 8|11 10 7|9', '4-3-3': '1|3 6 5 2|8 4 7|11 9 10', '4-4-2': '1|3 6 5 2|11 8 4 7|9 10', '4-1-4-1': '1|3 6 5 2|4|11 10 8 7|9',
  '4-4-1-1': '1|3 6 5 2|11 8 4 7|10|9', '4-5-1': '1|3 6 5 2|11 8 10 4 7|9', '4-3-2-1': '1|3 6 5 2|7 4 8|11 10|9', '4-1-3-2': '1|3 6 5 2|4|11 8 7|10 9',
  '4-1-2-1-2': '1|3 6 5 2|4|11 7|8|9 10', '4-2-2-2': '1|3 6 5 2|8 4|11 7|9 10', '3-4-2-1': '1|4 5 6|3 8 7 2|11 10|9', '3-4-3': '1|4 5 6|3 8 7 2|11 9 10',
  '3-5-2': '1|4 5 6|3 8 11 7 2|9 10', '3-4-1-2': '1|4 5 6|3 8 7 2|9|11 10', '5-3-2': '1|3 4 5 6 2|11 8 7|9 10', '5-4-1': '1|3 4 5 6 2|11 10 8 7|9',
  '3-1-4-2': '1|6 4 5|8|3 11 7 2|10 9', '3-5-1-1': '1|4 5 6|3 8 11 7 2|10|9',
};
const VARIA = ['3-1-4-2', '3-5-1-1']; // nestas a fonte troca os lugares às vezes: a posição detalhada, quando existe, vale mais
// Antes do jogo a posição pode vir genérica (D, M, F) ou vazia. Aí vale a posição de origem do jogador.
const sigla = p => { const x = p.position?.abbreviation; return x && x !== 'SUB' ? x : p.athlete?.position?.abbreviation || ''; };
const altura = p => { const x = sigla(p); return /^GK?$/.test(x) ? 0 : /^(D$|CD|CB|LB|RB)/.test(x) ? 1 : /^(DM|SW)/.test(x) ? 2 : /^(CM|LM|RM|M$|LWB|RWB)/.test(x) ? 3 : /^AM/.test(x) ? 4 : /^(CF|RCF|LCF)/.test(x) ? 5 : /^(F|LF|RF|S|ST|LW|RW)/.test(x) ? 6 : 3; };
const lado = p => { const x = sigla(p); return /^L/.test(x) ? -2 : /^R/.test(x) ? 2 : /-L$/.test(x) ? -1 : /-R$/.test(x) ? 1 : 0; };
const abre = q => [...q].sort((x, y) => lado(x) - lado(y));
export function linhas(f, tit) {
  const em = Object.fromEntries(tit.map(p => [+p.formationPlace, p])), g = tit.filter(p => altura(p) === 0);
  const usa = LUGARES[f] && !(VARIA.includes(f) && !tit.some(p => sigla(p) === 'D'));
  // O goleiro no lugar 1 confirma que a numeração vale.
  if (usa && tit.length === 11 && Array.from({ length: 11 }, (_, i) => em[i + 1]).every(Boolean) && (!g.length || g[0] === em[1])) return LUGARES[f].split('|').map(l => l.split(' ').map(n => em[n]));
  const o = [...tit].sort((x, y) => altura(x) - altura(y)), n = [1, ...String(f || '').split('-').map(Number)];
  if (n.length > 2 && n.every(Boolean) && n.reduce((x, y) => x + y, 0) === tit.length) { let i = 0; return n.map(q => abre(o.slice(i, i += q))); }
  // Sem formação: separa em goleiro, defesa, meio e ataque.
  return [[0, 0], [1, 1], [2, 4], [5, 6]].map(([a, b]) => abre(o.filter(p => altura(p) >= a && altura(p) <= b))).filter(q => q.length);
}
// Linhas da escalação oficial da Premier League, dadas pelo número da camisa. Ela lista da direita pra esquerda, por isso inverte.
// Só vale se os 11 forem os mesmos da ESPN.
export function oficiais(t, tit) {
  const n = Object.fromEntries((t?.players || []).map(p => [p.id, String(p.shirtNum)])), por = Object.fromEntries(tit.map(p => [String(p.jersey), p]));
  const l = (t?.formation?.lineup || []).map(q => q.map(i => por[n[i]]).reverse()), v = l.flat();
  return tit.length === 11 && v.length === 11 && v.every(Boolean) && new Set(v).size === 11 ? l : null;
}
export const curto = p => { const n = p.athlete.shortName || p.athlete.displayName; return n.replace(/^\S\.\s+/, ''); };
// Antes do jogo a fonte manda { didSub: false } no lugar de false.
export const entrou = p => p.subbedIn === true || p.subbedIn?.didSub === true;
