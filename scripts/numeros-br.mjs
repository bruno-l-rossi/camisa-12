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

async function liga([l, nome, minimo]) {
  const arq = new URL('../app/' + nome, import.meta.url); let tem = null; try { tem = JSON.parse(readFileSync(arq, 'utf8')); } catch { /* 1ª vez */ }
  const lideres = a => pega(`https://sports.core.api.espn.com/v2/sports/soccer/leagues/${l}/seasons/${a}/types/1/leaders?limit=1500`).catch(e => { if (/fonte 404/.test(e.message)) return null; throw e; });
  let a = ano, ls = await lideres(a);
  if (!ls) { a--; if (tem?.ano === a && tem.fim) return console.log(`${nome}: ${a} já encerrado.`); ls = await lideres(a); }
  if (!ls) return console.log(`${nome}: sem números na fonte.`);
  const quem = Object.fromEntries((tem?.js || []).map(x => [x.i, x])), xs = {}, falhas = [], base = `https://sports.core.api.espn.com/v2/sports/soccer/leagues/${l}/seasons/${a}`;
  for (const c of ls.categories) for (const x of c.leaders) { const i = cod(x.athlete, 'athletes'); if (i) xs[i] ||= { i, t: cod(x.team, 'teams') }; }
  const js = (await lote(Object.values(xs), async ({ i, t }) => {
    try {
      const s = {}; for (const c of (await pega(`${base}/types/1/athletes/${i}/statistics`)).splits.categories) for (const y of c.stats) s[y.name] = y.value || 0;
      if (!s.minutes) return null; // inscrito que não jogou
      const q = quem[i] || await pega(`${base}/athletes/${i}`).then(q => ({ n: q.displayName, p: q.position?.abbreviation || '' }));
      return { i, n: q.n, t, p: q.p, min: s.minutes, j: s.appearances, g: s.totalGoals || 0, a: s.goalAssists || 0, de: s.effectiveTackles || 0, dt: s.totalTackles || 0, it: s.interceptions || 0, ...(s.duels > 0 && { cp: s.bigChanceMissed || 0, dg: s.duelsWon || 0, du: s.duels }) };
    } catch (e) { falhas.push(`${i}: ${e.message}`); return null; }
  })).filter(Boolean).sort((x, y) => x.t - y.t || x.n.localeCompare(y.n));
  // Arquivo pela metade mostraria ranking errado: melhor manter o anterior. No começo do campeonato, pouca gente jogou ainda.
  if (falhas.length > 5 || (a < ano && js.length < minimo) || !js.length) { console.error(`${nome}: nada foi gravado. Vieram ${js.length} jogadores e ${falhas.length} falharam.`, falhas.slice(0, 5)); process.exitCode = 1; return; }
  const fim = a < ano; if (tem?.ano === a && !!tem.fim === fim && JSON.stringify(tem.js) === JSON.stringify(js)) return console.log(`${nome}: nada mudou na fonte.`);
  writeFileSync(arq, JSON.stringify({ em: Date.now(), ano: a, ...(fim && { fim }), js }) + '\n'); console.log(`${nome}: ${js.length} jogadores de ${a}, ${falhas.length} falhas.`, falhas.join('; '));
}
await Promise.all(LIGAS.map(x => liga(x).catch(e => { console.error(x[1], e.message); process.exitCode = 1; })));
