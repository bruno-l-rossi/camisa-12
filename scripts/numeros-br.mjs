// No Paulista, soma também a posse e os escanteios de cada time, jogo a jogo, porque o total da fonte vem zerado.
// Refaz app/numeros-paulista.json e app/numeros-brasileirao.json: desarmes, interceptações, duelos e chances perdidas, que a ESPN só dá na ficha de cada jogador.
// Roda sozinho no GitHub junto com numeros.mjs (.github/workflows/numeros.yml). À mão: node scripts/numeros-br.mjs
// Campeonato encerrado não é baixado de novo. Os nomes já conhecidos são reaproveitados do arquivo anterior.
import { readFileSync, writeFileSync } from 'node:fs';
const JUNTOS = 20, hoje = new Date(), ano = new Date(+hoje + 17 * 864e5).getFullYear(); // mesma virada de ano do app (dados.js)
const LIGAS = [['bra.camp.paulista', 'numeros-paulista.json', 200], ['bra.1', 'numeros-brasileirao.json', 250]];
const pega = async (u, vez = 1) => {
  try { const r = await fetch(u, { signal: AbortSignal.timeout(15000), headers: { 'user-agent': 'camisa-12/1.0' } }); if (!r.ok) throw new Error(`fonte ${r.status} ${u}`); return await r.json(); }
  catch (e) { if (vez > 2 || /fonte 4/.test(e.message)) throw e; await new Promise(r => setTimeout(r, 1000 * vez)); return pega(u, vez + 1); }
};
const cod = (ref, t) => ref?.$ref?.match(new RegExp(`/${t}/(\\d+)`))?.[1];
const lote = async (xs, f) => { const out = []; let i = 0; await Promise.all(Array.from({ length: JUNTOS }, async () => { while (i < xs.length) { const k = i++; out[k] = await f(xs[k]); } })); return out; };

// Posse média, escanteios e jogos de cada time, somando a ficha de todos os jogos encerrados.
async function times(l, a) {
  const S = `https://site.api.espn.com/apis/site/v2/sports/soccer/${l}`, evs = (await Promise.all([1, 2, 3, 4].map(m => pega(`${S}/scoreboard?dates=${a}0${m}&limit=200`)))).flatMap(x => x.events || []);
  const ids = [...new Set(evs.filter(e => e.season.year === a && (e.competitions[0].status || e.status).type.completed).map(e => e.id))], t = {};
  for (const d of await lote(ids, i => pega(`${S}/summary?event=${i}`))) for (const x of d.boxscore?.teams || []) {
    const s = Object.fromEntries((x.statistics || []).map(y => [y.name, +y.displayValue])); if (!(s.possessionPct > 0)) continue;
    const y = t[x.team.id] ||= { j: 0, posse: 0, esc: 0 }; y.j++; y.posse += s.possessionPct; y.esc += s.wonCorners || 0;
  }
  return Object.fromEntries(Object.entries(t).map(([i, y]) => [i, { ...y, posse: +(y.posse / y.j).toFixed(1) }]));
}

async function liga([l, nome, minimo]) {
  const soma = l === 'bra.camp.paulista';
  const arq = new URL('../app/' + nome, import.meta.url); let tem = null; try { tem = JSON.parse(readFileSync(arq, 'utf8')); } catch { /* 1ª vez */ }
  const lideres = a => pega(`https://sports.core.api.espn.com/v2/sports/soccer/leagues/${l}/seasons/${a}/types/1/leaders?limit=1500`).catch(e => { if (/fonte 404/.test(e.message)) return null; throw e; });
  let a = ano, ls = await lideres(a);
  if (!ls) { a--; if (tem?.ano === a && tem.fim && (!soma || tem.ts)) return console.log(`${nome}: ${a} já encerrado.`); ls = await lideres(a); }
  if (!ls) return console.log(`${nome}: sem números na fonte.`);
  const quem = Object.fromEntries((tem?.js || []).map(x => [x.i, x])), xs = {}, falhas = [], base = `https://sports.core.api.espn.com/v2/sports/soccer/leagues/${l}/seasons/${a}`;
  for (const c of ls.categories) for (const x of c.leaders) { const i = cod(x.athlete, 'athletes'); if (i) xs[i] ||= { i, t: cod(x.team, 'teams') }; }
  const js = (await lote(Object.values(xs), async ({ i, t }) => {
    try {
      const s = {}; for (const c of (await pega(`${base}/types/1/athletes/${i}/statistics`)).splits.categories) for (const y of c.stats) s[y.name] = y.value || 0;
      if (!s.minutes) return null; // inscrito que não jogou
      const q = quem[i] || await pega(`${base}/athletes/${i}`).then(q => ({ n: q.displayName, p: q.position?.abbreviation || '' }));
      return { i, n: q.n, t, p: q.p, min: s.minutes, j: s.appearances, g: s.totalGoals || 0, a: s.goalAssists || 0, ...(/^G/.test(q.p) && s.cleanSheet > 0 && { cs: s.cleanSheet }), de: s.effectiveTackles || 0, dt: s.totalTackles || 0, it: s.interceptions || 0, ...(s.duels > 0 && { cp: s.bigChanceMissed || 0, dg: s.duelsWon || 0, du: s.duels }) };
    } catch (e) { falhas.push(`${i}: ${e.message}`); return null; }
  })).filter(Boolean).sort((x, y) => x.t - y.t || x.n.localeCompare(y.n));
  // Arquivo pela metade mostraria ranking errado: melhor manter o anterior. No começo do campeonato, pouca gente jogou ainda.
  if (falhas.length > 5 || (a < ano && js.length < minimo) || !js.length) { console.error(`${nome}: nada foi gravado. Vieram ${js.length} jogadores e ${falhas.length} falharam.`, falhas.slice(0, 5)); process.exitCode = 1; return; }
  const fim = a < ano, ts = soma ? await times(l, a) : undefined; if (tem?.ano === a && !!tem.fim === fim && JSON.stringify([tem.js, tem.ts]) === JSON.stringify([js, ts])) return console.log(`${nome}: nada mudou na fonte.`);
  writeFileSync(arq, JSON.stringify({ em: Date.now(), ano: a, ...(fim && { fim }), ...(ts && { ts }), js }) + '\n'); console.log(`${nome}: ${js.length} jogadores de ${a}, ${falhas.length} falhas.`, falhas.join('; '));
}
await Promise.all(LIGAS.map(x => liga(x).catch(e => { console.error(x[1], e.message); process.exitCode = 1; })));
