// Lê o placar da fonte, descobre o que mudou e escreve o aviso. Sem rede e sem armazenamento, pra dar pra testar.
import { nome } from '../app/nomes.js';
import { linhas, curto } from '../app/campo.js';

const PARADO = /POSTPONED|CANCELED|ABANDONED/, PAUSA = /SUSPENDED|DELAYED/;
export const CHE = '363';
const doChe = j => j.h.id === CHE || j.a.id === CHE;

export function ler(json, so) {
  return (json.events || []).map(e => {
    const c = e.competitions[0], [h, a] = ['home', 'away'].map(l => c.competitors.find(t => t.homeAway === l)), n = t => ({ id: t.team.id, n: nome(t.team) });
    const st = c.status.type;
    return { id: e.id, d: Date.parse(e.date), s: PARADO.test(st.name) ? 'post' : PAUSA.test(st.name) ? 'pausa' : st.state, h: n(h), a: n(a), gh: +h.score || 0, ga: +a.score || 0, ok: !!st.completed && !PARADO.test(st.name), pen: h.shootoutScore != null && a.shootoutScore != null ? `${h.shootoutScore}-${a.shootoutScore}` : '',
      gols: (c.details || []).filter(d => d.scoringPlay && !d.shootout).map(d => ({ t: d.team?.id, n: d.athletesInvolved?.[0]?.shortName || '', m: d.clock?.displayValue || '', x: d.ownGoal ? 'contra' : d.penaltyKick ? 'pên.' : '' })) };
  }).filter(j => !so || j.h.id === so || j.a.id === so);
}

// Compara com o que já era conhecido. Devolve os gols novos e o estado a guardar.
export function compara(antes, jogos) {
  const novos = [], estado = {};
  for (const j of jogos) {
    const v = antes[j.id], g = { gh: j.gh, ga: j.ga, s: j.s };
    if (!v) { estado[j.id] = g; continue; } // 1ª vez que vejo: só anota
    const dif = [j.gh - v.gh, j.ga - v.ga];
    // O placar às vezes muda antes de o autor aparecer. Espera 1 volta por ele.
    if ((dif[0] > 0 || dif[1] > 0) && j.gols.length < j.gh + j.ga && !v.espera) { estado[j.id] = { ...v, espera: 1 }; continue; }
    estado[j.id] = g;
    if (j.ok && v.s !== 'post' && doChe(j)) novos.push({ id: j.id, tipo: 'fim' });
    dif.forEach((n, i) => {
      if (!n) return; const t = i ? j.a : j.h;
      if (n < 0) return novos.push({ id: j.id, tipo: 'anulado', time: t.n });
      const seus = j.gols.filter(x => x.t === t.id).slice(-n), falta = j.gols.length < j.gh + j.ga;
      for (let k = 0; k < n; k++) novos.push({ id: j.id, tipo: 'gol', time: t.n, autor: falta ? null : seus[k] });
    });
  }
  return { novos, estado };
}

const placar = j => `${j.h.n} ${j.gh}-${j.ga} ${j.a.n}`;
const quem = g => g?.n ? `${g.n} ${g.m}${g.x ? ` (${g.x})` : ''}` : '';
const autores = j => j.gols.map(quem).filter(Boolean).join(', ');

