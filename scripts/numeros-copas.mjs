// Refaz app/numeros-copas.json: tudo que as Estatísticas mostram das copas e pediria dezenas de consultas no celular.
// `times`: números de cada time. `cs`: goleiros sem sofrer gol. `ga`: gols, assistências e minutos de quem tem 2 ou mais somados. `js`: outros rankings de jogador.
// Libertadores: o total da ESPN esquece as oitavas e as fases prévias (em 2026, 11 dos 13 jogos do Palmeiras), então tudo sai da ficha de cada jogo, menos xG e duelos.
// Copa do Brasil: as primeiras fases não têm ficha, então a média por jogo divide só pelos jogos que têm.
// Roda sozinho no GitHub (.github/workflows/numeros.yml). À mão: node scripts/numeros-copas.mjs. Sem jogo novo, não baixa nada.
import { readFileSync, writeFileSync } from 'node:fs'; import { pathToFileURL } from 'node:url';
import { alcance, FURO } from '../app/chave.js'; import { TIMES } from '../app/times.js';
const JUNTOS = 4, LIGAS = { 'conmebol.libertadores': 'inteira', 'bra.copa_do_brazil': 'fichas', 'eng.fa': null, 'eng.league_cup': null }; // inteira: tudo pela ficha; fichas: só quantos jogos têm ficha
const TIME = ['totalShots', 'shotsOnTarget', 'wonCorners', 'foulsCommitted', 'yellowCards', 'redCards', 'accuratePasses', 'totalPasses', 'effectiveTackles', 'interceptions'];
const DA_FONTE = ['appearances', ...TIME, 'possessionPct', 'avgExpectedGoals', 'avgExpectedGoalsConceded', 'bigChanceCreated', 'duels', 'duelsWon'];
const JOG = { goals: 'totalGoals', assists: 'goalAssists', totalShots: 'totalShots', shotsOnTarget: 'shotsOnTarget', saves: 'saves', foulsSuffered: 'foulsSuffered', foulsCommitted: 'foulsCommitted', yellowCards: 'yellowCards', redCards: 'redCards' };
const pega = async (u, vez = 1) => {
  try { const r = await fetch(u, { signal: AbortSignal.timeout(15000), headers: { 'user-agent': 'camisa-12/1.0' } }); if (!r.ok) throw new Error(`fonte ${r.status} ${u}`); return await r.json(); }
  catch (e) { if (vez > 2 || /fonte 4/.test(e.message)) throw e; await new Promise(r => setTimeout(r, 1500 * vez)); return pega(u, vez + 1); }
};
// Para no 1º erro: pela metade, o ranking sairia errado, e insistir numa fonte que recusou só piora.
const lote = async (xs, f) => { const out = []; let i = 0, erro = null; await Promise.all(Array.from({ length: JUNTOS }, async () => { while (i < xs.length && !erro) { const k = i++; try { out[k] = await f(xs[k]); } catch (e) { erro ||= e; } } })); if (erro) throw erro; return out; };
const cod = (r, t) => r?.$ref?.match(new RegExp(`/${t}/(\\d+)`))?.[1], nums = d => Object.fromEntries((d.splits?.categories || []).flatMap(c => c.stats.map(s => [s.name, s.value])));
// Minutos: titular começa no 0, reserva na troca; sai na troca, no vermelho ou no fim (90, ou 120 com prorrogação).
export function minutos(d) {
  const ev = d.keyEvents || [], fim = /AET|PEN/.test(d.header?.competitions?.[0]?.status?.type?.name) && ev.some(k => k.clock?.value > 5700 || /extra/i.test(k.type?.type || '')) ? 120 : 90, m = k => Math.min(fim, Math.round((k.clock?.value || 0) / 60)), entra = {}, sai = {};
  for (const k of ev) { const t = k.type?.type || '', [a, b] = (k.participants || []).map(x => x.athlete?.id); if (/substitution/.test(t)) { entra[a] = m(k); sai[b] = m(k); } else if (/red-card/.test(t) && a) sai[a] ??= m(k); }
  return p => Math.max(1, (sai[p.athlete.id] ?? fim) - (p.starter ? 0 : entra[p.athlete.id] ?? fim));
}
// Ficha do jogo no formato da soma: g = [[time, gols], [time, gols]], ts = números de cada time, js = números de cada jogador.
export const ficha = (e, d, min = minutos(d)) => ({ d: e.date, g: e.competitions[0].competitors.map(c => [c.team.id, +c.score]), ts: (d.boxscore?.teams || []).map(x => [x.team.id, Object.fromEntries((x.statistics || []).map(s => [s.name, +s.displayValue]))]),
  js: (d.rosters || []).flatMap(r => (r.roster || []).map(p => ({ i: p.athlete.id, n: p.athlete.displayName, t: r.team.id, p: p.position?.abbreviation, min: min(p), s: Object.fromEntries((p.stats || []).map(s => [s.name, s.value])) }))) });
