// Refaz app/numeros.json: gols + assistências, chances perdidas, desarmes, interceptações e duelos de todos os jogadores.
// Rode depois de cada rodada: npm run numeros. Os números só mudam no app quando o arquivo novo sobe pro GitHub.
import { writeFileSync } from 'node:fs';
import { NOMES } from '../app/nomes.js';
import { TEMPORADA } from '../app/rodadas.js';
const LOTE = 20, base = `https://sports.core.api.espn.com/v2/sports/soccer/leagues/eng.1/seasons/${TEMPORADA}`;
const pega = async (u, vez = 1) => {
  try { const r = await fetch(u, { signal: AbortSignal.timeout(15000), headers: { 'user-agent': 'camisa-12/1.0' } }); if (!r.ok) throw new Error(`fonte ${r.status} ${u}`); return await r.json(); }
  catch (e) { if (vez > 2 || /fonte 4/.test(e.message)) throw e; await new Promise(r => setTimeout(r, 1000 * vez)); return pega(u, vez + 1); }
};
const cod = (ref, t) => ref?.$ref?.match(new RegExp(`/${t}/(\\d+)`))?.[1];

// Quem jogou, com time, nome e posição.
const [ls, ...el] = await Promise.all([pega(`${base}/types/1/leaders?limit=400`), ...Object.keys(NOMES).map(t => pega(`https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/teams/${t}/roster`))]);
const quem = {}; for (const r of el) for (const p of r.athletes || []) quem[p.id] = { n: p.displayName, p: p.position?.abbreviation || '' };
const xs = {}; for (const c of ls.categories) for (const l of c.leaders) { const i = cod(l.athlete, 'athletes'); if (i) xs[i] ||= { i, t: cod(l.team, 'teams'), ...quem[i] }; }
const ficha = async x => {
  const [f, q] = await Promise.all([pega(`${base}/types/1/athletes/${x.i}/statistics`), x.n ? null : pega(`${base}/athletes/${x.i}`)]);
  const s = {}; for (const c of f.splits.categories) for (const y of c.stats) s[y.name] = y.value || 0;
  return { n: x.n || q.displayName, t: x.t, p: x.p || q?.position?.abbreviation || '', min: s.minutes, j: s.appearances, g: s.totalGoals, a: s.goalAssists, cp: s.bigChanceMissed, de: s.effectiveTackles, dt: s.totalTackles, it: s.interceptions, dg: s.duelsWon, du: s.duels };
};
const v = Object.values(xs), js = [], falhas = [];
for (let i = 0; i < v.length; i += LOTE) js.push(...(await Promise.all(v.slice(i, i + LOTE).map(x => ficha(x).catch(e => { falhas.push(`${x.n || x.i}: ${e.message}`); return null; })))).filter(Boolean));
// Arquivo pela metade mostraria ranking errado: melhor manter o anterior.
if (js.length < 200 || falhas.length > 5) { console.error(`Nada foi gravado. Vieram ${js.length} jogadores e ${falhas.length} falharam.`, falhas.slice(0, 5)); process.exit(1); }
writeFileSync(new URL('../app/numeros.json', import.meta.url), JSON.stringify({ em: Date.now(), js }) + '\n');
console.log(`${js.length} jogadores gravados, ${falhas.length} falhas.`, falhas.join('; '));