// Monta 1 aviso só: o gol em cima e, embaixo, os outros jogos rolando. Jogo silenciado não entra em lugar nenhum.
export function monta(novos, jogos, mudos = []) {
  const m = new Set(mudos.map(String)), v = novos.filter(x => x.tipo !== 'fim' && !m.has(x.id)); if (!v.length) return null;
  const por = Object.fromEntries(jogos.map(j => [j.id, j])), ids = [...new Set(v.map(x => x.id))], um = v.length === 1 && v[0];
  const rot = x => x.tipo === 'anulado' ? `Gol anulado, ${x.time}` : `Gol: ${x.time}`;
  const titulo = um ? `${rot(um)}. ${placar(por[um.id])}` : ids.length === 1 ? `${v.every(x => x.tipo === 'gol') ? `${v.length} gols` : 'Placar mudou'}. ${placar(por[ids[0]])}` : v.map(rot).join('. ');
  const linhas = um ? [quem(um.autor)] : ids.length === 1 ? [autores(por[ids[0]])] : ids.map(i => linha(por[i]));
  const vivos = jogos.filter(j => j.s === 'in' && !ids.includes(j.id) && !m.has(j.id)), outros = vivos.map(linha);
  return { titulo, texto: [...linhas.filter(Boolean), ...(outros.length ? ['Outros jogos agora:', ...outros] : [])].join('\n'), tag: 'gols', ids: [...ids, ...vivos.map(j => j.id)], url: ids.length === 1 ? `/#/jogo/${ids[0]}` : '/#/inicio' };
}
const linha = j => { const a = autores(j); return placar(j) + (a ? `: ${a}` : ''); };

// Fim do jogo do Chelsea: placar em cima, autores e os outros jogos rolando embaixo.
export function montaFim(novos, jogos, mudos = []) {
  const m = new Set(mudos.map(String)), f = novos.find(x => x.tipo === 'fim' && !m.has(x.id)); if (!f) return null;
  const j = jogos.find(x => x.id === f.id), vivos = jogos.filter(x => x.s === 'in' && !m.has(x.id)), a = autores(j);
  return { titulo: `Fim de jogo: ${placar(j)}`, texto: [j.pen && `Pênaltis: ${j.pen}`, a, ...(vivos.length ? ['Outros jogos agora:', ...vivos.map(linha)] : [])].filter(Boolean).join('\n'), tag: 'fim', ids: [j.id, ...vivos.map(x => x.id)], url: `/#/jogo/${j.id}` };
}

// Escalação do Chelsea. `resumo` é a ficha da partida na fonte; devolve null enquanto os 11 não saem.
const MIN = 60e3, H3 = 180 * MIN, ANTES = 80 * MIN;
export const esperaEscala = (jogos, agora) => jogos.find(j => j.s === 'pre' && doChe(j) && agora >= j.d - ANTES && agora < j.d);
export function leEscala(resumo) {
  const r = (resumo.rosters || []).find(x => x.team?.id === CHE), t = (r?.roster || []).filter(p => p.starter); if (t.length !== 11) return null;
  return { f: r.formation || '', t: (linhas(r.formation, t) || [t]).map(l => l.map(curto).join(', ')).join('; '), b: r.roster.filter(p => !p.starter).map(curto).join(', ') };
}
export function montaEscala(e, j, mudos = []) {
  if (mudos.map(String).includes(j.id)) return null;
  const hora = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit' }).format(j.d);
  return { titulo: `Saiu a escalação do Chelsea${e.f ? `: ${e.f}` : ''}`, texto: [e.t, e.b && `Banco: ${e.b}`, `${j.h.n} x ${j.a.n}, ${hora}`].filter(Boolean).join('\n'), tag: 'escala', ids: [j.id], url: `/#/jogo/${j.id}/escala` };
}

// Quando olhar de novo: 15 s com bola rolando ou autor pendente, 1 min com jogo suspenso ou à espera da escalação, na hora do próximo jogo, ou em 3 h.
export function proxima(jogos, agora, estado = {}, escalado = '') {
  if (Object.values(estado).some(e => e.espera) || jogos.some(j => j.s === 'in' || (j.s === 'pre' && j.d - MIN <= agora && agora < j.d + H3))) return agora + 15e3;
  const falta = jogos.filter(j => j.s === 'pre' && doChe(j) && j.id !== escalado && agora < j.d);
  return Math.min(agora + (jogos.some(j => j.s === 'pausa' && agora < j.d + 2 * H3) || esperaEscala(falta, agora) ? MIN : H3), ...falta.filter(j => j.d - ANTES > agora).map(j => j.d - ANTES), ...jogos.filter(j => j.s === 'pre' && j.d > agora).map(j => j.d - MIN));
}
