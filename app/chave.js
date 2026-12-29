// Lógica do mata-mata: junta ida e volta, descobre quem passou e leva o vencedor pra fase seguinte. Só conta, sem tela nem rede.
export const FASES = { 'preliminary-round': 'Preliminar', 'first-stage': '1ª fase prévia', 'second-stage': '2ª fase prévia', 'third-stage': '3ª fase prévia', 'first-round': '1ª fase', 'second-round': '2ª fase', 'third-round': '3ª fase', 'fourth-round': '4ª fase', 'fifth-round': '5ª fase', 'group-stage': 'Grupos', 'round-of-16': 'Oitavas', quarterfinals: 'Quartas', semifinals: 'Semifinal', final: 'Final' };
const ORDEM = Object.keys(FASES), FIM = ['quarterfinals', 'semifinals', 'final'];
export const fase = f => f === 'finals' ? 'final' : f;
export const lugar = f => ORDEM.indexOf(fase(f));
// As fases que entram no desenho. Na Inglaterra, as oitavas têm número de fase.
const COLUNAS = { 'bra.camp.paulista': FIM, 'eng.fa': ['fifth-round', ...FIM], 'eng.league_cup': ['fourth-round', ...FIM] };
export const colunas = liga => COLUNAS[liga] || ['round-of-16', ...FIM];
export const nomeFase = (f, liga) => colunas(liga)[0] === f ? (f === 'quarterfinals' ? 'Quartas' : 'Oitavas') : FASES[f] || f;
// Números que a fonte conta só em parte dos jogos: a posição do time sairia errada. Em 2026, a Copa do Brasil não teve interceptações das oitavas em diante.
export const FURO = { 'bra.copa_do_brazil': ['interceptions'], 'eng.fa': ['effectiveTackles', 'interceptions'] };
// Times que entram nas estatísticas da copa: os que chegaram à fase em que os grandes entram. Antes dela, quem jogou a fase mais recente. `js`: só jogos encerrados.
const DESDE = { 'conmebol.libertadores': 'group-stage', 'bra.copa_do_brazil': 'fifth-round', 'eng.fa': 'third-round', 'eng.league_cup': 'third-round' };
export function alcance(liga, js) {
  const f = Math.min(lugar(DESDE[liga]), Math.max(-1, ...js.map(j => lugar(j.f))));
  return { ids: [...new Set(js.filter(j => lugar(j.f) >= f).flatMap(j => [j.h.id, j.a.id]))], fase: ORDEM[f] };
}
const vago = t => /^(TBD|TBA)\b|\b(Winner|Vencedor|Loser)\b/i.test(t.n || '');

// 1 confronto por par de times em cada fase. `t[i]` é null enquanto a fonte não diz quem é o time.
// `v`: 0 ou 1, quem passou. `oc`: tem jogo silenciado, então nada dele aparece.
export function confrontos(js, oculto = () => false) {
  const ts = [];
  for (const j of [...js].sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0)) {
    const f = fase(j.f), par = [j.h, j.a].map(t => vago(t) ? null : t.id); if (lugar(f) < 0 || f === 'group-stage' || (!par[0] && !par[1])) continue;
    let t = ts.find(x => x.f === f && par.some(i => i && x.t.includes(i)));
    if (!t) ts.push(t = { f, t: par, n: {}, js: [] });
    [j.h, j.a].forEach((x, i) => { if (!par[i]) return; t.n[x.id] = x; if (!t.t.includes(x.id)) t.t[t.t.indexOf(null)] = x.id; });
    t.js.push(j);
  }
  for (const t of ts) {
    const parou = j => /POSTPONED|CANCELED|ABANDONED|SUSPENDED/.test(j.st); // jogo remarcado com outro código: vale o novo
    t.js = t.js.filter(j => !parou(j) || !t.js.some(x => x !== j && !parou(x) && x.h.id === j.h.id));
    const de = (j, i) => j.h.id === t.t[i] || (j.a.id !== t.t[i] && j.a.id === t.t[1 - i]) ? 'h' : 'a', gol = (j, i) => de(j, i) === 'h' ? j.gh : j.ga;
    t.oc = t.js.some(oculto); t.n2 = Math.max(t.js.length, ...t.js.map(j => j.nj || 1)); t.vivo = !t.oc && t.js.some(j => j.s === 'in');
    t.g = t.js.map(j => ({ j, p: oculto(j) || j.s === 'pre' || j.gh == null || parou(j) ? null : [gol(j, 0), gol(j, 1)] }));
    const c = t.g.filter(x => x.p); t.s = !t.oc && c.length ? [0, 1].map(i => c.reduce((a, x) => a + x.p[i], 0)) : null;
    const u = t.js.at(-1), pn = !t.oc && u.pen ? u.pen.split('-').map(Number) : null; t.pen = pn && (de(u, 0) === 'h' ? pn : pn.reverse());
    const fim = !t.oc && t.js.filter(j => j.ok && !parou(j)).length >= t.n2; t.v = null;
    if (fim) { const k = u.pas ? t.t.indexOf(u.pas) : -1, m = (x, y) => x > y ? 0 : y > x ? 1 : null; t.v = (t.s && m(...t.s)) ?? (t.pen && m(...t.pen)) ?? (k >= 0 ? k : null); } // a marca da fonte vem por último: em 2026 ela deu o Platense como classificado, e ele perdeu por 3 a 2
  }
  return ts;
}

