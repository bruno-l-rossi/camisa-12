// Busca e organiza os dados da ESPN. Nenhuma chave, nenhum dado pessoal.
import { RODADAS, TEMPORADA } from './rodadas.js';
import { RODADAS_BR } from './rodadas-br.js';
import { TIMES as ELENCO, LIGAS } from './times.js';
import { CHAVES } from './chaves.js';
import * as M from './chave.js';
import { NOMES, nome } from './nomes.js';
const SITE = 'https://site.api.espn.com/apis/site/v2/sports/soccer';
export let time = ELENCO.che, eu = time.id; // o time da vez e o código dele na ESPN
export { nome };
const vistos = {}; // nome dos times que já apareceram em algum jogo
export const nomeId = id => NOMES[id] || vistos[id] || '';
export const TIMES = () => Object.keys(NOMES);

// Espera até a próxima busca: 15 s com bola rolando, 1 min fora disso. Se a fonte falha, espera cada vez mais, porque ela bloqueia quem insiste: até 1 min com bola rolando e até 5 min fora disso.
export const espera = (quedas, vivo) => quedas ? [15e3, 3e4, 6e4, 12e4, 3e5][Math.min(quedas, vivo ? 3 : 5) - 1] : vivo ? 15e3 : 6e4;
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
// Campeonato é a liga da ESPN ('bra.1'). O do ano passado leva o ano junto ('bra.1@2026').
export const base = l => l.split('@')[0];
export const temporada = l => +l.split('@')[1] || (l.startsWith('eng.') ? ano : anoBr);
const nucleo = l => `https://sports.core.api.espn.com/v2/sports/soccer/leagues/${base(l)}/seasons/${temporada(l)}`;
const mm = (a, ms) => ms.map(m => `${a}${String(m).padStart(2, '0')}`);
const copa = l => !['eng.1', 'bra.1', 'bra.camp.paulista'].includes(base(l));
const meses = l => ({ 'eng.1': [...mm(ano, [8,9,10,11,12]), ...mm(ano + 1, [1,2,3,4,5])], 'bra.camp.paulista': mm(temporada(l), [1,2,3,4]), 'bra.1': mm(temporada(l), [1,2,3,4,5,6,7,8,9,10,11,12]) })[l.startsWith('eng.') ? 'eng.1' : copa(l) ? 'bra.1' : base(l)];
// Um armário por campeonato, com cópia no celular. Trocar de time não mistura nem apaga nada.
const armarios = {}, K = l => l === 'eng.1' ? 'pc:jogos:' + ano : `pc:jogos:${base(l)}:${temporada(l)}`;
const arm = l => armarios[l] ||= (c => ({ jogos: new Map(Object.entries(c?.j || {}).map(([i, j]) => { for (const t of [j.h, j.a]) vistos[t.id] ||= t.n; return [i, { ...j, l, lg: LIGAS[base(l)] }]; })), cheio: c?.t || 0 }))(le(K(l)));
export let atualizado = 0;

const pens = cs => { const p = ['home', 'away'].map(l => cs.find(x => x.homeAway === l)?.shootoutScore); return p.every(x => x != null) ? p.join('-') : ''; };
const PARADO = /POSTPONED|CANCELED|ABANDONED|SUSPENDED/;
function compacta(e) {
  const c = e.competitions[0], s = c.status || e.status, l = x => c.competitors.find(y => y.homeAway === x);
  const h = l('home'), a = l('away'), ts = x => ({ id: x.team.id, n: vistos[x.team.id] = nome(x.team), ...(x.team.abbreviation && { s: x.team.abbreviation }) });
  // Mata-mata: quantos jogos tem o confronto e quem passou, quando a fonte diz.
  const sr = c.series, pas = s.type.completed && (c.competitors.find(x => x.advance === true)?.id || (sr?.completed && sr.competitors?.find(x => x.winner)?.id));
  const g = x => { const v = x.score && typeof x.score === 'object' ? x.score.displayValue : x.score; return v == null || v === '' ? null : +v; };
  return { id: e.id, d: e.date, h: ts(h), a: ts(a), gh: g(h), ga: g(a), s: s.type.state, ok: !!s.type.completed, st: s.type.name, r: s.displayClock || '', tv: (e.timeValid ?? c.timeValid) !== false, lg: e.league?.name || '', pen: pens(c.competitors), ...(sr?.totalCompetitions > 1 && { nj: sr.totalCompetitions }), ...(pas && { pas }), ...(/^(group stage|league phase)$/i.test(e.seasonType?.name || '') && { gr: 1 }) };
}
export const parado = j => PARADO.test(j.st);
export const semJogo = st => /POSTPONED|CANCELED/.test(st);
export const rotulo = st => /POSTPONED/.test(st) ? 'Adiado' : /CANCELED/.test(st) ? 'Cancelado' : 'Interrompido';
const fase = e => e.season?.slug || '';
const guarda = (l, evs) => { for (const e of evs || []) { if (copa(l) && e.season?.year !== temporada(l)) continue; const j = compacta(e); arm(l).jogos.set(j.id, { ...j, l, lg: LIGAS[base(l)], ...(l !== 'eng.1' && { f: fase(e) }) }); } };
const salva = l => grava(K(l), { t: arm(l).cheio, j: Object.fromEntries(arm(l).jogos) });
export function escolheTime(k) { time = ELENCO[k] || ELENCO.che; eu = time.id; }

