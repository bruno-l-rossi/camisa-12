// Busca e organiza os dados da ESPN. Nenhuma chave, nenhum dado pessoal.
import { RODADAS, TEMPORADA } from './rodadas.js';
import { RODADAS_BR, ANO_BR } from './rodadas-br.js';
import { TIMES as ELENCO, LIGAS } from './times.js';
import { NOMES, nome } from './nomes.js';
const SITE = 'https://site.api.espn.com/apis/site/v2/sports/soccer';
const CORE = 'https://sports.core.api.espn.com/v2/sports/soccer/leagues/eng.1';
export let time = ELENCO.che, eu = time.id; // o time da vez e o código dele na ESPN
export { nome };
const vistos = {}; // nome dos times que já apareceram em algum jogo
export const nomeId = id => NOMES[id] || vistos[id] || '';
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
// No Brasil a temporada é o ano do calendário. Da metade de dezembro em diante já vale a seguinte.
const anoBr = new Date(+agora + 17 * 864e5).getFullYear();
export const temporada = l => l === 'eng.1' ? ano : anoBr;
const mm = (a, ms) => ms.map(m => `${a}${String(m).padStart(2, '0')}`);
const MESES = { 'eng.1': [...mm(ano, [8,9,10,11,12]), ...mm(ano + 1, [1,2,3,4,5])], 'bra.camp.paulista': mm(anoBr, [1,2,3,4]), 'bra.1': mm(anoBr, [1,2,3,4,5,6,7,8,9,10,11,12]) };
// Um armário por campeonato, com cópia no celular. Trocar de time não mistura nem apaga nada.
const armarios = {}, K = l => l === 'eng.1' ? 'pc:jogos:' + ano : `pc:jogos:${l}:${anoBr}`;
const arm = l => armarios[l] ||= (c => ({ jogos: new Map(Object.entries(c?.j || {}).map(([i, j]) => { for (const t of [j.h, j.a]) vistos[t.id] ||= t.n; return [i, { ...j, l, lg: LIGAS[l] }]; })), cheio: c?.t || 0 }))(le(K(l)));
export let atualizado = 0;

const pens = cs => { const p = ['home', 'away'].map(l => cs.find(x => x.homeAway === l)?.shootoutScore); return p.every(x => x != null) ? p.join('-') : ''; };
const PARADO = /POSTPONED|CANCELED|ABANDONED|SUSPENDED/;
function compacta(e) {
  const c = e.competitions[0], s = c.status || e.status, l = x => c.competitors.find(y => y.homeAway === x);
  const h = l('home'), a = l('away'), ts = x => ({ id: x.team.id, n: vistos[x.team.id] = nome(x.team) });
  const g = x => { const v = x.score && typeof x.score === 'object' ? x.score.displayValue : x.score; return v == null || v === '' ? null : +v; };
  return { id: e.id, d: e.date, h: ts(h), a: ts(a), gh: g(h), ga: g(a), s: s.type.state, ok: !!s.type.completed, st: s.type.name, r: s.displayClock || '', tv: (e.timeValid ?? c.timeValid) !== false, lg: e.league?.name || '', pen: pens(c.competitors) };
}
export const parado = j => PARADO.test(j.st);
export const semJogo = st => /POSTPONED|CANCELED/.test(st);
export const rotulo = st => /POSTPONED/.test(st) ? 'Adiado' : /CANCELED/.test(st) ? 'Cancelado' : 'Interrompido';
const fase = e => e.season?.slug || '';
const guarda = (l, evs) => { for (const e of evs || []) { const j = compacta(e); arm(l).jogos.set(j.id, { ...j, l, lg: LIGAS[l], ...(l !== 'eng.1' && { f: fase(e) }) }); } };
const salva = l => grava(K(l), { t: arm(l).cheio, j: Object.fromEntries(arm(l).jogos) });
export function escolheTime(k) { time = ELENCO[k] || ELENCO.che; eu = time.id; }

