// Lê o placar da fonte, descobre o que mudou e escreve o aviso. Sem rede e sem armazenamento, pra dar pra testar.
import { nome } from '../app/nomes.js';
import { linhas, curto } from '../app/campo.js';
import { TIMES, padrao, nivel, ligado } from '../app/times.js';

const PARADO = /POSTPONED|CANCELED|ABANDONED/, PAUSA = /SUSPENDED|DELAYED/;
export const CHE = '363';
const joga = (j, id) => j.h.id === id || j.a.id === id;
// O que cada aparelho pediu, por time e campeonato. Quem se inscreveu na versão de 1 time segue igual, e quem veio antes dela, no Chelsea com a Premier League inteira.
export const quer = a => a.quer || (k => ({ [k]: padrao(k, a.modo === 'time' ? 'time' : 'todos') }))(Object.hasOwn(TIMES, a.time || '') ? a.time : 'che');
const pares = a => Object.entries(quer(a)).filter(([k, v]) => TIMES[k] && ligado(v)).map(([k, v]) => [TIMES[k], v]);
export const times = aps => [...new Map(aps.flatMap(pares).map(([t]) => [t.id, t])).values()];
// Campeonatos olhados inteiros: os que alguém pediu com todos os jogos e os principais de quem segue o time. Copa só do time sai pela agenda dele.
export const ligas = aps => [...new Set(aps.flatMap(pares).flatMap(([t, v]) => Object.keys(v).filter(l => l !== 'outros' && (v[l] === 'todos' || (v[l] === 'time' && t.ligas.includes(l))))))].sort();
// Times deste jogo que o aparelho segue, com aviso ligado naquele campeonato.
export const seus = (j, a) => pares(a).filter(([t, v]) => joga(j, t.id) && nivel(v, j.l) !== 'nada').map(([t]) => t.id);

// `l`: campeonato de onde veio o jogo. `so`: só os jogos deste time.
export function ler(json, l = '', so = '') {
  return (json.events || []).map(e => {
    const c = e.competitions[0], [h, a] = ['home', 'away'].map(l => c.competitors.find(t => t.homeAway === l)), n = t => ({ id: t.team.id, n: nome(t.team), sg: t.team.abbreviation || nome(t.team) });
    const st = c.status.type;
    return { id: e.id, l, d: Date.parse(e.date), s: PARADO.test(st.name) ? 'post' : PAUSA.test(st.name) ? 'pausa' : st.state === 'post' && !st.completed ? 'in' : st.state, // acabou, mas a fonte ainda não confirmou: segue olhando
       h: n(h), a: n(a), gh: +h.score || 0, ga: +a.score || 0, ok: !!st.completed && !PARADO.test(st.name), pen: h.shootoutScore != null && a.shootoutScore != null ? `${h.shootoutScore}-${a.shootoutScore}` : '',
      gols: (c.details || []).filter(d => d.scoringPlay && !d.shootout).map(d => ({ t: d.team?.id, n: d.athletesInvolved?.[0]?.shortName || '', m: d.clock?.displayValue || '', x: d.ownGoal ? 'contra' : d.penaltyKick ? 'pên.' : '' })) };
  }).filter(j => !so || j.h.id === so || j.a.id === so);
}

// Compara com o que já era conhecido. Devolve os gols novos e o estado a guardar.
export function compara(antes, jogos) {
  const novos = [], estado = {};
  for (const j of jogos) {
    const v = antes[j.id], g = { gh: j.gh, ga: j.ga, s: j.s, ...((j.ok || v?.f) && { f: 1 }) }; // `f`: o fim já foi avisado, e não se repete se a fonte reabrir o jogo
    if (!v) { estado[j.id] = g; continue; } // 1ª vez que vejo: só anota
    const dif = [j.gh - v.gh, j.ga - v.ga];
    // O placar às vezes muda antes de o autor aparecer. Espera 1 volta por ele.
    if ((dif[0] > 0 || dif[1] > 0) && j.gols.length < j.gh + j.ga && !v.espera) { estado[j.id] = { ...v, espera: 1 }; continue; }
    estado[j.id] = g;
    if (j.ok && v.s !== 'post' && !v.f) novos.push({ id: j.id, tipo: 'fim' });
    dif.forEach((n, i) => {
      const t = i ? j.a : j.h; if (n < 0) novos.push({ id: j.id, tipo: 'anulado', time: t.n }); if (n <= 0) return;
      const seus = j.gols.filter(x => x.t === t.id).slice(-n), falta = j.gols.length < j.gh + j.ga;
      for (let k = 0; k < n; k++) novos.push({ id: j.id, tipo: 'gol', time: t.n, autor: falta ? null : seus[k] });
    });
  }
  return { novos, estado };
}