// Devolve false se nada veio.
async function traz(l, perto) {
  const a = arm(l), tudo = !a.jogos.size || Date.now() - a.cheio > 432e5, lista = !tudo ? meses(l).filter(m => perto.includes(m)) : copa(l) ? [temporada(l), ...(l.startsWith('eng.') ? [ano + 1] : [])] : meses(l), max = copa(l) ? 300 : 200;
  const r = await Promise.allSettled(lista.map(m => pega(`${SITE}/${base(l)}/scoreboard?dates=${m}&limit=${max}`, 60)));
  const bons = r.filter(x => x.status === 'fulfilled'); bons.forEach(x => guarda(l, x.value.events));
  if (lista.length && !bons.length) return false;
  if (tudo && bons.length === lista.length) a.cheio = Date.now();
  salva(l); return true;
}
// Campeonato encerrado não muda mais: baixa os jogos 1 vez e guarda no celular. Cópia feita antes do último jogo é baixada de novo.
const conferidos = new Set();
async function garante(l) {
  if (!l.includes('@') || conferidos.has(l)) return; const a = arm(l), js = [...a.jogos.values()];
  if (a.cheio && !js.some(j => (!j.ok && !parado(j)) || Date.parse(j.d) + 864e5 > a.cheio)) return;
  a.cheio = 0; if (!await traz(l, []) && !js.length) throw new Error('sem dados'); if (a.cheio) conferidos.add(l);
}
// Tabelas e estatísticas do time: a deste ano depois do 1º jogo e, até lá, a do ano passado.
export const tabelas = () => time.completo ? time.ligas : time.ligas.map(l => todos(l).some(j => j.ok && !parado(j)) ? l : `${l}@${anoBr - 1}`);
// Copas do time, só pra aba Tabela. A deste ano entra quando o time tem jogo nela ou depois do 1º jogo.
export const copas = () => (time.copas || []).map(l => l.startsWith('eng.') || todos(l).some(j => (j.ok && !parado(j)) || meu(j)) ? l : `${l}@${anoBr - 1}`);
const perto6 = () => [-6, 0, 6].map(d => { const x = new Date(Date.now() + d * 864e5); return `${x.getFullYear()}${String(x.getMonth() + 1).padStart(2, '0')}`; });
// Baixa as copas deste ano, que dizem qual edição mostrar. Falha de rede não atrapalha: vale o que está no celular.
export const buscaCopas = () => Promise.allSettled((time.copas || []).map(l => traz(l, perto6())));
// Copas baixadas inteiras há menos de 12 h: a tela abre com elas, sem esperar a rede.
export const temCopas = () => (time.copas || []).every(l => { const a = arm(l); return a.jogos.size && Date.now() - a.cheio < 432e5; });
export async function buscaCopa(l) {
  if (l.includes('@')) return garante(l);
  if (!await traz(l, perto6()) && !todos(l).length) throw new Error('sem dados');
  const ds = [...new Set(todos(l).filter(quente).map(j => diaUS(j.d)))];
  await Promise.allSettled(ds.map(async d => { guarda(l, (await pega(`${SITE}/${l}/scoreboard?dates=${d}`, 10)).events); salva(l); }));
}
export const temQuente = l => todos(l).some(quente);
// A que abre primeiro: o campeonato da vez ou, se ele não começou, o último que o time jogou.
export function tabelaDaVez() { const v = tabelas(), a = v.filter(l => !l.includes('@')); return a.includes(liga()) ? liga() : a[0] || v.at(-1); }
const carimba = () => { atualizado = Date.now(); grava('pc:em:' + eu, atualizado); };
// Temporada inteira: 1 vez a cada 12 h. Fora disso, só os meses em volta de hoje.
export async function carregaJogos() {
  const hoje = new Date(), chave = x => `${x.getFullYear()}${String(x.getMonth() + 1).padStart(2, '0')}`, perto = [-6, 0, 6].map(d => chave(new Date(+hoje + d * 864e5)));
  const ok = await Promise.all(time.ligas.map(l => traz(l, perto)));
  if (ok.includes(false)) throw new Error('sem dados');
  carimba();
}
const diaUS = d => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date(d)).replace(/-/g, '');
export const quente = j => !parado(j) && !j.ok && (j.s === 'in' || (Date.now() > Date.parse(j.d) - 3e5 && Date.now() < Date.parse(j.d) + 144e5));
export async function aoVivo() {
  const ps = time.ligas.flatMap(l => [...new Set([...arm(l).jogos.values()].filter(quente).map(j => diaUS(j.d)))].map(d => [l, d]));
  if (!ps.length) return false;
  await Promise.all(ps.map(async ([l, d]) => { guarda(l, (await pega(`${SITE}/${l}/scoreboard?dates=${d}`, 10)).events); salva(l); }));
  carimba(); return true;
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
const entrega = (m, j) => m.l === j.l && nf(j) > nf(m) && (!nf(m) || [j.h.id, j.a.id].some(i => i === m.h.id || i === m.a.id));
// Jogo silenciado da última rodada da 1ª fase: os confrontos do mata-mata diriam quem se classificou.
const ultima = j => { if (!j.l || nf(j)) return false; const v = todos(j.l); return v.some(nf) && Date.parse(j.d) > Math.max(...v.filter(x => !nf(x) && !parado(x)).map(x => Date.parse(x.d))) - 1728e5; };
export function rodadas(l = liga()) {
  const out = {}, n = {}, fixa = l === 'eng.1' ? ano === TEMPORADA && RODADAS : RODADAS_BR[`${base(l)}@${temporada(l)}`];
  const js = todos(l), ms = js.filter(j => escondido(j) && (nf(j) || ultima(j)));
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
  // Sem sinal, vale a última agenda guardada no celular, com os jogos de copa.
  const k = `pc:agenda:${quem}`; let a = {}, b = [], velha = null; try { [a, ...b] = await Promise.all([pega(`${base}?fixture=true`, 300), ...antes.map(u => pega(u, 300))]); } catch (e) { velha = le(k); if (!velha) throw e; }
  const m = new Map((velha || []).map(j => [j.id, ligas.map(l => arm(l).jogos.get(j.id)).find(Boolean) || j])); for (const e of [...b.flatMap(x => x.events || []), ...(a.events || [])]) { const j = compacta(e), v = ligas.map(l => arm(l).jogos.get(j.id)).find(Boolean); if (!/friendly/i.test(j.lg)) m.set(j.id, v ? { ...v, lg: j.lg } : j); }
  for (const l of ligas) for (const j of arm(l).jogos.values()) if ((j.h.id === quem || j.a.id === quem) && !m.has(j.id)) m.set(j.id, j);
  // Copa não vem no placar da liga: jogo quente de copa, ou decidido nos pênaltis, é completado pelo resumo da partida.
  await Promise.allSettled([...m.values()].filter(j => !j.l && (quente(j) || (/PEN/.test(j.st) && !j.pen))).map(async j => {
    const c = (await resumo(j.id, quente(j) ? 12 : 86400)).header.competitions[0], g = l => c.competitors.find(x => x.homeAway === l)?.score;
    m.set(j.id, { ...j, gh: +(g('home') ?? 0), ga: +(g('away') ?? 0), s: c.status.type.state, ok: !!c.status.type.completed, st: c.status.type.name, r: c.status.displayClock || '', pen: pens(c.competitors) });
  }));
  const v = [...m.values()].sort((x, y) => x.d < y.d ? -1 : 1); if (!velha) grava(k, v); return v;
}
// Jogo de copa ou mata-mata silenciado: a fase seguinte na agenda entregaria quem passou. Jogo de grupo não entrega outro de grupo (`gr`).
// Recopa e Intercontinental só têm o campeão da Libertadores.
const seguinte = (m, j) => j.d > m.d && (m.lg === j.lg ? !(m.gr && j.gr) : /Libertadores/.test(m.lg) && /Recopa|Intercontinental/i.test(j.lg));
export const semPista = xs => { const ms = xs.filter(j => escondido(j) && (!j.l || nf(j) || ultima(j))); return xs.filter(j => !ms.some(m => m.l ? entrega(m, j) : seguinte(m, j))); };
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
// Jogo encerrado há horas não muda, e o de outro dia muda pouco: guarda por mais tempo. Perto da bola rolar, 12 s.
const folga = id => { const j = Object.values(armarios).map(a => a.jogos.get(String(id))).find(Boolean), t = j && Date.now() - Date.parse(j.d); return !j ? 12 : j.ok && t > 6 * 36e5 ? 600 : j.s === 'pre' && t < -3 * 36e5 ? 120 : 12; };
export const resumo = (id, seg = folga(id)) => pega(`${SITE}/all/summary?event=${encodeURIComponent(id)}`, seg);
// A capa original tem 1920 px e cerca de 220 KB. O redutor de imagens da ESPN devolve no tamanho do cartão, com cerca de 18 KB.
export const leve = u => /^https:/.test(u || '') ? `https://a.espncdn.com/combiner/i?img=${encodeURIComponent(u)}&w=360&h=202` : '';
// Clipes dos lances, com título em português da ESPN Brasil. Saem minutos depois do gol: com bola rolando, 1 busca por minuto. Nunca seguram a tela por mais de 0,8 s: se a resposta demora e traz novidade, chama `tarde`.
const videos = new Map();
export async function clipes(id, vivo, tarde) {
  const v = videos.get(id) || { l: [] }, tinha = v.l.map(x => x.id).join(); let foi = false; videos.set(id, v);
  const p = pega(`${SITE}/all/summary?event=${encodeURIComponent(id)}&lang=pt&region=br`, vivo ? 60 : folga(id) > 60 ? 600 : 120).then(d => { v.l = (d.videos || []).filter(x => x.id && x.headline && x.originalPublishDate).map(({ id, headline, originalPublishDate, duration, thumbnail, tracking }) => ({ id: String(id), headline, originalPublishDate, duration, capa: leve(thumbnail), nome: tracking?.trackingName || '' })); }).catch(() => {});
  p.then(() => { if (foi && v.l.map(x => x.id).join() !== tinha) tarde?.(); });
  await Promise.race([p, new Promise(f => setTimeout(f, 800))]); foi = true; return v.l;
}

export async function classificacao(l = time.ligas[0]) {
  await garante(l); const of = await oficial(l); if (!escondidos(l).length) return of;
  // Com jogo silenciado, refaz a tabela sem ele. Mantém punição de pontos, se houver.
  const t = vazia(l); for (const j of feitos(l)) { soma(t[j.h.id], j.gh, j.ga); soma(t[j.a.id], j.ga, j.gh); }
  for (const o of of) if (t[o.id]) t[o.id].pt += o.pt - (3 * o.v + o.e);
  return ordena(Object.values(t), l);
}
// A rodada de cada jogo é conhecida? No Brasileirão sem o arquivo do ano, os adiamentos embaralham a ordem.
export const porRodada = l => base(l) !== 'bra.1' || !!RODADAS_BR[`bra.1@${temporada(l)}`];
// Posição e pontos de todos os times ao fim de cada rodada, somando os resultados já conhecidos. Sem a rodada, ao fim de cada semana.
export function posicoes(l = time.ligas[0], of = []) {
  const cont = j => j.ok && j.gh != null && !parado(j) && !mudo(j.id), t = vazia(l), out = [];
  const joga = v => { for (const j of v) { soma(t[j.h.id], j.gh, j.ga); soma(t[j.a.id], j.ga, j.gh); } }, foto = x => out.push({ ...x, t: Object.fromEntries(ordena(Object.values(t), l, of).map(x => [x.id, { pos: x.pos, pt: x.pt }])) });
  if (!porRodada(l)) {
    const sm = {}; for (const j of feitos(l)) (sm[Math.floor((Date.parse(j.d) - 108e5) / 864e5 + 3) / 7 | 0] ||= []).push(j); // semana de segunda a domingo, no horário de Brasília
    for (const v of Object.values(sm)) { joga(v); foto({ d: v.at(-1).d }); }
    return out;
  }
  const rs = rodadas(l);
  for (const r of Object.keys(rs).map(Number).filter(r => r < 100).sort((a, b) => a - b)) { const v = rs[r].filter(cont); if (!v.length) break; joga(v); foto({ r, meia: v.length < rs[r].length }); }
  return out;
}
// Cartão de posição dos times brasileiros, com a mesma tabela que abre na aba Tabela.
// O que ficou no celular na última visita, pra tela abrir sem esperar a rede. Se um jogo do time já começou e ainda está sem fim, o placar guardado estaria errado: devolve null e a tela espera.
export function guardado() {
  const v = le(`pc:agenda:${eu}`), em = le('pc:em:' + eu); if (!v?.length || !em) return null; const js = v.map(j => time.ligas.map(l => arm(l).jogos.get(j.id)).find(Boolean) || j);
  if (js.some(j => !j.ok && !parado(j) && Date.parse(j.d) < Date.now() + 3e5)) return null;
  const l = time.ligas[0], t = time.completo && !escondidos(l).length && le(`pc:tabela:${l}:${temporada(l)}`) || []; for (const x of t) vistos[x.id] ||= x.n;
  atualizado = em; return { agenda: js, tab: t, pos: time.completo || escondidos().length ? null : le('pc:pos:' + eu) };
}
export async function posicaoBr() {
  const l = tabelaDaVez(), quem = eu; if (escondidos(l).length) return null; // a posição entregaria o jogo silenciado
  try { const t = (await oficial(l)).find(x => x.id === quem), p = t && t.j ? { pos: t.pos, pt: t.pt, j: t.j, l: base(l), ano: temporada(l), fim: l.includes('@') || !todos(l).some(j => !j.ok && !nf(j)) } : null; grava('pc:pos:' + quem, p); return p; } catch { return null; }
}
// Sem sinal, vale a última tabela guardada no celular.
async function oficial(l) {
  const k = `pc:tabela:${base(l)}:${temporada(l)}`; let j; try { j = await pega(`https://site.api.espn.com/apis/v2/sports/soccer/${base(l)}/standings${l === 'eng.1' ? '' : `?season=${temporada(l)}`}`, 60); } catch (e) { const v = le(k); if (!v) throw e; for (const t of v) vistos[t.id] ||= t.n; return v; }
  const v = j.children.flatMap(c => c.standings.entries).map(linhaT).sort((a, b) => a.pos - b.pos);
  if (v.length) grava(k, v); return v;
}
const linhaT = e => { const s = Object.fromEntries(e.stats.map(x => [x.name, x.value]));
  return { id: e.team.id, n: vistos[e.team.id] = nome(e.team), pos: s.rank, j: s.gamesPlayed, v: s.wins, e: s.ties, d: s.losses, gp: s.pointsFor, gc: s.pointsAgainst, sg: s.pointDifferential, pt: s.points }; };
// Nome de todos os times do campeonato, sem baixar os jogos. Quem caiu não aparece nos jogos deste ano.
export const nomesTimes = l => oficial(l).catch(() => {});
// Jogos que contam na tabela. O mata-mata do Paulista fica de fora.
const feitos = l => todos(l).filter(j => !nf(j) && j.ok && j.gh != null && !parado(j) && !mudo(j.id));
// Chave do mata-mata, com as fases anteriores e o que o silenciado esconde.
// A fonte muda o nome da 1ª fase todo ano ("league-phase", "1st-phase"): vale tudo que não é fase conhecida de mata-mata.
const grupo = j => M.lugar(j.f) < 0 || j.f === 'group-stage';
export function mata(l) {
  const js = todos(l), b = base(l), cols = M.colunas(b), gs = js.filter(j => grupo(j) && !parado(j));
  // Último jogo de um time na 1ª fase, silenciado: os confrontos diriam quem se classificou. Na Libertadores somem os 4 times do grupo.
  // No Paulista, que tem classificação única, some a chave toda.
  const tem = (x, j) => [x.h.id, x.a.id].some(i => i === j.h.id || i === j.a.id), derradeiro = j => [j.h.id, j.a.id].some(i => !gs.some(x => x.d > j.d && [x.h.id, x.a.id].includes(i)));
  const extra = gs.filter(j => escondido(j) && derradeiro(j)).map(j => [M.lugar('group-stage'), (b === 'bra.camp.paulista' ? gs : gs.filter(x => tem(x, j))).flatMap(x => [x.h.id, x.a.id])]);
  const todosC = M.confrontos(js.filter(j => !grupo(j)), escondido), ts = M.esconde(todosC, extra);
  if (b === 'bra.camp.paulista') semiPaulista(ts, l);
  const { vagas, liga, espera } = M.desenho(ts, cols, CHAVES[`${b}@${temporada(l)}`]);
  const antes = [...new Set(ts.map(t => t.f))].filter(f => !cols.includes(f)).sort((x, y) => M.lugar(y) - M.lugar(x)).map(f => [f, ts.filter(t => t.f === f)]);
  return { b, cols, vagas, liga, espera, antes, tem: ts.some(t => cols.includes(t.f)), oculto: todosC.some(t => t.oc) || extra.length > 0 };
}
// Paulista: a semifinal é melhor contra pior campanha, somando a 1ª fase e as quartas. Dá pra montar assim que as 4 quartas acabam.
function semiPaulista(ts, l) {
  const q = ts.filter(t => t.f === 'quarterfinals'); if (q.length !== 4 || q.some(t => t.v == null) || ts.some(t => t.f === 'semifinals')) return;
  const t = vazia(l); for (const j of todos(l).filter(j => (!nf(j) || j.f === 'quarterfinals') && j.ok && j.gh != null && !parado(j))) { soma(t[j.h.id], j.gh, j.ga); soma(t[j.a.id], j.ga, j.gh); }
  const v = ordena(q.map(x => t[x.t[x.v]]), l), n = Object.assign({}, ...q.map(x => x.n));
  for (const [a, b] of [[0, 3], [1, 2]]) ts.push({ f: 'semifinals', t: [v[a].id, v[b].id], n, js: [], g: [], n2: 1, s: null, pen: null, v: null, oc: false, vivo: false });
}
// Grupos da Libertadores. Com jogo silenciado, a conta é refeita sem ele.
export async function grupos(l) {
  const k = `pc:grupos:${base(l)}:${temporada(l)}`; let v;
  try { v = ((await pega(`https://site.api.espn.com/apis/v2/sports/soccer/${base(l)}/standings?season=${temporada(l)}`, 60)).children || []).map(c => ({ n: c.name.replace(/^Group/, 'Grupo'), ts: c.standings.entries.map(linhaT).sort((a, b) => a.pos - b.pos) })); if (v.length) grava(k, v); }
  catch (e) { v = le(k); if (!v) throw e; for (const t of v.flatMap(g => g.ts)) vistos[t.id] ||= t.n; }
  if (!escondidos(l).some(grupo)) return v;
  return v.map(g => { const t = Object.fromEntries(g.ts.map(x => [x.id, zera(x.id, x.n)])); for (const j of todos(l)) if (grupo(j) && j.ok && j.gh != null && !parado(j) && !mudo(j.id) && t[j.h.id] && t[j.a.id]) { soma(t[j.h.id], j.gh, j.ga); soma(t[j.a.id], j.ga, j.gh); } return { n: g.n, ts: ordena(Object.values(t), l, g.ts) }; });
}
// Jogos silenciados da liga que já começaram, ou seja, que dariam spoiler na tabela.
export const escondidos = (l = null) => todos(l).filter(j => mudo(j.id) && !semJogo(j.st) && (j.s !== 'pre' || Date.parse(j.d) < Date.now()));
const zera = (id, n) => ({ id, n, j: 0, v: 0, e: 0, d: 0, gp: 0, gc: 0, pt: 0 });
const soma = (x, p, c) => { x.j++; x.gp += p; x.gc += c; if (p > c) { x.v++; x.pt += 3; } else if (p === c) { x.e++; x.pt++; } else x.d++; };
// Empate em pontos: no Brasil vale primeiro o número de vitórias. Na Premier League, direto o saldo.
// Empate em tudo: vale a ordem de `of`, a tabela oficial, que ainda olha confronto direto e cartões.
const ordena = (xs, l, of = []) => { const lugar = x => of.find(o => o.id === x.id)?.pos || 0; return xs.map(x => ({ ...x, sg: x.gp - x.gc })).sort((a, b) => b.pt - a.pt || (base(l) !== 'eng.1' && b.v - a.v) || b.sg - a.sg || b.gp - a.gp || lugar(a) - lugar(b) || a.n.localeCompare(b.n)).map((x, i) => ({ ...x, pos: i + 1 })); };
const vazia = l => { const t = {}; for (const j of todos(l)) for (const x of [j.h, j.a]) t[x.id] ||= zera(x.id, x.n); return t; };
// Tabela só com jogos em casa ('h') ou fora ('a'), somada a partir dos resultados.
export function parcial(lado, l = time.ligas[0]) {
  const t = vazia(l); for (const j of feitos(l)) soma(t[j[lado].id], ...(lado === 'h' ? [j.gh, j.ga] : [j.ga, j.gh]));
  return ordena(Object.values(t), l);
}
export const doTime = (id, lado, l = time.ligas[0]) => feitos(l).filter(j => lado ? j[lado].id === id : j.h.id === id || j.a.id === id).map(j => { const c = j.h.id === id, p = c ? j.gh : j.ga, q = c ? j.ga : j.gh; return { j, p, q, r: p > q ? 'V' : p === q ? 'E' : 'D' }; });

const id = (ref, tipo) => ref?.$ref?.match(new RegExp(`/${tipo}/(\\d+)`))?.[1];
const nomesJ = le('pc:nomes') || {};
async function nomeJog(i, l) { if (!nomesJ[i]) { nomesJ[i] = (await pega(`${nucleo(l)}/athletes/${i}`, 86400)).displayName; grava('pc:nomes', nomesJ); } return nomesJ[i]; }
async function lote(xs, f, n = 6) { const out = Array(xs.length); let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < xs.length) { const k = i++; try { out[k] = await f(xs[k]); } catch { out[k] = null; } } })); return out; }
// Nos primeiros dias do campeonato a fonte ainda não tem a página de números e responde 404.
export const semAinda = e => e.message === 'HTTP 404';
// Nas copas, o ranking da edição inteira fica no tipo 0; o tipo 1 é a 1ª fase, e em algumas nem existe.
const tipo = l => copa(l) ? 0 : 1, lideres = l => pega(`${nucleo(l)}/types/${tipo(l)}/leaders?limit=50`, 600);
// Números das copas prontos no arquivo do site (scripts/numeros-copas.mjs). Sem ele, ou no ano errado, vai direto na fonte.
export const somaCopa = async l => copa(l) ? pega('/numeros-copas.json', 600).then(r => r[base(l)]?.ano === temporada(l) ? r[base(l)] : null).catch(() => null) : null;
export function naCopa(l) { const js = todos(l).filter(j => j.ok && !parado(j) && j.gh != null), { ids, fase } = M.alcance(base(l), js); return { fase, ids: js.some(meu) && !ids.includes(eu) ? [...ids, eu] : ids }; }