// Mata-mata em colunas, da primeira fase do desenho até a final. Cada coluna tem metade das vagas da anterior.
// Uma vaga só é ligada à seguinte quando o cruzamento é certo: confronto já marcado, `ordem` do sorteio, ou semifinal com a final.
// `ordem`: pares 'time-time' da 1ª coluna, de cima pra baixo, quando 1 sorteio define o caminho todo.
export function desenho(ts, cols, ordem = null) {
  const K = cols.length, vagas = cols.map((_, k) => Array(2 ** (K - 1 - k)).fill(null)), liga = vagas.map(v => v.map(() => false)), posto = new Set();
  const casa = {}; (ordem || []).forEach((p, i) => p.split('-').forEach(id => { casa[id] = i; }));
  const poe = (k, s, t) => {
    vagas[k][s] = t; posto.add(t); if (!k) return;
    t.t.forEach((id, i) => { const c = id && ts.find(x => x.f === cols[k - 1] && x.t.includes(id) && !posto.has(x)); if (c && !vagas[k - 1][2 * s + i]) { poe(k - 1, 2 * s + i, c); liga[k - 1][2 * s + i] = true; } });
  };
  if (ordem) ts.forEach(t => { const k = cols.indexOf(t.f), i = t.t.map(x => casa[x]).find(x => x != null); if (k >= 0 && i != null && !vagas[k][i >> k]) { vagas[k][i >> k] = t; posto.add(t); } });
  if (ordem) liga.forEach(v => v.fill(true));
  for (let k = K - 1; k >= 0; k--) for (const t of ts) if (t.f === cols[k] && !posto.has(t)) { const s = vagas[k].indexOf(null); if (s >= 0) poe(k, s, t); }
  liga[K - 2]?.fill(true);
  // Quem já passou sobe na hora, mesmo antes de a fonte publicar o jogo seguinte.
  for (let k = 1; k < K; k++) vagas[k].forEach((t, s) => {
    const passou = [0, 1].map(i => { const c = liga[k - 1][2 * s + i] && vagas[k - 1][2 * s + i]; return c && c.v != null ? { id: c.t[c.v], n: c.n } : null; });
    if (!t) { if (passou.some(Boolean)) vagas[k][s] = { f: cols[k], t: passou.map(x => x && x.id), n: Object.assign({}, ...passou.map(x => x && x.n)), js: [], g: [], n2: 1, s: null, pen: null, v: null, oc: false, vivo: false }; return; }
    if (t.esc) return; // vaga escondida de propósito
    const i = t.t.indexOf(null), x = i >= 0 && passou.find(x => x && !t.t.includes(x.id)); if (x) { t.t[i] = x.id; Object.assign(t.n, x.n); }
  });
  // Passou, mas o adversário depende de sorteio: vai numa lista, fora do desenho.
  const espera = cols.slice(1).map((f, k) => vagas[k].filter((t, s) => t && t.v != null && !liga[k][s] && !ts.some(x => x.f === f && x.t.includes(t.t[t.v]))).map(t => t.t[t.v]));
  return { vagas, liga, espera };
}

// Tira das fases seguintes os times de um confronto silenciado. O adversário já conhecido continua lá.
export function esconde(ts, extra = []) {
  const fora = [...ts.filter(t => t.oc).map(t => [lugar(t.f), t.t]), ...extra]; if (!fora.length) return ts;
  return ts.map(t => { const s = t.t.map(id => fora.some(([l, v]) => l < lugar(t.f) && v.includes(id))); if (!s.some(Boolean)) return t;
    return s.every((x, i) => x || !t.t[i]) ? null : { ...t, t: t.t.map((id, i) => s[i] ? null : id), js: [], g: [], s: null, pen: null, v: null, oc: false, vivo: false, esc: true }; }).filter(Boolean);
}
