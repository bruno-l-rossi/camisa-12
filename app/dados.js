// Busca e organiza os dados da ESPN. Nenhuma chave, nenhum dado pessoal.
import { RODADAS, TEMPORADA } from './rodadas.js';
import { NOMES, nome } from './nomes.js';
const SITE = 'https://site.api.espn.com/apis/site/v2/sports/soccer';
const CORE = 'https://sports.core.api.espn.com/v2/sports/soccer/leagues/eng.1';
export const CHE = '363';
export { nome };
export const nomeId = id => NOMES[id] || '';
export const TIMES = () => Object.keys(NOMES);

const mem = new Map();
async function json(url) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 15000);
  try { const r = await fetch(url, { signal: c.signal }); if (!r.ok) throw new Error('HTTP ' + r.status); return await r.json(); }
  finally { clearTimeout(t); }
}
// Guarda em memória por `seg` segundos e junta pedidos repetidos.
export function pega(url, seg = 15) {
  const h = mem.get(url);
  if (h && Date.now() - h.t < seg * 1000) return h.p;
  const p = json(url); mem.set(url, { t: Date.now(), p });
  p.catch(() => { if (mem.get(url)?.p === p) mem.delete(url); });
  return p;
}
const le = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const grava = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sem espaço: segue sem cache */ } };

// Jogos silenciados: nada deles entra em placar, tabela, sequência ou aviso.
const mudos = new Set(le('pc:mudos') || []);
export const mudo = i => mudos.has(String(i));
export const listaMudos = () => [...mudos];
export function silencia(i, sim) { mudos[sim ? 'add' : 'delete'](String(i)); grava('pc:mudos', [...mudos]); }

const agora = new Date();
export const ano = agora.getMonth() >= 6 ? agora.getFullYear() : agora.getFullYear() - 1;
const MESES = [8,9,10,11,12,1,2,3,4,5].map(m => `${m >= 8 ? ano : ano + 1}${String(m).padStart(2, '0')}`);
const K = 'pc:jogos:' + ano;
let jogos = new Map(Object.entries(le(K)?.j || {})), cheioEm = le(K)?.t || 0;
export let atualizado = 0;

const pens = cs => { const p = ['home', 'away'].map(l => cs.find(x => x.homeAway === l)?.shootoutScore); return p.every(x => x != null) ? p.join('-') : ''; };
const PARADO = /POSTPONED|CANCELED|ABANDONED|SUSPENDED/;
function compacta(e) {
  const c = e.competitions[0], s = c.status || e.status, l = x => c.competitors.find(y => y.homeAway === x);
  const h = l('home'), a = l('away'), ts = x => ({ id: x.team.id, n: nome(x.team) });
  const g = x => { const v = x.score && typeof x.score === 'object' ? x.score.displayValue : x.score; return v == null || v === '' ? null : +v; };
  return { id: e.id, d: e.date, h: ts(h), a: ts(a), gh: g(h), ga: g(a), s: s.type.state, ok: !!s.type.completed, st: s.type.name, r: s.displayClock || '', tv: (e.timeValid ?? c.timeValid) !== false, lg: e.league?.name || '', pen: pens(c.competitors) };
}
export const parado = j => PARADO.test(j.st);
export const semJogo = st => /POSTPONED|CANCELED/.test(st);
export const rotulo = st => /POSTPONED/.test(st) ? 'Adiado' : /CANCELED/.test(st) ? 'Cancelado' : 'Interrompido';
const guarda = evs => { for (const e of evs || []) { const j = compacta(e); jogos.set(j.id, j); } };
const salva = () => grava(K, { t: cheioEm, j: Object.fromEntries(jogos) });

