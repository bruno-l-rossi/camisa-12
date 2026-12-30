// Narração dos lances. Gol com clipe usa o título da ESPN Brasil; sem clipe, a frase sai por regra do texto fixo da ESPN em inglês.
const PE = { 'right footed shot': 'com a direita', 'left footed shot': 'com a esquerda', header: 'de cabeça' };
const LADO = { left: 'esquerd', right: 'direit' };
function deOnde(t) {
  const z = (t.match(/ from (outside the box|very close range|long range|more than \d+ yards|a difficult angle(?: and long range)? on the (?:left|right)|the (?:centre|left side|right side) of the (?:six yard )?box)/) || [])[1]; if (!z) return '';
  const l = LADO[(z.match(/left|right/) || [])[0]];
  return /outside/.test(z) ? 'de fora da área' : /very close/.test(z) ? 'de muito perto' : /difficult/.test(z) ? `quase sem ângulo, pela ${l}a` : /long range|yards/.test(z) ? 'de longe' : /six yard/.test(z) ? (l ? `da pequena área, pela ${l}a` : 'da pequena área') : l ? `do lado ${l}o da área` : 'do meio da área';
}
function praOnde(t) {
  const m = t.match(/(?:to|in) the (top|bottom) (left|right) corner/); if (m) return m[1] === 'top' ? `no ângulo ${LADO[m[2]]}o` : `no canto ${LADO[m[2]]}o baixo`;
  return /(?:high|top) centre of the goal/.test(t) ? 'no alto do gol' : /centre of the goal/.test(t) ? 'no meio do gol' : '';
}
const pe = t => PE[(t.match(/right footed shot|left footed shot|header/) || [])[0]] || '', junta = v => v.filter(Boolean).join(' ');
// Chute que não entrou: só os que foram no gol, na trave ou passaram perto. A frase continua o nome do jogador.
export function chute(p) {
  const t = p.text || '', k = p.type?.type || '', z = deOnde(t), c = praOnde(t), como = junta([/header/.test(t) ? 'cabeceia' : `bate ${pe(t)}`.trim(), z, /direct free kick/.test(t) ? 'em cobrança de falta' : '']) + (z.includes(',') ? ',' : '');
  if (/woodwork/.test(k)) return `${como} e acerta ${/hits the bar/.test(t) ? 'o travessão' : /left post/.test(t) ? 'a trave esquerda' : /right post/.test(t) ? 'a trave direita' : 'a trave'}.`;
  if (/on-target/.test(k)) { const g = (t.match(/ by (.+?) \(/) || [])[1]; return g && !(/de fora|de longe/.test(z) && c === 'no meio do gol') ? `${como} e ${g} defende${c ? ' ' + c : ''}.` : ''; } // de longe e no meio do gol é defesa fácil: fica de fora
  if (/off-target/.test(k)) { const l = (t.match(/is close, but misses to the (left|right)/) || [])[1], a = (t.match(/misses the top (left|right) corner/) || [])[1]; return a ? `${como} e a bola passa perto do ângulo ${LADO[a]}o.` : l ? `${como} e a bola passa perto, à ${LADO[l]}a.` : /just a bit too high/.test(t) ? `${como} e a bola passa pouco acima do gol.` : ''; }
  return '';
}
export const motivo = t => /bad foul/.test(t || '') ? ' por falta' : /handball/.test(t || '') ? ' por mão na bola' : /dissent|argu/.test(t || '') ? ' por reclamação' : '';
// Sobrenome com as partículas (Mac Allister, van Dijk, Le Fée) e nome abreviado (D. Calvert-Lewin). Nome de 1 palavra fica inteiro.
const PART = /^(mac|le|la|el|al|de|da|dos|do|van|der|den|von|di|del|ter|ben|ta)$/i;
export function sobre(n) { const w = (n || '').split(' '); let i = w.length - 1; while (i > 1 && PART.test(w[i - 1])) i--; return w.slice(i).join(' '); }
export const breve = n => { const s = sobre(n); return s && s !== n ? `${[...n][0]}. ${s}` : n; };
// Sobrenome que não identifica ninguém sozinho (João Pedro, Pedro Neto) fica com o nome inteiro.
export const raso = s => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ø/g, 'o').replace(/[^a-z0-9]+/g, ' ').trim();
export const sob = n => /(^| )(pedro|neto|junior|jr|filho|gomes|silva|santos|henrique|gabriel)$/.test(raso(sobre(n))) ? n : sobre(n);
// Gol por regra. `s`: placar depois do gol, se o time esteve atrás, quantos gols o autor já fez e há quantos minutos ele entrou. `tit`: título do clipe, que ganha só o que ele não conta.
export function gol(t = '', s, tit) {
  const n = ['', '', 'segundo', 'terceiro', 'quarto', 'quinto', 'sexto', 'sétimo'][s.meu] || s.meu + 'º', c = s.meu + s.dele === 1 ? 'Abre o placar' : s.meu === s.dele ? 'Empata' : s.meu < s.dele ? 'Diminui' : s.meu === s.dele + 1 ? s.atras ? 'Vira o jogo' : 'Recoloca o time na frente' : s.meu === s.dele + 2 ? 'Amplia' : `Faz o ${n}`;
  if (s.contra) return tit ? '' : `${c} com um gol contra.`;
  const k = /converts the penalty/.test(t) ? 'de pênalti' : /free kick/.test(t) ? 'de falta' : /header/.test(t) ? 'de cabeça' : /left footed/.test(t) ? 'de canhota' : /right footed/.test(t) ? 'de direita' : '', o = /outside the box|long range|yards/.test(t) ? 'de fora da área' : /very close range/.test(t) ? 'de muito perto' : /difficult angle/.test(t) ? 'quase sem ângulo' : '', es = /following a corner/.test(t);
  const a = (t.match(/Assisted by (.+?)(?: with an? [a-z ]+)?(?: following [a-z ]+)?\.(?=$|\s*Goal )/) || [])[1], p = !a ? es ? 'depois de escanteio' : /set piece situation/.test(t) ? 'em bola parada' : '' : /with a cross/.test(t) ? `no ${es ? 'escanteio' : 'cruzamento'} de ${a}` : /through ball/.test(t) ? `lançado por ${a}` : /headed pass/.test(t) ? `no passe de cabeça de ${a}` : `no passe de ${a}`;
  const j = raso(tit), ja = x => x && !(j && [/penalti/, /falta/, /cabec/, /canhota|esquerda/, /direita/, /fora da area/].some(r => r.test(raso(x)) && r.test(j)) || j && a && x === p && j.includes(raso(sob(a))));
  const q = [k, o, p, /fast break/.test(t) ? 'em contra-ataque' : ''].filter(ja).join(', '), M = x => x[0].toUpperCase() + x.slice(1);
  if (tit) return q ? M(q) + '.' : '';
  const e = s.autor > 1 ? ` É o ${s.autor}º dele no jogo.` : s.entrou > 0 && s.entrou <= 20 ? ` Entrou ${s.entrou} min antes.` : '';
  return `${c}${q ? (k && !/^Faz|^Rec/.test(c) ? ' ' : ', ') + q : ''}.${e}`;
}
// Título da ESPN Brasil sem o que a tela já mostra: time, campeonato e chamada pro vídeo.
const COMUM = /^(golaço|seria|salva|trave|grande|defesa|virada|quase|brasileiro|perdeu|estrela|incrível|marca|empata|gol)$/i;
export function titulo(t, times) {
  const ts = times.map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  t = t.replace(new RegExp(`^gol (?:brasileiro )?(?:do|da|de|para o|no) (?:${ts})! `, 'i'), '').replace(new RegExp(`^golaço d[oa] (?:${ts})! `, 'i'), 'Golaço! ').replace(/^(gol anulado|[^!]*expuls[oa][^!]*)! /i, '').replace(/[;,.:] ?veja.*$/i, '').replace(/ (?:na|pela|no|pelo) (?:Premier League|Copa da Liga In\S+|FA Cup|Copa da Inglaterra|Champions League|Brasileirão|Paulistão|Paulista|Libertadores)(?= |$|[,;.])/gi, '').replace(new RegExp(` (?:contra o|contra a|contra|no) (?:${ts})(?=$|[ ,;])`, 'g'), '');
  t = t.replace(/^[^a-zà-ú]{6,}!/, x => x.toLowerCase().replace(/(^| )([\p{L}-]{4,})/gu, (_, a, b) => a + (COMUM.test(b) ? b : b[0].toUpperCase() + b.slice(1)))).trim();
  return t ? t[0].toUpperCase() + t.slice(1) + (/[.!?]$/.test(t) ? '' : '.') : '';
}
