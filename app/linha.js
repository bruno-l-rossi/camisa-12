// Linha única do Resumo: junta gols, cartões, trocas e quase gols, do mais recente pro mais antigo, e acha o clipe da ESPN Brasil de cada um.
import { gol, titulo, chute, motivo, sob, raso } from './narra.js';
const MIN = 6e4, H = Date.parse, min = m => { const [a = 0, b = 0] = String(m).match(/\d+/g) || []; return +a + b / 100; };
const VARIOS = /\bgols\b|melhores momentos|veja como foi|como foi a|os lances/i, NAO = /anulad|invalid|perde gol|gol mais perdido|gol perdido|quase|evita|gol contra/i;
// A ESPN às vezes junta o sobrenome: Mac Allister vira MacAllister.
const cita = (t, n) => t.includes(` ${n} `) || t.includes(` ${n.replace(/ /g, '')} `);
// O clipe tem que citar o jogador e sair logo depois do lance. Se o autor só fez 1 gol, vale também o que saiu horas depois.
function acha(vs, usados, w, nomes, serve, { ate = 20, solta = false } = {}) {
  const ns = nomes.map(raso).filter(n => n.length > 2), v = vs.filter(x => { const q = (H(x.originalPublishDate) - w) / MIN, t = ` ${raso(x.headline)} `; return !usados.has(x.id) && !VARIOS.test(x.headline) && serve(x.headline) && ns.some(n => cita(t, n)) && (q > -1.5 && q < ate || solta && q > 0 && q < 2880 && x.duration <= 120); });
  const x = v.sort((a, b) => H(a.originalPublishDate) - H(b.originalPublishDate))[0]; if (x) usados.add(x.id); return x || null;
}
// Título que diz o time e não cita jogador nenhum ("Gol do Brighton! Zaga dá bobeira"): vale pro último gol do time antes do clipe. Sem a lista de jogadores não dá pra saber se cita alguém, e fica sem.
function semNome(vs, usados, d, E, c) {
  const el = (d.rosters || []).flatMap(r => r.roster || []).map(j => raso(sob(j.athlete?.displayName || ''))).filter(n => n.length > 2); if (!el.length) return [];
  const gols = E.filter(e => e.t === 'gol'), out = [];
  for (const x of vs) {
    const t = ` ${raso(x.headline)} `, h = H(x.originalPublishDate); if (usados.has(x.id) || VARIOS.test(x.headline) || NAO.test(x.headline) || el.some(n => cita(t, n))) continue;
    const i = c.findIndex((_, k) => nomesDe(d, c, k).some(n => new RegExp(`^ gol(aco)? (da virada |de empate )?d[oae] ${n} `).test(t))), e = gols.filter(g => g.i === i && (h - g.w) / MIN > -1.5 && (h - g.w) / MIN < 20).at(-1);
    if (e && !e.v) { usados.add(x.id); out.push([e, x]); }
  }
  return out;
}
// Título do clipe; curto, ganha o detalhe do gol. Sem clipe, a frase por regra.
const frase = (v, tx, s, times) => { const t = v && titulo(v.headline, times); return !t ? gol(tx, s) : t.length < 42 ? `${t} ${gol(tx, s, t)}`.trim() : t; };
const nomesDe = (d, c, i) => { const k = d.header.competitions[0].competitors.find(x => x.homeAway === (i ? 'away' : 'home'))?.team; return [...new Set([c[i].n, k?.displayName, k?.shortDisplayName].filter(Boolean).map(raso))]; };
export function eventos(d, L, c, clipes = []) {
  const usados = new Set(), times = [...new Set([...c.map(t => t.n), ...d.header.competitions[0].competitors.flatMap(k => [k.team.displayName, k.team.shortDisplayName])])].filter(Boolean).sort((a, b) => b.length - a.length);
  const ini = H(d.header.competitions[0].date), w0 = l => l.w || ini + (min(l.m) + (parseInt(l.m) > 45 ? 18 : 0)) * MIN, E = [], fez = {}, entrou = {}, atras = [false, false], total = {}, dados = new Map(); let p = [0, 0];
  for (const l of L) if (l.t === 'gol') total[l.a[0]?.id] = (total[l.a[0]?.id] || 0) + 1;
  for (const l of L) {
    const a = l.a[0] || {}, w = w0(l), e = { t: l.t, i: l.i, m: l.m, w, n: a.n, id: a.id }, nome = [sob(a.n || '')];
    if (l.t === 'troca') { entrou[a.id] = l.m; const g = E.findLast(x => x.t === 'troca' && x.i === l.i && x.m === l.m), en = sob(a.n || ''), sa = sob(l.a[1]?.n || ''); if (g) { g.en.push(en); g.sa.push(sa); } else E.push({ ...e, en: [en], sa: [sa] }); continue; }
    if (l.t === 'int' || l.t === 'fim') { E.push({ ...e, i: null, pl: l.pl }); continue; }
    if (l.t === 'gol' || l.t === 'contra') {
      const an = p, o = 1 - l.i; p = l.pl.split('-').map(Number); for (const i of [0, 1]) atras[i] = an[i] < an[1 - i] || (atras[i] && an[i] === an[1 - i]);
      if (l.t === 'gol') fez[a.id] = (fez[a.id] || 0) + 1; const s = { meu: p[l.i], dele: p[o], atras: atras[l.i], autor: l.t === 'gol' ? fez[a.id] : 0, contra: l.t === 'contra', entrou: entrou[a.id] ? Math.max(1, Math.round(min(l.m) - min(entrou[a.id]))) : 0 };
      const v = acha(clipes, usados, w, nome, t => l.t === 'contra' ? /gol contra/i.test(t) : /gol|marca/i.test(t) && !NAO.test(t), { solta: total[a.id] === 1 });
      const g = { ...e, pl: l.pl, v }; g.tx = frase(v, l.tx, s, times); E.push(g); dados.set(g, [l.tx, s]); continue;
    }
    if (l.t === 'anulado' || l.t === 'perdido') { const v = acha(clipes, usados, w, nome, t => l.t === 'perdido' ? /p[êe]nalti/i.test(t) : /anulad|invalid/i.test(t)); E.push({ ...e, v, tx: (v && titulo(v.headline, times)) || (l.t === 'perdido' ? '' : l.sub === 'var' ? 'Anulado pelo VAR.' : l.imp ? `Impedimento de ${l.imp}.` : 'Anulado pelo árbitro.') }); continue; }
    if (l.t === 'vm') { const v = acha(clipes, usados, w, nome, t => /expuls|vermelho/i.test(t)), mo = motivo(l.tx); E.push({ ...e, v, tx: (v && titulo(v.headline, times)) || (l.seg ? `2º amarelo${mo}.` : mo ? `Vermelho${mo}.` : '') }); continue; }
    if (l.t === 'am') E.push(e);
  }
  for (const [e, v] of semNome(clipes, usados, d, E, c)) { e.v = v; e.tx = frase(v, ...dados.get(e), times); }
  // Quase gol: bola na trave e lance que ganhou clipe. Defesa comum fica nos Números.
  const casa = d.header.competitions[0].competitors.find(x => x.homeAway === 'home').team.displayName, vis = new Set();
  for (const { play: k } of d.commentary || []) {
    if (!k || vis.has(k.id) || k.period?.number > 4) continue; vis.add(k.id); const n = k.participants?.[0]?.athlete?.displayName, tr = /woodwork/.test(k.type?.type || ''); if (!n || !(tr || /on-target|off-target/.test(k.type?.type || ''))) continue;
    const g = (k.text?.match(/ by (.+?) \(/) || [])[1], w = H(k.wallclock), v = acha(clipes, usados, w, [sob(n), g && !/Assisted by/.test(k.text.slice(0, k.text.indexOf(g))) ? sob(g) : ''], t => /salva|defesa|trave|quase|perdid|desperdi|seria um|evita|defende|tinta/i.test(t), { ate: 8 }); if (!v && !tr) continue;
    const m = k.clock?.displayValue || '', q = E.findIndex(x => (w && x.w ? x.w > w : min(x.m) > min(m)) && !(x.t === 'fim')), e = { t: 'quase', i: k.team?.displayName === casa ? 0 : 1, m, w, n, v, tx: v ? titulo(v.headline, times) : `${n} ${chute(k)}` };
    const f = E.findIndex(x => x.t === 'fim'); E.splice(q < 0 ? f < 0 ? E.length : f : q, 0, e);
  }
  return E.reverse();
}
// Vídeo de melhores momentos da ESPN Brasil. A etiqueta dela também vai em corte curto, só com os gols e em reação, então valem juntos o nome ou o título, a duração e a hora.
export function melhores(vs, inicio) {
  const v = vs.filter(x => { const q = (H(x.originalPublishDate) - H(inicio)) / MIN, n = x.nome || ''; return x.duration >= 120 && x.duration <= 600 && q > 90 && q < 2880 && (/final[_ ]?game[_ ]*hi/i.test(n) || /melhores momentos/i.test(x.headline)) && !/react|coletiva|gols|curto|rodada/i.test(n) && !/rea[çc]|coletiva|rodada/i.test(x.headline); });
  return v.sort((a, b) => b.duration - a.duration)[0] || null;
}
export const lista = v => v.length < 2 ? v.join('') : v.slice(0, -1).join(', ') + ' e ' + v.at(-1);