// Temporada inteira: 1 vez a cada 12 h. Fora disso, só os meses em volta de hoje.
export async function carregaJogos() {
  const hoje = new Date(), chave = x => `${x.getFullYear()}${String(x.getMonth() + 1).padStart(2, '0')}`;
  const tudo = !jogos.size || Date.now() - cheioEm > 432e5;
  const perto = [-6, 0, 6].map(d => chave(new Date(+hoje + d * 864e5)));
  const lista = tudo ? MESES : MESES.filter(m => perto.includes(m));
  const r = await Promise.allSettled(lista.map(m => pega(`${SITE}/eng.1/scoreboard?dates=${m}&limit=200`, 60)));
  const bons = r.filter(x => x.status === 'fulfilled'); bons.forEach(x => guarda(x.value.events));
  if (lista.length && !bons.length) throw new Error('sem dados');
  if (tudo && bons.length === lista.length) cheioEm = Date.now();
  atualizado = Date.now(); salva();
}
const diaUS = d => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date(d)).replace(/-/g, '');
export const quente = j => !parado(j) && !j.ok && (j.s === 'in' || (Date.now() > Date.parse(j.d) - 3e5 && Date.now() < Date.parse(j.d) + 144e5));
export async function aoVivo() {
  const dias = [...new Set([...jogos.values()].filter(quente).map(j => diaUS(j.d)))];
  if (!dias.length) return false;
  (await Promise.all(dias.map(d => pega(`${SITE}/eng.1/scoreboard?dates=${d}`, 10)))).forEach(x => guarda(x.events));
  atualizado = Date.now(); salva(); return true;
}
export const todos = () => [...jogos.values()].sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : a.h.n.localeCompare(b.h.n));

// Rodada oficial pelo par mandante-visitante. Em outra temporada, usa a ordem dos jogos de cada time.
export function rodadas() {
  const out = {}, n = {};
  for (const j of todos()) {
    const i = Math.max(n[j.h.id] = (n[j.h.id] || 0) + 1, n[j.a.id] = (n[j.a.id] || 0) + 1);
    const r = (ano === TEMPORADA && RODADAS[`${j.h.id}-${j.a.id}`]) || i; (out[r] ||= []).push(j);
  }
  return out;
}
export function rodadaAtual(rs) {
  const ks = Object.keys(rs).map(Number).sort((a, b) => a - b), h = Date.now();
  // Primeira rodada que ainda não acabou há mais de 12 h. Jogo remarcado pra longe do resto não conta.
  const fim = v => { const t = v.map(j => Date.parse(j.d)).sort((a, b) => a - b), meio = t[t.length >> 1]; return Math.max(...t.filter(x => Math.abs(x - meio) < 4 * 864e5)); };
  return ks.find(k => fim(rs[k]) + 432e5 > h) || ks.at(-1);
}