// Temporada inteira: 1 vez a cada 12 h. Fora disso, só os meses em volta de hoje.
export async function carregaJogos() {
  const hoje = new Date(), chave = x => `${x.getFullYear()}${String(x.getMonth() + 1).padStart(2, '0')}`, perto = [-6, 0, 6].map(d => chave(new Date(+hoje + d * 864e5)));
  const ok = await Promise.all(time.ligas.map(async l => {
    const a = arm(l), tudo = !a.jogos.size || Date.now() - a.cheio > 432e5, lista = tudo ? MESES[l] : MESES[l].filter(m => perto.includes(m));
    const r = await Promise.allSettled(lista.map(m => pega(`${SITE}/${l}/scoreboard?dates=${m}&limit=200`, 60)));
    const bons = r.filter(x => x.status === 'fulfilled'); bons.forEach(x => guarda(l, x.value.events));
    if (lista.length && !bons.length) return false;
    if (tudo && bons.length === lista.length) a.cheio = Date.now();
    salva(l); return true;
  }));
  if (ok.includes(false)) throw new Error('sem dados');
  atualizado = Date.now();
}
const diaUS = d => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date(d)).replace(/-/g, '');
export const quente = j => !parado(j) && !j.ok && (j.s === 'in' || (Date.now() > Date.parse(j.d) - 3e5 && Date.now() < Date.parse(j.d) + 144e5));
export async function aoVivo() {
  const ps = time.ligas.flatMap(l => [...new Set([...arm(l).jogos.values()].filter(quente).map(j => diaUS(j.d)))].map(d => [l, d]));
  if (!ps.length) return false;
  await Promise.all(ps.map(async ([l, d]) => { guarda(l, (await pega(`${SITE}/${l}/scoreboard?dates=${d}`, 10)).events); salva(l); }));
  atualizado = Date.now(); return true;
}
const ordem = v => v.sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : a.h.n.localeCompare(b.h.n));
export const todos = (l = null) => ordem((l ? [l] : time.ligas).flatMap(x => [...arm(x).jogos.values()]));
const meu = j => j.h.id === eu || j.a.id === eu;
// Campeonato da aba da rodada: o do próximo jogo do time, ou o do último, se não há próximo.
export function liga() { const v = todos().filter(j => meu(j) && !parado(j)); return (v.find(j => !j.ok) || v.at(-1))?.l || time.ligas[0]; }

// Rodada oficial pelo par mandante-visitante. Em outra temporada, usa a ordem dos jogos de cada time.
// Mata-mata do Paulista entra depois da última rodada, com o nome da fase.
const MATA = { quarterfinals: [101, 'Quartas'], semifinals: [102, 'Semifinal'], finals: [103, 'Final'], final: [103, 'Final'] };
export const nomeRodada = r => Object.values(MATA).find(x => x[0] === +r)?.[1] || `${r}ª rodada`;
// Mata-mata silenciado: o jogo da fase seguinte com um dos 2 times entregaria quem passou.
const nf = j => MATA[j.f]?.[0] || 0, escondido = j => mudo(j.id) && !semJogo(j.st) && Date.parse(j.d) < Date.now();
const entrega = (m, j) => m.l === j.l && nf(j) > nf(m) && [j.h.id, j.a.id].some(i => i === m.h.id || i === m.a.id);
export function rodadas(l = liga()) {
  const out = {}, n = {}, fixa = l === 'eng.1' ? ano === TEMPORADA && RODADAS : temporada(l) === ANO_BR && RODADAS_BR[l];
  const js = todos(l), ms = js.filter(j => nf(j) && escondido(j));
  for (const j of js) {
    if (ms.some(m => entrega(m, j))) continue;
    if (MATA[j.f]) { (out[MATA[j.f][0]] ||= []).push(j); continue; }
    const i = Math.max(n[j.h.id] = (n[j.h.id] || 0) + 1, n[j.a.id] = (n[j.a.id] || 0) + 1);
    const r = (fixa && fixa[`${j.h.id}-${j.a.id}`]) || i; (out[r] ||= []).push(j);
  }
  return out;
}
export function rodadaAtual(rs) {
  const ks = Object.keys(rs).map(Number).sort((a, b) => a - b), h = Date.now();
  // Primeira rodada que ainda não acabou há mais de 12 h. Jogo remarcado pra longe do resto não conta.
  const fim = v => { const t = v.map(j => Date.parse(j.d)).sort((a, b) => a - b), meio = t[t.length >> 1]; return Math.max(...t.filter(x => Math.abs(x - meio) < 4 * 864e5)); };
  return ks.find(k => fim(rs[k]) + 432e5 > h) || ks.at(-1);
}