const porGa = (x, y) => y.g + y.a - x.g - x.a || x.min - y.min || x.n.localeCompare(y.n), porCs = (x, y) => y.v - x.v || x.x - y.x || x.n.localeCompare(y.n);
// Corte do G/A por 90: cerca de um quarto dos minutos de quem mais jogou, em jogos inteiros.
const corteDe = m => Math.max(90, Math.round(m / 360) * 90);
export function soma(fichas, inteiro) {
  const ts = {}, js = {}, clubes = {}, em = [...fichas].sort((a, b) => a.d < b.d ? -1 : 1);
  // Quem mudou de clube fica no último. Código que vai e volta entre 2 clubes é erro da fonte: conta separado em cada um.
  for (const f of em) for (const p of f.js) if (p.s.appearances) { const c = clubes[p.i] ||= []; if (c.at(-1) !== p.t) c.push(p.t); }
  for (const f of em) {
    for (const [i, s] of f.ts) { if (!(s.possessionPct > 0)) continue;
      const t = ts[i] ||= { appearances: 0, ...(inteiro && { possessionPct: 0, ...Object.fromEntries(TIME.map(k => [k, 0])) }) }; t.appearances++; if (inteiro) { t.possessionPct += s.possessionPct; for (const k of TIME) t[k] += s[k] || 0; } }
    if (inteiro) for (const p of f.js) { if (!p.s.appearances) continue;
      const c = clubes[p.i], vai = c.length > 2, x = js[vai ? `${p.i}-${p.t}` : p.i] ||= { n: p.n, t: vai ? p.t : c.at(-1), j: 0, cs: 0, min: 0 }; x.j++; x.min += p.min; for (const k in JOG) if (p.s[JOG[k]]) x[k] = (x[k] || 0) + p.s[JOG[k]];
      if (p.p === 'G' && f.g.find(y => y[0] !== p.t)[1] === 0) x.cs++; }
  }
  if (!inteiro) return { ts }; for (const t of Object.values(ts)) t.possessionPct = +(t.possessionPct / t.appearances).toFixed(1);
  // Só os 25 primeiros de cada ranking, com os empatados: o arquivo inteiro teria mais de 1.400 jogadores.
  const v = Object.values(js), fica = new Set(); for (const k of Object.keys(JOG)) { const o = v.filter(x => x[k] > 0).sort((a, b) => b[k] - a[k]), corte = o[Math.min(24, o.length - 1)]?.[k]; o.filter(x => x[k] >= corte).slice(0, 60).forEach(x => fica.add(x)); }
  return { ts, corte: corteDe(Math.max(0, ...v.map(x => x.min))), ga: v.map(x => ({ n: x.n, t: x.t, j: x.j, min: x.min, g: x.goals || 0, a: x.assists || 0 })).filter(x => x.g + x.a > 1).sort(porGa),
    cs: v.filter(x => x.cs).map(x => ({ n: x.n, t: x.t, v: x.cs, x: x.j })).sort(porCs).slice(0, 30), js: [...fica].map(({ min, cs, ...x }) => x).sort((a, b) => a.t - b.t || a.n.localeCompare(b.n)) };
}
// Gols, assistências, minutos e goleiros pela lista da ESPN, que nestas copas bate com os placares.
async function daLista(l, a, tem, limpos) {
  const N = nucleo(l, a), js = {}, nomes = Object.fromEntries([...(tem?.ga || []), ...(tem?.cs || [])].map(x => [x.i, x.n])), cs = (await pega(`${N}/types/0/leaders?limit=1000`)).categories, de = c => cs.find(z => z.name === c)?.leaders.filter(x => x.value > 0) || [];
  for (const [c, k] of [['goalsLeaders', 'g'], ['assistsLeaders', 'a']]) for (const x of de(c)) { const i = cod(x.athlete, 'athletes'); (js[i] ||= { i, t: cod(x.team, 'teams'), g: 0, a: 0 })[k] = x.value; }
  const le = async i => [nums(await pega(`${N}/types/0/athletes/${i}/statistics`)), nomes[i] || (await pega(`${N}/athletes/${i}`)).displayName];
  const ga = await lote(Object.values(js).filter(x => x.g + x.a > 1), async x => { const [s, n] = await le(x.i); return { i: x.i, n, t: x.t, j: s.appearances, min: s.minutes || 0, g: x.g, a: x.a }; });
  const gol = await lote(de('saves').filter(x => limpos[cod(x.team, 'teams')]).slice(0, 60), async x => { const i = cod(x.athlete, 'athletes'), [s, n] = await le(i); return { i, n, t: cod(x.team, 'teams'), v: s.cleanSheet || 0, x: s.appearances || 0, min: s.minutes || 0 }; });
  return { corte: corteDe(Math.max(0, ...[...ga, ...gol].map(x => x.min))), ga: ga.sort(porGa), cs: gol.filter(x => x.v).sort(porCs).map(({ min, ...x }) => x) };
}
const nucleo = (l, a) => `https://sports.core.api.espn.com/v2/sports/soccer/leagues/${l}/seasons/${a}`;
// Números dos times que entram nas estatísticas da copa. Gols e jogos sem sofrer gol saem dos placares.
async function osTimes(l, a, js, ts) {
  const { ids, fase } = alcance(l, js), meus = Object.values(TIMES).map(t => t.id).filter(i => js.some(j => j.h.id === i || j.a.id === i)), out = {};
  await lote([...new Set([...ids, ...meus])], async i => {
    const s = await pega(`${nucleo(l, a)}/types/1/teams/${i}/statistics`).then(nums).catch(e => { if (/fonte 404/.test(e.message)) return {}; throw e; }), x = Object.fromEntries(DA_FONTE.filter(k => s[k] != null).map(k => [k, +(+s[k]).toFixed(3)])), n = ts?.[i];
    const meu = js.filter(j => j.h.id === i || j.a.id === i).map(j => j.h.id === i ? [j.gh, j.ga] : [j.ga, j.gh]); if (n && n.appearances > (s.appearances || 0)) x.parcial = true;
    Object.assign(x, n, { jogos: meu.length, totalGoals: meu.reduce((r, m) => r + m[0], 0), goalsConceded: meu.reduce((r, m) => r + m[1], 0), cleanSheet: meu.filter(m => m[1] === 0).length }); for (const k of FURO[l] || []) delete x[k]; out[i] = x;
  });
  if (Object.values(out).some(x => x.parcial)) for (const x of Object.values(out)) delete x.bigChanceCreated; // total de poucos jogos não se compara com o de todos
  return { fase, times: out };
}
async function principal() {
  const arq = new URL('../app/numeros-copas.json', import.meta.url), h = new Date(), anoBr = new Date(+h + 17 * 864e5).getFullYear(), anoEn = h.getFullYear() - (h.getMonth() < 6); let tem = {}; try { tem = JSON.parse(readFileSync(arq, 'utf8')); } catch { /* 1ª vez */ }
  const grava = () => writeFileSync(arq, JSON.stringify(tem) + '\n'), dado = ({ em, n, ...x } = {}) => JSON.stringify(x);
  for (const [l, modo] of Object.entries(LIGAS)) try {
    const S = `https://site.api.espn.com/apis/site/v2/sports/soccer/${l}`, en = l.startsWith('eng.'), feitos = async a => (await Promise.all((en ? [a, a + 1] : [a]).map(y => pega(`${S}/scoreboard?dates=${y}&limit=300`)))).flatMap(x => x.events || []).filter(e => e.season.year === a && e.status.type.completed);
    let a = en ? anoEn : anoBr, evs = await feitos(a); if (!evs.length && !en) evs = await feitos(--a); if (!evs.length) { console.log(`${l}: sem jogos.`); continue; }
    evs = [...new Map(evs.map(e => [e.id, e])).values()]; const ult = Math.max(...evs.map(e => Date.parse(e.date))), velho = tem[l]?.ano === a ? tem[l] : null;
    if (velho?.times && velho.n === evs.length && velho.em > ult + 1728e5) { console.log(`${l}: nada novo.`); continue; } // a fonte corrige fichas até uns 2 dias depois do jogo
    const lado = (e, x) => e.competitions[0].competitors.find(c => c.homeAway === x), js = evs.map(e => ({ f: e.season.slug, h: { id: lado(e, 'home').team.id }, a: { id: lado(e, 'away').team.id }, gh: +lado(e, 'home').score, ga: +lado(e, 'away').score }));
    const limpos = {}; for (const j of js) { if (j.ga === 0) limpos[j.h.id] = 1; if (j.gh === 0) limpos[j.a.id] = 1; }
    const { ts, ...r } = modo ? soma(await lote(evs, async e => ficha(e, await pega(`${S}/summary?event=${e.id}`))), modo === 'inteira') : {}; if (modo !== 'inteira') Object.assign(r, await daLista(l, a, velho, limpos)); Object.assign(r, await osTimes(l, a, js, ts));
    const novo = { em: Date.now(), ano: a, n: evs.length, ...r }, igual = velho && dado(velho) === dado(novo) && velho.n === novo.n;
    if (igual && Date.now() < ult + 1728e5) { console.log(`${l}: nada mudou na fonte.`); continue; }
    tem[l] = novo; grava(); console.log(`${l}: ${evs.length} jogos de ${a}, ${Object.keys(r.times).length} times, ${r.ga.length} com 2 gols ou assistências, ${r.cs.length} goleiros.`);
  } catch (e) { console.error(`${l}: nada foi gravado.`, e.message); process.exitCode = 1; }
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) await principal();