export async function doChelsea() {
  const [a, b] = await Promise.all([pega(`${SITE}/all/teams/363/schedule?fixture=true`, 300), pega(`${SITE}/all/teams/363/schedule`, 300)]);
  const m = new Map(); for (const e of [...(b.events || []), ...(a.events || [])]) { const j = compacta(e); if (!/friendly/i.test(j.lg)) m.set(j.id, jogos.get(j.id) ? { ...jogos.get(j.id), lg: j.lg } : j); }
  for (const j of jogos.values()) if ((j.h.id === CHE || j.a.id === CHE) && !m.has(j.id)) m.set(j.id, { ...j, lg: 'English Premier League' });
  // Copa não vem no placar da liga: jogo quente de copa, ou decidido nos pênaltis, é completado pelo resumo da partida.
  await Promise.allSettled([...m.values()].filter(j => !jogos.has(j.id) && (quente(j) || (/PEN/.test(j.st) && !j.pen))).map(async j => {
    const c = (await resumo(j.id, quente(j) ? 12 : 86400)).header.competitions[0], g = l => c.competitors.find(x => x.homeAway === l)?.score;
    m.set(j.id, { ...j, gh: +(g('home') ?? 0), ga: +(g('away') ?? 0), s: c.status.type.state, ok: !!c.status.type.completed, st: c.status.type.name, r: c.status.displayClock || '', pen: pens(c.competitors) });
  }));
  return [...m.values()].sort((x, y) => x.d < y.d ? -1 : 1);
}
// Jogo de copa silenciado: a fase seguinte na agenda entregaria quem passou.
export const semPista = xs => { const ms = xs.filter(j => mudo(j.id) && !semJogo(j.st) && !jogos.has(j.id) && Date.parse(j.d) < Date.now()); return xs.filter(j => !ms.some(m => m.lg === j.lg && j.d > m.d)); };
// Escalação oficial, com a linha e o lado de cada titular. Sem resposta em 3 s, ou fora da Premier League, devolve null e vale a da ESPN.
const PL = 'https://sdp-prem-prod.premier-league-prod.pulselive.com/api', PLT = { 359:3,382:43,331:36,364:14,362:7,357:2,337:94,306:88,361:4,363:8,367:6,349:91,393:17,368:11,366:56,388:9,370:54,373:40,384:31,360:1 };
const ate3s = f => Promise.race([f().catch(() => null), new Promise(f => setTimeout(f, 3000, null))]);
async function partida(h, a, data) {
  const r = RODADAS[`${h}-${a}`]; if (!r || Math.abs(Date.parse(data) - Date.UTC(TEMPORADA + 1, 0, 1)) > 200 * 864e5) return null;
  return (await pega(`${PL}/v1/competitions/8/seasons/${TEMPORADA}/matchweeks/${r}/matches?_limit=20`, 3600)).data.find(x => +x.homeTeam.id === PLT[h] && +x.awayTeam.id === PLT[a]);
}
export const escalaOficial = (h, a, data) => ate3s(async () => {
  const m = await partida(h, a, data); if (!m) return null; const e = await pega(`${PL}/v3/matches/${m.matchId}/lineups`, 60); return { [h]: e.home_team, [a]: e.away_team };
});
// Linha do tempo oficial, com o time no código da ESPN. É de onde vem o gol anulado pelo árbitro.
export const linhaOficial = (h, a, data, vivo) => ate3s(async () => {
  const m = await partida(h, a, data); if (!m) return null; const de = { [PLT[h]]: h, [PLT[a]]: a };
  return (await pega(`${PL}/v1/matches/${m.matchId}/timeline`, vivo ? 12 : 3600)).map(e => ({ ...e, time: de[e.teamId] }));
});
// Gols esperados dos 2 times, num pedido só. Sem o dado, ou zerado (amistoso), devolve null e a linha não aparece.
export async function xg(liga, id, casa) {
  if (!/^[a-z0-9._-]+$/i.test(liga || '')) return null; const u = `https://sports.core.api.espn.com/v2/sports/soccer/leagues/${liga}/events/${id}/competitions/${id}/competitors/${casa}/statistics`;
  const busca = async () => { const s = Object.fromEntries((await pega(u, 30)).splits.categories.flatMap(c => c.stats).map(x => [x.name, x.value])), v = [s.expectedGoals, s.expectedGoalsConceded]; return v.every(Number.isFinite) && v[0] + v[1] > 0 ? v : null; };
  return Promise.race([busca().catch(() => null), new Promise(f => setTimeout(f, 3000, null))]);
}
export const resumo = (id, seg = 12) => pega(`${SITE}/all/summary?event=${encodeURIComponent(id)}`, seg);

