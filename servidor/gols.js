// Lê o placar da fonte, descobre o que mudou e escreve o aviso. Sem rede e sem armazenamento, pra dar pra testar.
import { nome } from '../app/nomes.js';

const PARADO = /POSTPONED|CANCELED|ABANDONED/, PAUSA = /SUSPENDED|DELAYED/;
export const CHE = '363';

export function ler(json, so) {
  return (json.events || []).map(e => {
    const c = e.competitions[0], [h, a] = ['home', 'away'].map(l => c.competitors.find(t => t.homeAway === l)), n = t => ({ id: t.team.id, n: nome(t.team) });
    const st = c.status.type;
    return { id: e.id, d: Date.parse(e.date), s: PARADO.test(st.name) ? 'post' : PAUSA.test(st.name) ? 'pausa' : st.state, h: n(h), a: n(a), gh: +h.score || 0, ga: +a.score || 0,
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
    if ((dif[0] > 0 || dif[1] > 0) && j.gols.length < j.gh + j.ga && !v.espera) { estado[j.id] = { ...v, s: j.s, espera: 1 }; continue; }
    estado[j.id] = g;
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
  const m = new Set(mudos.map(String)), v = novos.filter(x => !m.has(x.id)); if (!v.length) return null;
  const por = Object.fromEntries(jogos.map(j => [j.id, j])), ids = [...new Set(v.map(x => x.id))], um = v.length === 1 && v[0];
  const rot = x => x.tipo === 'anulado' ? `Gol anulado, ${x.time}` : `Gol: ${x.time}`;
  const titulo = um ? `${rot(um)}. ${placar(por[um.id])}` : ids.length === 1 ? `${v.every(x => x.tipo === 'gol') ? `${v.length} gols` : 'Placar mudou'}. ${placar(por[ids[0]])}` : v.map(rot).join('. ');
  const linhas = um ? [quem(um.autor)] : ids.length === 1 ? [autores(por[ids[0]])] : ids.map(i => linha(por[i]));
  const vivos = jogos.filter(j => j.s === 'in' && !ids.includes(j.id) && !m.has(j.id)), outros = vivos.map(linha);
  return { titulo, texto: [...linhas.filter(Boolean), ...(outros.length ? ['Outros jogos agora:', ...outros] : [])].join('\n'), tag: 'gols', ids: [...ids, ...vivos.map(j => j.id)], url: ids.length === 1 ? `/#/jogo/${ids[0]}` : '/#/inicio' };
}
const linha = j => { const a = autores(j); return placar(j) + (a ? `: ${a}` : ''); };

// Quando olhar de novo: 15 s com bola rolando ou autor pendente, 1 min com jogo suspenso, na hora do próximo jogo, ou em 3 h.
const MIN = 60e3, H3 = 180 * MIN;
export function proxima(jogos, agora, estado = {}) {
  if (Object.values(estado).some(e => e.espera) || jogos.some(j => j.s === 'in' || (j.s === 'pre' && j.d - MIN <= agora && agora < j.d + H3))) return agora + 15e3;
  return Math.min(agora + (jogos.some(j => j.s === 'pausa' && agora < j.d + 2 * H3) ? MIN : H3), ...jogos.filter(j => j.s === 'pre' && j.d > agora).map(j => j.d - MIN));
}