// O que interessa a este aparelho: tudo dos times dele e, no campeonato com todos os jogos, os gols e o fim de cada um.
export function filtra(novos, jogos, a) {
  const ps = pares(a);
  return novos.filter(x => { const j = jogos.find(y => y.id === x.id); return seus(j, a).length || ps.some(([, v]) => v[j.l] === 'todos'); });
}

const quem = g => g?.n ? `${g.n} ${g.m}${g.x ? ` (${g.x})` : ''}` : '';

// 1 aviso por jogo com novidade: placar no título, com colchete em quem marcou, e só o último lance no texto. O resto fica na página do jogo.
// A `tag` do jogo faz o celular trocar a notificação dele e deixar as dos outros quietas.
// `esc`: time do último gol, pro escudo dele ir na notificação. Sem gol novo, ou sem saber qual saiu por último, vai o logo do app.
// Gol anulado vai com `mudo`: o sw.js só corrige, sem som, a notificação que ainda está na tela.
export function monta(novos, jogos, mudos = []) {
  const m = new Set(mudos.map(String));
  return [...new Set(novos.map(x => x.id))].filter(id => !m.has(id)).map(id => {
    const j = jogos.find(x => x.id === id), meus = novos.filter(x => x.id === id), gols = meus.filter(x => x.tipo === 'gol'), mudo = meus.every(x => x.tipo === 'anulado');
    const n = (t, g) => gols.some(x => x.time === t.n) ? `[${g}]` : g, ordem = x => j.gols.indexOf(x.autor), fila = [...gols].sort((a, b) => ordem(b) - ordem(a));
    const marcou = fila[0] && (fila[0].autor || fila.every(x => x.time === fila[0].time)) && [j.h, j.a].find(t => t.n === fila[0].time)?.id;
    const fim = meus.some(x => x.tipo === 'fim') && `Fim de jogo${j.pen ? ` (pênaltis ${j.pen})` : ''}`, lances = fila.map(x => quem(x.autor) || `Gol: ${x.time}`);
    return { titulo: `${j.h.n} ${n(j.h, j.gh)} - ${n(j.a, j.ga)} ${j.a.n}`, texto: [mudo && `Gol anulado: ${meus[0].time}`, fim, ...lances].filter(Boolean).join('\n'), tag: 'jogo-' + id, ids: [id], url: `/#/jogo/${id}`, ...(marcou && { esc: marcou }), ...(mudo && { mudo }) };
  });
}

// Escalação do time, 1 linha do aviso por linha da formação. `resumo` é a ficha da partida na fonte; devolve null enquanto os 11 não saem.
const MIN = 60e3, H3 = 180 * MIN, ANTES = 80 * MIN;
export const esperaEscala = (jogos, agora, id = CHE) => jogos.find(j => j.s === 'pre' && joga(j, id) && agora >= j.d - ANTES && agora < j.d);
export function leEscala(resumo, id = CHE) {
  const r = (resumo.rosters || []).find(x => x.team?.id === id), t = (r?.roster || []).filter(p => p.starter); if (t.length !== 11) return null;
  return { f: r.formation || '', t: linhas(r.formation, t).map(l => l.map(curto).join(', ')).join('\n'), b: r.roster.filter(p => !p.starter).map(curto).join(', ') };
}
// `de`: com os 2 times do jogo seguidos, a escalação de cada um sai em notificação própria, com o nome dele.
export function montaEscala(e, j, mudos = [], de = '') {
  if (mudos.map(String).includes(j.id)) return null; const t = de && [j.h, j.a].find(x => x.id === de).n;
  return { titulo: `${t ? `${t}: ` : ''}${j.h.sg} x ${j.a.sg}${e.f ? ` (${e.f})` : ''}`, texto: [e.t, e.b && `Banco: ${e.b}`].filter(Boolean).join('\n'), tag: `jogo-${j.id}${de && '-' + de}`, ids: [j.id], url: `/#/jogo/${j.id}/escala` };
}

// `ids`: times seguidos. `feitas`: escalações que já saíram, no formato jogo:time.
// Quando olhar de novo: 15 s com bola rolando ou autor pendente, 1 min com jogo suspenso ou à espera da escalação, na hora do próximo jogo, ou em 3 h.
export function proxima(jogos, agora, estado = {}, ids = [CHE], feitas = []) {
  if (Object.values(estado).some(e => e.espera) || jogos.some(j => j.s === 'in' || (j.s === 'pre' && j.d - MIN <= agora && agora < j.d + H3))) return agora + 15e3;
  const falta = jogos.filter(j => j.s === 'pre' && agora < j.d && ids.some(id => joga(j, id) && !feitas.includes(`${j.id}:${id}`)));
  return Math.min(agora + (jogos.some(j => j.s === 'pausa' && agora < j.d + 2 * H3) || falta.some(j => agora >= j.d - ANTES) ? MIN : H3), ...falta.filter(j => j.d - ANTES > agora).map(j => j.d - ANTES), ...jogos.filter(j => j.s === 'pre' && j.d > agora).map(j => j.d - MIN));
}