// Mesma conta nas 2 fontes: usa a Premier League, que soma o jogo antes. Finalizações e passes certos contam diferente lá, então ficam na ESPN.
const OFI = { goalsLeaders: ['goals', 'goals'], assistsLeaders: ['goal_assists', 'goalAssists'], shotsOnTarget: ['shots_on_target_inc_goals', 'shotsOnTargetIncGoals'], saves: ['saves_made', 'savesMade'], foulsSuffered: ['total_fouls_won', 'totalFoulsWon'], foulsCommitted: ['total_fouls_conceded', 'totalFoulsConceded'], yellowCards: ['yellow_cards', 'yellowCards'], redCards: ['total_red_cards', 'totalRedCards'] };
const lista = (o, n) => pega(`${PL}/v3/competitions/8/seasons/${TEMPORADA}/players/stats/leaderboard?_sort=${o}:desc&_limit=${n}`, 60).then(x => x.data);
export async function ranking(cat, l = 'eng.1') {
  if (l === 'eng.1' && OFI[cat]) try {
    const [o, k] = OFI[cat], v = (await lista(o, 40)).map(({ playerMetadata: p, stats: s }) => ({ n: p.name, t: DO[p.currentTeam?.id], v: s[k] || 0, x: ['goals', 'goal_assists'].includes(o) ? s.appearances || 0 : 0 })).filter(x => x.t && x.v > 0);
    if (v.length >= 5) return v.slice(0, 20);
  } catch (e) { console.warn('ranking oficial', e.message); }
  const sc = await somaCopa(l), kc = cat.replace('Leaders', ''); if (sc?.js) return sc.js.filter(x => x[kc] > 0).sort((a, b) => b[kc] - a[kc] || a.j - b.j).slice(0, 20).map(x => ({ n: x.n, t: x.t, v: x[kc], x: /Leaders/.test(cat) ? x.j : 0 }));
  const ls = (await lideres(l)).categories.find(c => c.name === cat)?.leaders.filter(x => x.value > 0).slice(0, 20) || [];
  const r = await lote(ls, async x => ({ n: await nomeJog(id(x.athlete, 'athletes'), l), t: id(x.team, 'teams'), v: x.value, x: +(x.displayValue.match(/Matches: (\d+)/)?.[1] || 0) }));
  if (ls.length && !r.some(Boolean)) throw new Error('sem dados');
  return r.filter(Boolean);
}
const numeros = async u => { const o = {}; for (const c of (await pega(u, 1800)).splits.categories) for (const s of c.stats) o[s.name] = s.value ?? parseFloat(s.displayValue); return o; };
// A fonte não tem ranking de clean sheets: soma pela ficha de cada goleiro que já fez defesa na temporada.
export async function goleiros(l = 'eng.1') {
  const sc = await somaCopa(l); if (sc?.cs) return sc.cs;
  // O arquivo da liga já traz os goleiros. Na Premier League, a lista de defesas diz os jogos sem sofrer gol num pedido só.
  if (ARQ[base(l)]) { const g = (await jogadores('cs', l).catch(() => null))?.js.filter(x => x.cs > 0); if (g?.length) return g.map(x => ({ n: x.n, t: x.t, v: x.cs, x: x.j })).sort((a, b) => b.v - a.v || a.x - b.x); }
  if (l === 'eng.1') try { const g = (await lista('saves_made', 60)).map(({ playerMetadata: p, stats: s }) => ({ n: p.name, t: DO[p.currentTeam?.id], v: s.cleanSheets || 0, x: s.appearances || 0 })).filter(x => x.t && x.v); if (g.length > 4) return g.sort((a, b) => b.v - a.v || a.x - b.x); } catch (e) { console.warn('ranking oficial', e.message); }
  const ls = (await lideres(l)).categories.find(c => c.name === 'saves')?.leaders.filter(x => x.value > 0) || [];
  const r = await lote(ls, async x => { const i = id(x.athlete, 'athletes'), s = await numeros(`${nucleo(l)}/types/${tipo(l)}/athletes/${i}/statistics`); return { n: await nomeJog(i, l), t: id(x.team, 'teams'), v: s.cleanSheet || 0, x: s.appearances || 0 }; });
  if (ls.length && !r.some(Boolean)) throw new Error('sem dados');
  return r.filter(x => x && x.v > 0).sort((a, b) => b.v - a.v || a.x - b.x);
}
export async function numerosTimes(l = 'eng.1') {
  const sc = await somaCopa(l); if (sc?.times) return Object.entries(sc.times).map(([id, x]) => ({ id, s: { ...x } }));
  let falta = 0; const ts = copa(l) ? naCopa(l).ids : (await classificacao(l)).map(t => t.id); if (!ts.length) throw new Error('HTTP 404');
  const r = await lote(ts, async i => ({ id: i, s: await numeros(`${nucleo(l)}/types/1/teams/${i}/statistics`).catch(e => { if (semAinda(e)) falta++; throw e; }) }));
  if (!r.some(Boolean)) throw new Error(falta ? 'HTTP 404' : 'sem dados');
  // No Paulista a fonte soma errado os jogos sem sofrer gol (24 em 9 jogos): conta pelos placares, com o mata-mata.
  if (l !== 'eng.1') for (const x of r) if (x) x.s.cleanSheet = todos(l).filter(j => j.ok && !parado(j) && ((j.h.id === x.id && j.ga === 0) || (j.a.id === x.id && j.gh === 0))).length;
  // Copa sem o arquivo do site: jogos e gols pelos placares, e fora o que a fonte conta pela metade.
  if (copa(l)) for (const x of r) if (x) { const js = todos(l).filter(j => j.ok && !parado(j) && j.gh != null && [j.h.id, j.a.id].includes(x.id)); x.s.jogos = js.length; x.s.totalGoals = js.reduce((n, j) => n + (j.h.id === x.id ? j.gh : j.ga), 0); for (const k of M.FURO[base(l)] || []) delete x.s[k]; }
  // Posse e escanteios do Paulista vêm zerados no total: o arquivo do site soma a ficha de cada jogo.
  const ts2 = base(l) === 'bra.camp.paulista' && await pega(ARQ[base(l)], 600).then(x => x.ano === temporada(l) && x.ts).catch(() => null);
  if (ts2) for (const x of r) { const y = x && ts2[x.id]; if (y) Object.assign(x.s, { possessionPct: y.posse, wonCorners: y.esc, jogosEsc: y.j }); }
  return r.filter(Boolean);
}
// Edição passada só é baixada quando a pessoa abre: sem jogos no celular, vale que começou e que o time jogou.
const passada = l => l.includes('@') && !todos(l).length;
export const comecou = l => passada(l) || todos(l).some(j => j.ok && !parado(j)), jogou = l => passada(l) || todos(l).some(j => j.ok && !parado(j) && meu(j));
// Rankings de jogador que têm número neste campeonato; os outros nem aparecem. Na Premier League tem todos.
export async function comDados(l) {
  if (l === 'eng.1') return null; const v = new Set(), sc = await somaCopa(l), js = (await jogadores('ga', l).catch(() => null))?.js || [];
  if (sc?.js) for (const x of sc.js) for (const k in x) if (!['n', 't', 'j'].includes(k) && x[k] > 0) v.add(k);
  if (!sc?.js) for (const c of (await lideres(l)).categories) if (c.leaders.some(x => x.value > 0)) v.add(c.name.replace('Leaders', ''));
  if (sc?.cs ? sc.cs.length : v.has('saves')) v.add('cs'); if (js.some(x => x.g + x.a > 0)) v.add('ga').add('gan'); for (const k of ['cp', 'de', 'it', 'dg']) if (js.some(x => x[k] > 0)) v.add(k);
  return v;
}
// Rankings de jogadores. Vêm prontos da Premier League; chances perdidas só existe no arquivo do site, que também serve de reserva.
const ORD = { ga: ['goals', 'goal_assists'], gan: ['goals', 'goal_assists'], de: ['tackles_won'], it: ['interceptions'], dg: ['duels_won'] }, DO = Object.fromEntries(Object.entries(PLT).map(([e, p]) => [p, e]));
const ARQ = { 'bra.camp.paulista': '/numeros-paulista.json', 'bra.1': '/numeros-brasileirao.json' };
export async function jogadores(cat, l = 'eng.1') {
  if (ARQ[base(l)]) { const r = await pega(ARQ[base(l)], 600); return r.ano === temporada(l) ? r : { js: [] }; } // o arquivo pode ainda ser do ano anterior no começo do campeonato
  if (copa(l)) { const s = await somaCopa(l); return { js: s?.ga || [], em: s?.em, corte: s?.corte }; }
  if (ORD[cat]) try {
    const v = (await Promise.all(ORD[cat].map(o => lista(o, ORD[cat].length > 1 ? 100 : 40)))).flat();
    const js = Object.values(Object.fromEntries(v.map(x => [x.playerMetadata.id, x]))).map(({ playerMetadata: p, stats: s }) => ({ n: p.name, t: DO[p.currentTeam?.id], p: p.position?.[0], min: s.timePlayed || 0, j: s.appearances || 0, g: s.goals || 0, a: s.goalAssists || 0, de: s.tacklesWon || 0, dt: s.totalTackles || 0, it: s.interceptions || 0, dg: s.duelsWon || 0, du: s.duels || 0 }));
    if (js.filter(x => x.t && x.min).length >= 20) return { js };
  } catch (e) { console.warn('ranking oficial', e.message); }
  return pega('/numeros.json', 600);
}