export async function classificacao() {
  const of = await oficial(); if (!escondidos().length) return of;
  // Com jogo silenciado, refaz a tabela sem ele. Mantém punição de pontos, se houver.
  const t = vazia(); for (const j of feitos()) { soma(t[j.h.id], j.gh, j.ga); soma(t[j.a.id], j.ga, j.gh); }
  for (const o of of) if (t[o.id]) t[o.id].pt += o.pt - (3 * o.v + o.e);
  return ordena(Object.values(t));
}
// Posição e pontos de todos os times ao fim de cada rodada, somando os resultados já conhecidos.
export function posicoes() {
  const rs = rodadas(), t = vazia(), out = [];
  for (const r of Object.keys(rs).map(Number).sort((a, b) => a - b)) {
    const v = rs[r].filter(j => j.ok && j.gh != null && !parado(j) && !mudo(j.id)); if (!v.length) break;
    for (const j of v) { soma(t[j.h.id], j.gh, j.ga); soma(t[j.a.id], j.ga, j.gh); }
    out.push({ r, meia: v.length < rs[r].length, t: Object.fromEntries(ordena(Object.values(t)).map(x => [x.id, { pos: x.pos, pt: x.pt }])) });
  }
  return out;
}
async function oficial() {
  const j = await pega('https://site.api.espn.com/apis/v2/sports/soccer/eng.1/standings', 60);
  return j.children[0].standings.entries.map(e => { const s = Object.fromEntries(e.stats.map(x => [x.name, x.value]));
    return { id: e.team.id, n: nome(e.team), pos: s.rank, j: s.gamesPlayed, v: s.wins, e: s.ties, d: s.losses, gp: s.pointsFor, gc: s.pointsAgainst, sg: s.pointDifferential, pt: s.points }; }).sort((a, b) => a.pos - b.pos);
}
const feitos = () => todos().filter(j => j.ok && j.gh != null && !parado(j) && !mudo(j.id));
// Jogos silenciados da liga que já começaram, ou seja, que dariam spoiler na tabela.
export const escondidos = () => todos().filter(j => mudo(j.id) && !semJogo(j.st) && (j.s !== 'pre' || Date.parse(j.d) < Date.now()));
const zera = (id, n) => ({ id, n, j: 0, v: 0, e: 0, d: 0, gp: 0, gc: 0, pt: 0 });
const soma = (x, p, c) => { x.j++; x.gp += p; x.gc += c; if (p > c) { x.v++; x.pt += 3; } else if (p === c) { x.e++; x.pt++; } else x.d++; };
const ordena = xs => xs.map(x => ({ ...x, sg: x.gp - x.gc })).sort((a, b) => b.pt - a.pt || b.sg - a.sg || b.gp - a.gp || a.n.localeCompare(b.n)).map((x, i) => ({ ...x, pos: i + 1 }));
const vazia = () => { const t = {}; for (const j of todos()) for (const x of [j.h, j.a]) t[x.id] ||= zera(x.id, x.n); return t; };
// Tabela só com jogos em casa ('h') ou fora ('a'), somada a partir dos resultados.
export function parcial(lado) {
  const t = vazia(); for (const j of feitos()) soma(t[j[lado].id], ...(lado === 'h' ? [j.gh, j.ga] : [j.ga, j.gh]));
  return ordena(Object.values(t));
}
export const doTime = (id, lado) => feitos().filter(j => lado ? j[lado].id === id : j.h.id === id || j.a.id === id).map(j => { const c = j.h.id === id, p = c ? j.gh : j.ga, q = c ? j.ga : j.gh; return { j, p, q, r: p > q ? 'V' : p === q ? 'E' : 'D' }; });

const id = (ref, tipo) => ref?.$ref?.match(new RegExp(`/${tipo}/(\\d+)`))?.[1];
const nomesJ = le('pc:nomes') || {};
async function nomeJog(i) { if (!nomesJ[i]) { nomesJ[i] = (await pega(`${CORE}/seasons/${ano}/athletes/${i}`, 86400)).displayName; grava('pc:nomes', nomesJ); } return nomesJ[i]; }
async function lote(xs, f, n = 6) { const out = Array(xs.length); let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < xs.length) { const k = i++; try { out[k] = await f(xs[k]); } catch { out[k] = null; } } })); return out; }
const lideres = () => pega(`${CORE}/seasons/${ano}/types/1/leaders?limit=50`, 600);