// Agenda e resultados do time em todos os campeonatos, em ordem de data.
export async function agenda() {
  const base = `${SITE}/all/teams/${eu}/schedule`, quem = eu, ligas = time.ligas, mes = agora.getMonth(), y = agora.getFullYear();
  // A fonte devolve 1 temporada por vez. No começo do ano, os últimos resultados ainda são do ano anterior.
  const antes = time.completo ? [base] : (mes < 4 ? [y - 1, y] : [y]).map(a => `${base}?season=${a}`);
  const [a, ...b] = await Promise.all([pega(`${base}?fixture=true`, 300), ...antes.map(u => pega(u, 300))]);
  const m = new Map(); for (const e of [...b.flatMap(x => x.events || []), ...(a.events || [])]) { const j = compacta(e), v = ligas.map(l => arm(l).jogos.get(j.id)).find(Boolean); if (!/friendly/i.test(j.lg)) m.set(j.id, v ? { ...v, lg: j.lg } : j); }
  for (const l of ligas) for (const j of arm(l).jogos.values()) if ((j.h.id === quem || j.a.id === quem) && !m.has(j.id)) m.set(j.id, j);
  // Copa não vem no placar da liga: jogo quente de copa, ou decidido nos pênaltis, é completado pelo resumo da partida.
  await Promise.allSettled([...m.values()].filter(j => !j.l && (quente(j) || (/PEN/.test(j.st) && !j.pen))).map(async j => {
    const c = (await resumo(j.id, quente(j) ? 12 : 86400)).header.competitions[0], g = l => c.competitors.find(x => x.homeAway === l)?.score;
    m.set(j.id, { ...j, gh: +(g('home') ?? 0), ga: +(g('away') ?? 0), s: c.status.type.state, ok: !!c.status.type.completed, st: c.status.type.name, r: c.status.displayClock || '', pen: pens(c.competitors) });
  }));
  return [...m.values()].sort((x, y) => x.d < y.d ? -1 : 1);
}
// Jogo de copa ou mata-mata silenciado: a fase seguinte na agenda entregaria quem passou.
export const semPista = xs => { const ms = xs.filter(j => (!j.l || nf(j)) && escondido(j)); return xs.filter(j => !ms.some(m => m.l ? entrega(m, j) : m.lg === j.lg && j.d > m.d)); };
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
// Cartão de posição dos times brasileiros: o campeonato da vez, se já começou, ou o último que o time terminou.
export async function posicaoBr() {
  const l0 = liga(), v = [[l0, anoBr], ...time.ligas.filter(l => l !== l0).map(l => [l, anoBr]), ...[...time.ligas].reverse().map(l => [l, anoBr - 1])], quem = eu;
  for (const [l, a] of v) {
    if (a === anoBr && escondidos(l).length) return null; // a posição entregaria o jogo silenciado
    let t; try { t = (await pega(`https://site.api.espn.com/apis/v2/sports/soccer/${l}/standings?season=${a}`, 60)).children.flatMap(c => c.standings.entries).find(e => e.team.id === quem); } catch { continue; }
    const s = Object.fromEntries((t?.stats || []).map(x => [x.name, x.value]));
    if (s.gamesPlayed > 0) return { pos: s.rank, pt: s.points, j: s.gamesPlayed, l, ano: a, fim: a < anoBr || !todos(l).some(j => !j.ok && !MATA[j.f]) };
  }
  return null;
}
async function oficial() {
  const j = await pega('https://site.api.espn.com/apis/v2/sports/soccer/eng.1/standings', 60);
  return j.children[0].standings.entries.map(e => { const s = Object.fromEntries(e.stats.map(x => [x.name, x.value]));
    return { id: e.team.id, n: nome(e.team), pos: s.rank, j: s.gamesPlayed, v: s.wins, e: s.ties, d: s.losses, gp: s.pointsFor, gc: s.pointsAgainst, sg: s.pointDifferential, pt: s.points }; }).sort((a, b) => a.pos - b.pos);
}
const feitos = () => todos().filter(j => j.ok && j.gh != null && !parado(j) && !mudo(j.id));
// Jogos silenciados da liga que já começaram, ou seja, que dariam spoiler na tabela.
export const escondidos = (l = null) => todos(l).filter(j => mudo(j.id) && !semJogo(j.st) && (j.s !== 'pre' || Date.parse(j.d) < Date.now()));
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