// Mesma conta nas 2 fontes: usa a Premier League, que soma o jogo antes. Finalizações e passes certos contam diferente lá, então ficam na ESPN.
const OFI = { goalsLeaders: ['goals', 'goals'], assistsLeaders: ['goal_assists', 'goalAssists'], shotsOnTarget: ['shots_on_target_inc_goals', 'shotsOnTargetIncGoals'], saves: ['saves_made', 'savesMade'], foulsSuffered: ['total_fouls_won', 'totalFoulsWon'], foulsCommitted: ['total_fouls_conceded', 'totalFoulsConceded'], yellowCards: ['yellow_cards', 'yellowCards'], redCards: ['total_red_cards', 'totalRedCards'] };
const lista = (o, n) => pega(`${PL}/v3/competitions/8/seasons/${TEMPORADA}/players/stats/leaderboard?_sort=${o}:desc&_limit=${n}`, 60).then(x => x.data);
export async function ranking(cat) {
  if (OFI[cat]) try {
    const [o, k] = OFI[cat], v = (await lista(o, 40)).map(({ playerMetadata: p, stats: s }) => ({ n: p.name, t: DO[p.currentTeam?.id], v: s[k] || 0, x: ['goals', 'goal_assists'].includes(o) ? s.appearances || 0 : 0 })).filter(x => x.t && x.v > 0);
    if (v.length >= 5) return v.slice(0, 20);
  } catch (e) { console.warn('ranking oficial', e.message); }
  const ls = (await lideres()).categories.find(c => c.name === cat)?.leaders.filter(x => x.value > 0).slice(0, 20) || [];
  const r = await lote(ls, async x => ({ n: await nomeJog(id(x.athlete, 'athletes')), t: id(x.team, 'teams'), v: x.value, x: +(x.displayValue.match(/Matches: (\d+)/)?.[1] || 0) }));
  if (ls.length && !r.some(Boolean)) throw new Error('sem dados');
  return r.filter(Boolean);
}
const numeros = async u => { const o = {}; for (const c of (await pega(u, 1800)).splits.categories) for (const s of c.stats) o[s.name] = s.value ?? parseFloat(s.displayValue); return o; };
// A fonte não tem ranking de clean sheets: soma pela ficha de cada goleiro que já fez defesa na temporada.
export async function goleiros() {
  const ls = (await lideres()).categories.find(c => c.name === 'saves').leaders.filter(x => x.value > 0);
  const r = await lote(ls, async x => { const i = id(x.athlete, 'athletes'), s = await numeros(`${CORE}/seasons/${ano}/types/1/athletes/${i}/statistics`); return { n: await nomeJog(i), t: id(x.team, 'teams'), v: s.cleanSheet || 0, x: s.appearances || 0 }; });
  if (!r.some(Boolean)) throw new Error('sem dados');
  return r.filter(x => x && x.v > 0).sort((a, b) => b.v - a.v || a.x - b.x);
}
export async function numerosTimes() {
  const ts = (await classificacao()).map(t => t.id), r = await lote(ts, async i => ({ id: i, s: await numeros(`${CORE}/seasons/${ano}/types/1/teams/${i}/statistics`) }));
  if (!r.some(Boolean)) throw new Error('sem dados');
  return r.filter(Boolean);
}
// Rankings de jogadores. Vêm prontos da Premier League; chances perdidas só existe no arquivo do site, que também serve de reserva.
const ORD = { ga: ['goals', 'goal_assists'], de: ['tackles_won'], it: ['interceptions'], dg: ['duels_won'] }, DO = Object.fromEntries(Object.entries(PLT).map(([e, p]) => [p, e]));
export async function jogadores(cat) {
  if (ORD[cat]) try {
    const v = (await Promise.all(ORD[cat].map(o => lista(o, ORD[cat].length > 1 ? 100 : 40)))).flat();
    const js = Object.values(Object.fromEntries(v.map(x => [x.playerMetadata.id, x]))).map(({ playerMetadata: p, stats: s }) => ({ n: p.name, t: DO[p.currentTeam?.id], p: p.position?.[0], min: s.timePlayed || 0, j: s.appearances || 0, g: s.goals || 0, a: s.goalAssists || 0, de: s.tacklesWon || 0, dt: s.totalTackles || 0, it: s.interceptions || 0, dg: s.duelsWon || 0, du: s.duels || 0 }));
    if (js.filter(x => x.t && x.min).length >= 20) return { js };
  } catch (e) { console.warn('ranking oficial', e.message); }
  return pega('/numeros.json', 600);
}
