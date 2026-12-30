import * as D from './dados.js';
import * as A from './avisos.js';
import { FOTOS } from './fotos.js';
import { linhas, oficiais, curto, entrou } from './campo.js';
import { comAnulados } from './lances.js';
import { destaque } from './destaque.js';
import { TIMES, LIGAS } from './times.js';
import * as E from './escolhas.js';
import * as P from './perguntas.js';
import * as M from './mata.js';
import { nomeFase } from './chave.js';
import { deslize } from './gestos.js';
const $ = s => document.querySelector(s), tela = $('#tela');
const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' })[c]);
const TZ = 'America/Sao_Paulo', fmt = o => { const f = new Intl.DateTimeFormat('pt-BR', { timeZone: TZ, ...o }); return d => f.format(new Date(d)); };
const hora = fmt({ hour: '2-digit', minute: '2-digit' }), dia = fmt({ day: '2-digit', month: '2-digit' }), sem = d => fmt({ weekday: 'short' })(d).replace('.', ''), ext = fmt({ day: 'numeric', month: 'long' }), chave = fmt({ dateStyle: 'short' });
const quando = d => { const f = Math.round((Date.parse(chave(d).split('/').reverse().join('-')) - Date.parse(chave(Date.now()).split('/').reverse().join('-'))) / 864e5); return f === 0 ? 'Hoje' : f === 1 ? 'Amanhã' : f === -1 ? 'Ontem' : `${sem(d)} ${dia(d)}`; };
// Escudo do time. O do Capivariano não existe na ESPN e fica aqui; os outros que faltarem viram um círculo com a sigla.
const semEsc = new Set(), LOCAL = { 17635: 'logos/17635.png' };
const sigla = (id, t) => `<span class="sg" style="width:${t}px;height:${t}px;font-size:${Math.max(12, Math.round(t * .32))}px" aria-hidden="true">${h(D.nomeId(id).replace(/^(EC|AE|CA|AA|SE) /, '').slice(0, t < 28 ? 1 : 3).toUpperCase())}</span>`;
const esc = (id, t = 24) => semEsc.has(String(id)) ? sigla(id, t) : `<img class="e" alt="" width="${t}" height="${t}" loading="lazy" data-esc="${h(id)}" src="${LOCAL[id] || `https://a.espncdn.com/combiner/i?img=/i/teamlogos/soccer/500/${encodeURIComponent(id)}.png&h=${t * 3}&w=${t * 3}`}">`;
const S = p => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const I = {
  inicio: S('<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>'), jogo: S('<rect x="3" y="5" width="18" height="14" rx="1"/><path d="M12 5v14"/><circle cx="12" cy="12" r="3"/>'),
  tabela: S('<path d="M4 6h16M4 12h16M4 18h16"/>'), numeros: S('<path d="M5 20v-8M12 20V4M19 20v-5"/>'), esq: S('<path d="M15 5l-7 7 7 7"/>'), dir: S('<path d="M9 5l7 7-7 7"/>'),
  bola: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#fff" stroke="#0B1550" stroke-width="2"/><path fill="#0B1550" d="M12 7l4.5 3.3-1.7 5.3H9.2l-1.7-5.3z"/><path stroke="#0B1550" stroke-width="1.7" d="M12 7V2.500M16.500 10.300l4.600-1.600M14.800 15.600l2.900 4M9.200 15.600l-2.900 4M7.500 10.300L2.900 8.700"/></svg>',
  contra: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#fff" stroke="#D3122F" stroke-width="2"/><path fill="#D3122F" d="M12 7l4.500 3.300-1.700 5.300H9.200l-1.700-5.300z"/></svg>',
  passe: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" style="stroke:var(--link)" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round" d="M3 19c3-9 9-12 17-12M14 2.500L20.500 7 15 12.500"/></svg>',
  sai: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="#C42B2B" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="M12 4v16M5 13l7 7 7-7"/></svg>',
  entra: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="#16803C" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="M12 20V4M5 11l7-7 7 7"/></svg>',
  troca: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="#16803C" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round" d="M8 20V5M3.500 9.500L8 5l4.500 4.500"/><path fill="none" stroke="#C42B2B" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round" d="M17 4v15M12.500 14.500L17 19l4.500-4.500"/></svg>',
  sino: S('<path d="M6 15v-5a6 6 0 0 1 12 0v5l1.8 2.3H4.2zM10 20.3h4"/>'), mudo: S('<path d="M6 15v-5a6 6 0 0 1 9-5.2M18 10v5l1.8 2.3H8M10 20.3h4M4.500 4.500l15 15"/>'),
  conf: S('<path d="M10.6 5.9L10.7 3.8L13.3 3.8L13.4 5.9L15.3 6.7L16.9 5.3L18.7 7.1L17.3 8.7L18.1 10.6L20.2 10.7L20.2 13.3L18.1 13.4L17.3 15.3L18.7 16.9L16.9 18.7L15.3 17.3L13.4 18.1L13.3 20.2L10.7 20.2L10.6 18.1L8.7 17.3L7.1 18.7L5.3 16.9L6.7 15.3L5.9 13.4L3.8 13.3L3.8 10.7L5.9 10.6L6.7 8.7L5.3 7.1L7.1 5.3L8.7 6.7z"/><circle cx="12" cy="12" r="2.6"/>'),
  x: S('<path d="M6 6l12 12M18 6L6 18"/>'), am: '<i class="am"></i>', vm: '<i class="vm"></i>' };
const COMP = { 'English Premier League':'Premier League','English FA Cup':'FA Cup','English Carabao Cup':'Copa da Liga','UEFA Champions League':'Champions League','UEFA Europa League':'Europa League','UEFA Conference League':'Conference League', 'Brazilian Campeonato Paulista':'Paulista', 'Brazilian Serie A':'Brasileirão', 'CONMEBOL Libertadores':'Libertadores', 'CONMEBOL Sudamericana':'Sul-Americana', 'CONMEBOL Recopa':'Recopa', 'Brazilian Supercopa Rei':'Supercopa', 'FIFA Intercontinental Cup':'Intercontinental' };
const comp = n => COMP[n] || n;
const ord = n => n + 'º', sg = n => n > 0 ? '+' + n : String(n).replace('-', '−');
const erro = '<p class="vazio">Não consegui buscar os dados agora. Tento de novo sozinho em instantes.<button data-tenta="1">Tentar agora</button></p>', busca = `<div class="esq"><p class="sr" role="status">Buscando os dados…</p>${'<div><i></i><span><i></i><i></i></span></div>'.repeat(6)}</div>`;
const pre = j => j.s === 'pre', min = (r, st = '') => /HALFTIME/.test(st) ? 'Intervalo' : /SHOOTOUT/.test(st) ? 'Pênaltis' : r || 'Ao vivo';
const forma = v => `<span class="fm">${v.map(r => `<i class="${r}">${r}</i>`).join('')}</span>`;
const topo = (t, p = '', v = false) => `<header class="topo curto">${v ? volta() : ''}<h1>${t}</h1>${p ? `<p>${p}</p>` : ''}</header>`;
const volta = () => `<button class="volta" data-volta aria-label="Voltar">${I.esq}</button>`;
const abas = (op, at, k, ch = true) => `<div class="abas ${ch ? 'cheia' : ''}" role="group">${op.map(([v, n]) => `<button data-${k}="${v}" aria-pressed="${v === at}">${n}</button>`).join('')}</div>`;

let rod = null, ini = 'time', tudo = {}, aba = null, lado = 'geral', modo = 'jog', cat = 'goals', catT = 'totalGoals', chel = [], tab = [], posBr = null, camp = null, parte = null, conf = null, copasEm = 0;

/* ---------- início ---------- */
const status = j => D.parado(j) ? D.rotulo(j.st) : j.s === 'in' ? `<span class="on">${h(min(j.r, j.st))}</span>` : null;
// No mata-mata decidido nos pênaltis, eles vão entre parênteses e quem perdeu fica apagado.
function linha(j) {
  const m = D.mudo(j.id), p = m || pre(j) || D.semJogo(j.st), [k, q] = (!p && j.pen || '').split('-'), pn = x => x ? `<small>(${h(x)})</small> ` : '', g = (a, b, c, d) => !m && j.ok && (a < b || a === b && +c < +d) ? 'p' : '';
  return `<a class="jg ${[j.h.id, j.a.id].includes(D.eu) ? 'che' : ''}" href="#/jogo/${j.id}"><span class="qd"><b>${(!m && status(j)) || (j.tv ? hora(j.d) : 'A definir')}</b>${sem(j.d)} ${dia(j.d)}</span>
<span class="ts"><span class="${g(j.gh, j.ga, k, q)}">${esc(j.h.id, 22)}${h(j.h.n)}</span><span class="${g(j.ga, j.gh, q, k)}">${esc(j.a.id, 22)}${h(j.a.n)}</span></span>
<span class="gs ${j.s === 'in' && !m ? 'on' : ''}">${m ? `<span class="mu">${I.mudo}<span class="sr">Jogo silenciado</span></span>` : p ? '' : `<div class="${g(j.gh, j.ga, k, q)}">${pn(k)}${j.gh}</div><div class="${g(j.ga, j.gh, q, k)}">${pn(q)}${j.ga}</div>`}</span></a>`;
}
function posicao() {
  if (!D.time.completo) return posBr ? `<a class="pos" href="#/tabela"><b>${ord(posBr.pos)}</b><span>${posBr.pt} ponto${posBr.pt === 1 ? '' : 's'} em ${posBr.j} jogo${posBr.j === 1 ? '' : 's'}.<br>${LIGAS[posBr.l]} de ${posBr.ano}${posBr.fim ? ', encerrado' : ''}.</span></a>` : '';
  const c = tab.find(t => t.id === D.eu); if (!c) return '';
  const alvo = c.pos === 1 ? tab[1] : c.pos <= 4 ? tab[0] : tab[3], d = Math.abs(alvo.pt - c.pt), pts = n => `${n} ponto${n === 1 ? '' : 's'}`;
  const f = c.pos === 1 ? `${d ? pts(d) + ' à frente' : 'Empatado em pontos'} do ${h(alvo.n)}, o 2º.` : d ? `A ${pts(d)} do ${h(alvo.n)}, o ${ord(alvo.pos)}.` : `Mesmos pontos do ${h(alvo.n)}, o ${ord(alvo.pos)}.`;
  return `<a class="pos" href="#/tabela"><b>${ord(c.pos)}</b><span>${pts(c.pt)} em ${c.j} jogos.<br>${f}</span></a>`;
}
// 1 linha por jogo do time: dia, adversário e a hora ou o placar.
function linhaTime(x) {
  const c = x.h.id === D.eu, o = c ? x.a : x.h, [p, q] = c ? [x.gh, x.ga] : [x.ga, x.gh], pn = !pre(x) && x.pen ? `, pênaltis ${h(c ? x.pen : x.pen.split('-').reverse().join('-'))}` : '';
  const hj = pre(x) && quando(x.d) === 'Hoje';
  return `<a class="lj ${hj ? 'hoje' : ''}" href="#/jogo/${x.id}"><span class="qd">${hj ? '<b>Hoje</b>' : `${sem(x.d)}<br>`}${dia(x.d)}</span>${esc(o.id, 30)}<span><b>${h(o.n)}</b><small>${c ? 'Casa' : 'Fora'}, ${h(comp(x.lg))}${pn}${pre(x) && D.mudo(x.id) ? ', silenciado' : ''}</small></span>${pre(x) ? `<b class="v">${x.tv ? hora(x.d) : 'A definir'}</b>` : `<span class="v"><b>${p}-${q}</b>${forma([p > q ? 'V' : p === q ? 'E' : 'D'])}</span>`}</a>`;
}
const blocoTime = (t, k, v, dica = '') => v.length ? `<div class="tit"><h2>${t}</h2>${v.length > 3 ? `<button data-tudo="${k}" aria-expanded="${!!tudo[k]}">${tudo[k] ? 'Ver menos' : `Ver os ${v.length}`}<span class="sr"> em ${t}</span></button>` : ''}</div>${dica}${(tudo[k] ? v : v.slice(0, 3)).map(linhaTime).join('')}` : '';
// Sino e engrenagem. O sino some quando o endereço ou o navegador não tem aviso.
const cantos = () => `${A.sino() ? `<button class="sino" data-janela="avisos" aria-label="Avisos: ${h(P.rotuloAvisos(A.times()))}">${A.aceso() ? I.sino : I.mudo}</button>` : ''}<button class="sino tt" data-janela="conf" aria-label="Configurações">${I.conf}</button>`;
function topoJogo(j) {
  const m = D.mudo(j.id), lado = t => `<span class="dt"><i>${esc(t.id, 46)}</i>${h(t.n)}</span>`, onde = j.h.id === D.eu ? 'em casa' : 'fora de casa';
  const sil = !m && !j.ok && Date.parse(j.d) - Date.now() <= 864e5, hr = m || pre(j);
  return `<div class="topo baixo barra">${cantos()}<h1 class="sr">${h(j.h.n)} x ${h(j.a.n)}</h1><a class="cap" href="#/jogo/${j.id}"><p>${!m && j.s === 'in' ? `<span class="vivo">${h(min(j.r, j.st))}</span>` : `${pre(j) && quando(j.d) === 'Hoje' ? '<span class="hj">Hoje</span>' : `${pre(j) ? 'Próximo' : 'Último'}: ${quando(j.d).toLowerCase()},`} ${m ? 'silenciado' : pre(j) && !j.tv ? 'horário a definir' : onde}`}</p>
<div class="duelo">${lado(j.h)}<b class="${hr ? 'h' : ''}">${hr ? (j.tv ? hora(j.d) : 'x') : `${j.gh}-${j.ga}`}</b>${lado(j.a)}</div>${j.pen && !hr ? `<p class="pn">Pênaltis: ${h(j.pen)}</p>` : ''}</a>${sil ? `<button class="pil" data-mudo="${h(j.id)}">${I.mudo}Silenciar este jogo</button>` : ''}</div>`;
}
// `so`: só o miolo de uma das 2 abas, pra aparecer ao lado enquanto o dedo desliza.
function inicio(so) {
  const v0 = D.semPista(chel).filter(j => !D.parado(j)), j = destaque(v0, D.mudo), rs = D.rodadas(), ks = Object.keys(rs).map(Number).sort((a, b) => a - b), at = D.rodadaAtual(rs);
  const vazia = !ks.length; // a tabela do ano seguinte ainda não saiu: mostra a agenda do time assim mesmo
  if (vazia && !(D.atualizado && chel.length)) return `<header class="topo curto">${cantos()}<h1>Camisa 12</h1></header><div class="folha">${falhou ? erro : busca}</div>`;
  const velho = !falhou && Date.now() - D.atualizado > 12e4; // placar guardado de jogo rolando não aparece: espera o de agora
  const vivos = velho ? 0 : (rs[at] || []).filter(x => x.s === 'in' && !D.mudo(x.id)).length, bt = (k, t) => `<button data-ini="${k}" aria-pressed="${ini === k}">${t}</button>`;
  const miolo = k => `${k === 'time' ? inicioTime(v0) : vazia ? `<p class="vazio">A tabela de ${D.temporada(D.liga())} do campeonato ainda não saiu.</p>` : velho && rs[rod && rs[rod] ? rod : at].some(D.quente) ? busca : inicioRodada(rs, ks, at)}
<p class="nota">Horário de Brasília. Atualizado ${!D.atualizado ? 'às --:--' : chave(D.atualizado) === chave(Date.now()) ? `às ${hora(D.atualizado)}` : `em ${dia(D.atualizado)}, ${hora(D.atualizado)}`}.</p>`; if (so) return miolo(so);
  return `${j ? topoJogo(j) : `<header class="topo curto">${cantos()}<h1>Camisa 12</h1></header>`}
<div class="folha"><div class="abas cheia" role="group">${bt('time', h(D.time.n))}${bt('rodada', `${vazia ? 'Rodada' : D.nomeRodada(at)}${vivos ? `<em>${vivos}<span> ao vivo</span></em>` : ''}`)}</div><div class="palco"><div class="sub">${miolo(ini)}</div></div></div>`;
}
// Os próximos incluem o jogo do topo, e os resultados também.
function inicioTime(v) {
  if (!chel.length) return falhou ? erro : busca; // a agenda chega depois da rodada
  const prox = v.filter(x => pre(x) && Date.parse(x.d) > Date.now() - 36e5).slice(0, 6), res = v.filter(x => x.ok && !D.mudo(x.id)).reverse().slice(0, D.time.completo ? 99 : 20);
  return `${posicao()}${convite()}${A.estado === 'ligado' || A.recusou() ? '' : avisos()}${blocoTime('Próximos', 'p', prox)}${prox.length && res.length ? '<div class="vao"></div>' : ''}${blocoTime('Resultados', 'r', res, `<p class="dica">Gols do ${h(D.time.n)} primeiro</p>`)}`;
}
function inicioRodada(rs, ks, at) {
  const r = rod && rs[rod] ? rod : at, v = rs[r], i = ks.indexOf(r);
  const d0 = v[0].d, d1 = v.at(-1).d, mes = fmt({ month: 'long' }), per = chave(d0) === chave(d1) ? ext(d0) : `${mes(d0) === mes(d1) ? fmt({ day: 'numeric' })(d0) : ext(d0)} a ${ext(d1)}`;
  return `<div class="rod"><button class="seta" data-rod="${ks[i - 1] || ''}" ${i ? '' : 'disabled'} aria-label="Rodada anterior">${I.esq}</button><div><h2>${D.nomeRodada(r)}</h2><p>${D.time.completo ? '' : `${LIGAS[D.liga()]}, `}${per}</p></div><button class="seta" data-rod="${ks[i + 1] || ''}" ${i < ks.length - 1 ? '' : 'disabled'} aria-label="Próxima rodada">${I.dir}</button></div>
${r !== at ? `<button class="atual" data-rod="${at}">Voltar à rodada atual</button>` : ''}${v.map(linha).join('')}`;
}

// Convite pra pôr o app na tela inicial, pra quem abriu pelo navegador. No Android, o Chrome avisa que dá pra instalar (index.html guarda o pedido dele).
function convite() {
  const ios = A.falta(); if (E.dispensou || A.instalado() || !(ios || window.instala)) return '';
  return `<div class="cx conv"><span><b>Coloque o Camisa 12 na tela inicial</b><small>${ios ? 'Toque em Compartilhar e em Adicionar à Tela de Início. No iPhone, os avisos só chegam por lá.' : 'Abre pelo ícone e em tela cheia.'}</small></span><button class="xis" data-dispensa aria-label="Dispensar o convite">${I.x}</button>${ios ? '' : '<button data-instala>Instalar</button>'}</div>`;
}
addEventListener('instala', () => { ultimo = ''; desenha(); });
addEventListener('appinstalled', () => { window.instala = null; ultimo = ''; desenha(); recado('Instalado. Abra pelo ícone na tela inicial.'); });
// Cartão de avisos, só pra quem ainda não ligou nem disse que não quer. Some quando o endereço não tem o serviço.
const IMPEDE = { instalar: ['Avisos', 'No iPhone, primeiro coloque o app na Tela de Início: Compartilhar, Adicionar à Tela de Início. Depois abra por lá.'], bloqueado: ['Avisos bloqueados', 'Libere as notificações deste app nos ajustes do celular.'] };
function avisos() {
  if (A.estado === 'instalar') return ''; // o convite já explica
  const t = IMPEDE[A.estado] || (A.estado && ['Avisos', `Escalação, gols e fim de jogo do ${D.time.n}, ou o campeonato inteiro.`]);
  return t ? `<div class="cx">${I.mudo}<span><b>${t[0]}</b><small>${t[1]}</small></span>${IMPEDE[A.estado] ? '' : '<button data-janela="avisos">Escolher</button>'}</div>` : '';
}

/* ---------- time, avisos e tema ---------- */
// 1ª abertura: 3 perguntas, 1 por tela. Depois, só o time, e só pra quem desligou o "lembrar".
const etapas = () => E.feito ? ['time'] : ['time', ...(A.pode() ? ['avisos'] : []), 'tema'];
let passo = !E.feito ? E.time ? 'avisos' : 'time' : E.lembra ? '' : 'time', era = 0, avAberto = null, avDiz = '';
if (passo && !etapas().includes(passo)) passo = 'tema';
const abreLista = () => { if (passo === 'avisos' && !A.falta()) A.rascunho(); }; abreLista();
D.escolheTime(E.time);
// Quem chega pelo toque num aviso vê o jogo primeiro.
const perguntando = () => !!passo && !(E.feito && rota().a === 'jogo' && rota().b);
const escuro = matchMedia('(prefers-color-scheme:dark)');
function cores() {
  const R = document.documentElement; R.dataset.time = E.time || ''; R.dataset.tema = E.tema === 'auto' ? escuro.matches ? 'escuro' : 'claro' : E.tema;
  document.body.toggleAttribute('data-esc', perguntando()); $('meta[name=theme-color]').content = getComputedStyle(R).getPropertyValue(perguntando() ? '--folha' : '--topo').trim();
}
escuro.addEventListener('change', cores);
const agoraE = () => ({ passo, time: E.time, tema: E.tema, lembra: E.lembra, feito: E.feito, etapas: etapas(), nivel: A.nivelDe, iphone: A.falta() }), util = () => ({ esc, I });
let trocou = 0; // hora em que a pergunta mudou
function vai(p) {
  if (p !== passo) trocou = Date.now(); passo = p; abreLista(); if (!p && !E.feito) E.termina();
  desenha(true).then(() => { scrollTo(0, 0); (perguntando() ? $('.esco h1') : $('.topo .tt'))?.focus({ preventScroll: true }); }); ciclo();
}
function poeTime(k) {
  const muda = k !== E.time || !chel.length; E.poeTime(k); D.escolheTime(k); if (!muda) return;
  era++; chel = []; tab = []; posBr = null; rod = null; ini = 'time'; tudo = {}; lado = 'geral'; modo = 'jog'; cat = 'goals'; catT = 'totalGoals'; camp = null; parte = conf = null; copasEm = 0; gT = null; gC = null; gSel = null; spoiler = false; cheio = 0; falhou = false; ultimo = ''; abreGuardado();
}
// Mostra na hora o que ficou no celular; a busca vem por trás e corrige.
function abreGuardado() { const g = E.time && D.guardado(); if (g) { chel = g.agenda; tab = g.tab; posBr = g.pos; } }
// Janelas que sobem de baixo: sino e engrenagem.
let qual = '';
function janela(k) {
  const j = $('#janela'), y = j.scrollTop; if (!j.open) avDiz = ''; qual = k; j.innerHTML = k === 'conf' ? P.janelaConf(agoraE(), util()) : P.janelaAvisos(agoraE(), util(), IMPEDE[A.estado], avDiz); j.scrollTop = y;
  j.setAttribute('aria-label', k === 'conf' ? 'Configurações' : 'Avisos'); if (!j.open) { j.showModal(); (k === 'conf' && j.querySelector('[aria-pressed=true]') || j.querySelector('button')).focus({ preventScroll: true }); }
}
// O destaque acompanha os botões se a tela mudar de tamanho ou o sino aparecer depois.
function guia() {
  const g = $('#guia'), bs = [...document.querySelectorAll('.topo [data-janela]')]; if (!E.guia || perguntando() || rota().a !== 'inicio' || !bs.length || document.querySelector('dialog[open]:not(#guia)')) return;
  const x = P.guia(util(), bs.length > 1 && (A.aceso() ? I.sino : I.mudo)); if (guia.x !== x) g.innerHTML = guia.x = x;
  if (!g.open) { scrollTo(0, 0); g.showModal(); }
  const r = bs.map(b => b.getBoundingClientRect()), l = Math.min(...r.map(q => q.left)), d = Math.max(...r.map(q => q.right)), f = $('.foco').style; f.left = l + 'px'; f.top = r[0].top + 'px'; f.width = d - l + 'px'; f.height = r[0].height + 'px';
  $('.dica1').style.top = r[0].bottom + 16 + 'px';
}
$('#guia').addEventListener('close', () => { E.viuGuia(); }); addEventListener('resize', () => $('#guia').open && guia());
// Janela dos campeonatos de 1 time, por cima da lista do sino ou da 1ª abertura.
function janelaTime(k) {
  const j = $('#doTime'), y = j.scrollTop; avAberto = k; j.innerHTML = P.janelaTime(agoraE(), util(), k, avDiz); j.scrollTop = y;
  j.setAttribute('aria-label', `Avisos do ${TIMES[k].n}`); if (!j.open) { j.showModal(); j.querySelector('h2').focus({ preventScroll: true }); }
}
$('#doTime').addEventListener('close', () => { const k = avAberto; avAberto = null; $(`${qual ? '#janela ' : ''}[data-abre="${k}"]`)?.focus({ preventScroll: true }); });
const refaz = foco => { if (qual) janela(qual); if (avAberto) janelaTime(avAberto); $(`${avAberto ? '#doTime' : '#janela'} ${foco}`)?.focus({ preventScroll: true }); };
// Troca na lista de avisos. Na 1ª abertura ela é rascunho e só vale no Confirmar; no sino, vale na hora.
function mudaAvisos(foco) {
  if (perguntando()) { if (avAberto) refaz(foco); return desenha().then(() => { if (!avAberto) $(foco)?.focus({ preventScroll: true }); }); }
  avDiz = ''; const p = A.aplica(); refaz(foco);
  p.then(t => { if (t === null) return; avDiz = t; if (qual === 'avisos') { const f = document.activeElement?.closest('dialog'); f ? refaz(foco) : (janela(qual), avAberto && janelaTime(avAberto)); } else recado(t); ultimo = ''; desenha(); });
}
const mandaAvisos = () => A.aplica().then(t => { recado(t); ultimo = ''; desenha(); });
$('#janela').addEventListener('close', () => { const q = qual; qual = ''; if (perguntando()) return; $(`.topo [data-janela="${q}"]`)?.focus({ preventScroll: true }); });
const silencio = (id, sim) => sim ? `<div class="cx">${I.mudo}<span><b>Jogo silenciado</b><small>Placar, lances e avisos ficam escondidos quando a bola rolar.</small></span><button data-som="${h(id)}">Reativar</button></div>` : `<div class="cx">${I.mudo}<span><b>Vai ver depois?</b><small>Silencie pra não levar spoiler no app nem nos avisos.</small></span><button data-mudo="${h(id)}">Silenciar</button></div>`;

/* ---------- jogo ---------- */
const TIPO = k => { const t = k.type?.type || ''; return k.anulado ? 'anulado' : t === 'own-goal' ? 'contra' : k.scoringPlay ? 'gol' : t.startsWith('penalty') ? 'perdido' : t === 'substitution' ? 'troca' : t.startsWith('yellow') ? 'am' : t.startsWith('red') ? 'vm' : ({ halftime: 'int', 'end-regular-time': 'fim' })[t]; };
const daLiga = d => d.header.league?.slug === 'eng.1' || /premier league/i.test(d.header.league?.name || '');
function lances(d, linha) {
  const c = lados(d), p = [0, 0];
  return comAnulados(d, linha).map(k => {
    const t = TIPO(k); if (!t) return null;
    const i = c[0].id === k.team?.id ? 0 : 1; if (k.scoringPlay) p[i]++;
    const a = (k.participants || []).map(x => ({ id: x.athlete.id, n: x.athlete.displayName }));
    return { t, m: k.clock?.displayValue || '', i, a, pl: p.join('-'), sub: k.anulado || k.type.type, imp: k.impedido, seg: /second yellow/i.test(k.text || '') };
  }).filter(Boolean);
}
const lados = d => ['home', 'away'].map(l => { const c = d.header.competitions[0].competitors.find(x => x.homeAway === l); return { id: c.team.id, n: D.nome(c.team), g: c.score ?? '' }; });
// Tela do jogo: gols, gols anulados, pênaltis perdidos e expulsões à vista, do mais recente pro mais antigo. O resto abre no toque.
const GR = ['gol', 'contra', 'perdido', 'anulado'], sobre = n => (n || '').split(' ').at(-1);
function grande(l, c) {
  const p = l.a[0] || {}, f = FOTOS[p.id], anul = l.t === 'anulado', perd = anul || l.t === 'perdido';
  const sub = l.t === 'contra' ? `Gol contra, a favor do ${h(c[l.i].n)}` : anul ? (l.sub === 'var' ? 'Gol anulado pelo VAR' : l.imp ? `Gol anulado, impedimento de ${h(l.imp)}` : 'Gol anulado pelo árbitro') : perd ? 'Pênalti perdido' : l.sub.includes('penalty') ? 'Gol de pênalti' : l.a[1] ? `Gol, passe de ${h(l.a[1].n)}` : l.sub.includes('free-kick') ? 'Gol de falta' : 'Gol';
  return `<div class="lg ${perd ? 'perd' : ''}"><span class="m">${h(l.m)}</span><span class="ft">${f && !semFoto.has(p.id) ? `<img class="gf" alt="" data-foto="${h(p.id)}" src="${FT}110x140/${f}.png">` : ''}${esc(c[l.i].id, 20)}</span><span><b>${h(p.n || c[l.i].n)}</b><small>${sub}</small><span class="sr"> (${h(c[l.i].n)})</span></span><span class="pl">${perd ? I.contra : l.pl}</span></div>`;
}
function miudo(l, c) {
  const t = `<b>${h(l.a[0]?.n || c[l.i].n)}</b>` + (l.t === 'troca' ? (l.a[1] ? ` no lugar de ${h(sobre(l.a[1].n))}` : ' entrou') : l.t === 'vm' ? ` expulso${l.seg ? ', 2º amarelo' : ''}` : '<span class="sr">, amarelo</span>');
  return `<div class="lc"><span class="m">${h(l.m)}</span>${I[l.t]}<span>${t}<span class="sr"> (${h(c[l.i].n)})</span></span>${esc(c[l.i].id, 16)}</div>`;
}
const qt = (n, a, b) => n ? `${n} ${n === 1 ? a : b}` : '';
// Parte que abre no toque. Fica como a pessoa deixou quando a tela atualiza sozinha.
const abertos = new Set();
const dobra = (k, ic, t, sub, corpo) => `<details class="dob" data-dob="${k}" ${abertos.has(k) ? 'open' : ''}><summary>${ic}<span><b>${t}</b><small>${sub}</small></span>${I.dir}</summary>${corpo}</details>`;
document.addEventListener('toggle', e => { const k = e.target.dataset?.dob; if (k) abertos[e.target.open ? 'add' : 'delete'](k); }, true);
async function vJogo(d, L, c) {
  const V = [...L].reverse(), topo = V.filter(l => GR.includes(l.t) || l.t === 'vm'), resto = V.filter(l => ['troca', 'am'].includes(l.t)), n = k => resto.filter(l => l.t === k).length;
  const st = await vNumeros(d, c), mapa = vChutes(d, c), acabou = d.header.competitions[0].status.type.state === 'post';
  return `${topo.some(l => ['gol', 'contra'].includes(l.t)) ? '' : `<p class="vazio sg">${acabou ? 'Jogo sem gols.' : 'Sem gols até agora.'}</p>`}${topo.map(l => GR.includes(l.t) ? grande(l, c) : miudo(l, c)).join('')}
${resto.length ? dobra('trocas', I.troca, 'Trocas e amarelos', [qt(n('troca'), 'troca', 'trocas'), qt(n('am'), 'amarelo', 'amarelos')].filter(Boolean).join(', '), resto.map(l => miudo(l, c)).join('')) : ''}
<div class="vao"></div>${st}${mapa ? dobra('mapa', I.jogo, 'Mapa de chutes', `De onde saiu cada um dos ${chutes(d).length} chutes`, mapa) : ''}`;
}

const claro = c => { const [r, g, b] = [0, 2, 4].map(i => parseInt(c.slice(i, i + 2), 16)); return r * .299 + g * .587 + b * .114 > 150; };
// Cor da camisa com número branco: escurece aos poucos até o contraste chegar a 4,5.
const camisa = c => {
  if (claro(c)) return `background:#${c};color:#0B1550`;
  const v = [0, 2, 4].map(i => parseInt(c.slice(i, i + 2), 16)), luz = m => v.reduce((t, x, i) => { x = x * m / 255; return t + [.2126, .7152, .0722][i] * (x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); }, 0);
  let m = 1; while (1.05 / (luz(m) + .05) < 4.55) m -= .02;
  return `background:rgb(${v.map(x => Math.round(x * m))});color:#fff`;
};
const cor = r => /^[0-9a-f]{6}$/i.test(r.uniform?.color || '') ? r.uniform.color : /^[0-9a-f]{6}$/i.test(r.team.color || '') ? r.team.color : '1230F5';
function marcas(L) {
  const m = {}; const g = i => m[i] ||= { gol: 0, contra: 0, passe: 0 };
  for (const l of L) { const [a, b] = l.a; if (!a) continue;
    if (l.t === 'gol') { g(a.id).gol++; if (b) g(b.id).passe++; } else if (l.t === 'contra') g(a.id).contra++; else if (l.t === 'am') g(a.id).am = l.m; else if (l.t === 'vm') g(a.id).vm = l.m;
    else if (l.t === 'troca') { Object.assign(g(a.id), { entra: l.m, por: b?.n }); if (b) Object.assign(g(b.id), { sai: l.m, deu: a.n }); } }
  return m;
}
const vezes = (ic, n) => n ? `<span>${ic}${n > 1 ? n : ''}</span>` : '';
let fichas = {};
// Foto do jogador, com o número no canto. Enquanto ela não chega, ou se não existir, fica só o número na cor do uniforme.
const semFoto = new Set(), comFoto = new Set(), FT = 'https://resources.premierleague.com/premierleague25/photos/players/';
function cara(p, k, grande = false) {
  const i = p.athlete.id, st = `style="${camisa(k)}"`;
  return `<span class="cam ${comFoto.has(i) ? 'ft' : ''}" ${st}>${FOTOS[i] && !semFoto.has(i) ? `<s><img class="${grande ? 'gr2' : ''}" alt="" data-foto="${h(i)}" src="${FT}${grande ? '110x140' : '40x40'}/${FOTOS[i]}.png"></s>` : ''}<i ${st}>${h(p.jersey)}</i></span>`;
}
document.addEventListener('load', e => { const i = e.target.dataset?.foto; if (i) { comFoto.add(i); e.target.closest('.cam')?.classList.add('ft'); } }, true);
document.addEventListener('error', e => { const k = e.target.dataset?.esc; if (k) { if (navigator.onLine) semEsc.add(k); e.target.outerHTML = sigla(k, +e.target.getAttribute('width')); return; } const i = e.target.dataset?.foto; if (!i) return; semFoto.add(i); comFoto.delete(i); e.target.closest('.cam')?.classList.remove('ft'); (e.target.classList.contains('gf') ? e.target : e.target.parentElement).remove(); }, true);
async function vEscala(d, L, c) {
  const rs = c.map(t => d.rosters?.find(r => r.team.id === t.id)).filter(r => r?.roster?.some(p => p.starter));
  if (rs.length < 2) return '<p class="vazio">A escalação sai cerca de 1 hora antes do jogo.</p>';
  const of = daLiga(d) ? await D.escalaOficial(c[0].id, c[1].id, d.header.competitions[0].date) : null;
  const ti = r => r.roster.filter(p => p.starter), la = r => oficiais(of?.[r.team.id], ti(r)), forma11 = r => la(r) ? of[r.team.id].formation.formation || r.formation : r.formation;
  const m = marcas(L), fim = d.header.competitions[0].status.type.state === 'post'; fichas = {};
  const desc = p => { const x = m[p.athlete.id] || {}; return [x.gol && `${x.gol} gol${x.gol > 1 ? 's' : ''}`, x.contra && 'gol contra', x.passe && `${x.passe} assistência${x.passe > 1 ? 's' : ''}`, x.am && 'amarelo', x.vm && 'expulso', x.sai && `saiu aos ${x.sai}`].filter(Boolean).join(', '); };
  const reg = (p, r) => { fichas[p.athlete.id] = { p, k: cor(r), t: D.nome(r.team), x: m[p.athlete.id] || {} }; return p.athlete.id; };
  const jog = (p, r, k) => { const x = m[p.athlete.id] || {};
    return `<button class="jo" data-ficha="${reg(p, r)}" aria-label="${h(p.athlete.displayName)}${desc(p) ? ', ' + desc(p) : ''}">${cara(p, k)}<span class="nm">${h(curto(p))}</span>
<span class="mk e">${x.am ? I.am : ''}${x.vm ? I.vm : ''}</span><span class="mk d">${vezes(I.bola, x.gol)}${vezes(I.contra, x.contra)}${vezes(I.passe, x.passe)}</span>${x.sai ? `<span class="mk s"><span>${I.sai}${h(x.sai)}</span></span>` : ''}</button>`; };
  const meio = (r, b) => { const k = cor(r), f = la(r) || linhas(r.formation, ti(r));
    return `<div class="lado ${b ? 'b' : ''}">${f.map(q => `<div class="fila">${(b ? q : [...q].reverse()).map(p => jog(p, r, k)).join('')}</div>`).join('')}</div>`; };
  const nome = r => `<div class="tm">${esc(r.team.id, 22)}${h(D.nome(r.team))}<i>${h(forma11(r) || '')}</i></div>`;
  const banco = r => { const s = r.roster.filter(p => !p.starter), e = s.filter(p => entrou(p) || m[p.athlete.id]?.entra).sort((a, b) => parseInt(m[a.athlete.id]?.entra) - parseInt(m[b.athlete.id]?.entra)), o = s.filter(p => !e.includes(p));
    const l = p => { const x = m[p.athlete.id] || {}, en = e.includes(p), t = en ? (x.por ? `No lugar de ${h(x.por)}` : 'Entrou') : fim ? 'Não entrou' : ''; return `<button class="bc ${en || !e.length ? '' : 'fora'}" data-ficha="${reg(p, r)}">${cara(p, cor(r))}<span>${h(p.athlete.displayName)}${t ? `<small>${t}</small>` : ''}</span><span class="f">${x.gol ? I.bola + (x.gol > 1 ? x.gol : '') : ''}${x.contra ? I.contra : ''}${x.passe ? I.passe + (x.passe > 1 ? x.passe : '') : ''}${x.am ? I.am : ''}${x.vm ? I.vm : ''}${x.entra ? I.entra + h(x.entra) : ''}</span></button>`; };
    return s.length ? `<h3>${esc(r.team.id, 22)}Banco do ${h(D.nome(r.team))}${e.length ? `<i>${e.length} de ${s.length} entraram</i>` : ''}</h3>${[...e, ...o].map(l).join('')}` : ''; };
  return `<div class="campo">${nome(rs[0])}<div class="gram"><i class="area a"></i><i class="area b"></i>${meio(rs[0], false)}${meio(rs[1], true)}</div>${nome(rs[1])}</div>
<div class="leg"><span>${I.bola}Gol</span><span>${I.contra}Gol contra</span><span>${I.passe}Assistência</span><span>${I.am}Amarelo</span><span>${I.vm}Expulso</span><span>${I.sai}Saiu</span><span>${I.entra}Entrou</span></div>
<p class="nota" style="padding-top:0">Toque num jogador pra ver os números dele no jogo.</p>${rs.map(banco).join('')}`;
}
const PJ = [['totalGoals','Gols'],['goalAssists','Assistências'],['totalShots','Finalizações'],['shotsOnTarget','No gol'],['foulsCommitted','Faltas cometidas'],['foulsSuffered','Faltas sofridas'],['offsides','Impedimentos'],['saves','Defesas'],['goalsConceded','Gols sofridos']];
function abreFicha(i) {
  const f = fichas[i]; if (!f) return; const s = Object.fromEntries((f.p.stats || []).map(x => [x.name, x.displayValue])), gk = f.p.position?.abbreviation === 'G' || s.saves > 0;
  const v = PJ.filter(([k]) => s[k] != null && (!['saves', 'goalsConceded'].includes(k) || gk));
  $('#ficha').innerHTML = `${cara(f.p, f.k, true)}<h2>${h(f.p.athlete.displayName)}</h2><p>${h(f.t)}, camisa ${h(f.p.jersey)}${f.x.entra ? `. Entrou aos ${h(f.x.entra)}` : ''}${f.x.sai ? `. Saiu aos ${h(f.x.sai)}` : ''}</p>${s.appearances > 0 && v.length ? v.map(([k, n]) => `<div><span>${n}</span><b>${h(s[k])}</b></div>`).join('') : '<p>Ainda sem números neste jogo.</p>'}<button data-fecha>Fechar</button>`;
  $('#ficha').showModal();
}
// Mapa de chutes: meio campo, gol em cima. X vai de 0 a 100 rumo ao gol; Y menor que 50 é o lado direito do ataque.
const CH = { gol: 'Gol', alvo: 'No gol', trave: 'Na trave', fora: 'Pra fora', bloq: 'Bloqueado' };
function chutes(d) {
  const vis = new Set(), out = [];
  for (const { play: p } of d.commentary || []) {
    const t = p?.type?.type || ''; if (!/^(shot-|goal|penalty)/.test(t) || vis.has(p.id) || p.period?.number > 4 || !(p.fieldPositionX > 0)) continue; vis.add(p.id);
    const k = /^goal|scored/.test(t) ? 'gol' : /on-target|saved/.test(t) ? 'alvo' : /woodwork/.test(t) ? 'trave' : /blocked/.test(t) ? 'bloq' : 'fora';
    const px = y => (100 - y) * 3.4, py = x => Math.min(262, (100 - x) * 5.25 + 10);
    out.push({ k, t: p.team?.displayName, n: p.participants?.[0]?.athlete?.displayName || '', m: p.clock?.displayValue || '', x: px(p.fieldPositionY), y: py(p.fieldPositionX), x2: px(p.fieldPosition2Y ?? 50), y2: py(p.fieldPosition2X ?? 100), pen: /penalty/.test(t) });
  }
  return out;
}
const ponto = (s, r = 7) => s === 'gol' ? `<circle r="${r + 2}" class="cg"/><circle r="${r - 3}" class="cg2"/>` : s === 'alvo' ? `<circle r="${r}" class="ca"/>` : s === 'trave' ? `<circle r="${r}" class="cf"/><path d="M-3.500 0h7M0-3.500v7" class="cx2"/>` : s === 'bloq' ? `<rect x="${-r + 1}" y="${-r + 1}" width="${2 * r - 2}" height="${2 * r - 2}" class="cb"/>` : `<circle r="${r}" class="cf"/>`;
let chT = null, chSel = null, chV = [];
function vChutes(d, c) {
  const nomes = d.header.competitions[0].competitors, dn = i => nomes.find(x => x.team.id === c[i].id).team.displayName, todos = chutes(d); if (!todos.length) return '';
  const i = chT === null ? Math.max(0, c.findIndex(x => x.id === D.eu)) : chT; chV = todos.filter(s => s.t === dn(i));
  const s = chV[chSel], n = k => chV.filter(x => x.k === k).length, ks = Object.keys(CH).filter(n);
  return `<div class="abas cheia" role="group">${c.map((t, k) => `<button data-cht="${k}" aria-pressed="${k === i}">${h(t.n)}</button>`).join('')}</div>
<svg class="mapa" viewBox="0 0 340 272" role="img" aria-label="${h(c[i].n)}: ${chV.length} chutes, ${ks.map(k => `${n(k)} ${CH[k].toLowerCase()}`).join(', ')}"><g class="risco"><path d="M1 10h338v262H1zM69 10v87h202V10M125 10v29h90V10M139 97a41 41 0 0 0 62 0"/><path class="tr" d="M151 10V3h38v7"/><circle cx="170" cy="71" r="1.500"/></g>
${s ? `<path class="rumo" d="M${s.x} ${s.y}L${s.x2} ${s.y2}"/>` : ''}${chV.map((x, q) => [x, q]).sort((a, b) => (a[0].k === 'gol') - (b[0].k === 'gol')).map(([x, q]) => `<g class="${q === chSel ? 'sel' : ''}" transform="translate(${x.x.toFixed(1)} ${x.y.toFixed(1)})">${ponto(x.k)}</g>`).join('')}</svg>
<p class="info" aria-live="polite">${s ? `<b>${h(s.m)} ${h(s.n)}</b>, ${CH[s.k].toLowerCase()}${s.pen ? ', pênalti' : ''}` : 'Toque num chute pra ver quem foi.'}</p>
<div class="leg">${ks.map(k => `<span><svg viewBox="-10 -10 20 20" aria-hidden="true">${ponto(k)}</svg>${CH[k]} ${n(k)}</span>`).join('')}</div>
<details class="lista"><summary>Ver em lista</summary>${chV.map(x => `<div><span>${h(x.m)}</span><span>${h(x.n)}</span><span>${CH[x.k]}</span></div>`).join('')}</details>`;
}
const pc = (a, b) => b > 0 ? Math.round(a / b * 100) + '%' : '-';
const PRI = ['Posse de bola', 'Gols esperados (xG)', 'Finalizações', 'No gol', 'Escanteios', 'Passes certos'];
async function vNumeros(d, c) {
  const t = c.map(x => Object.fromEntries((d.boxscore?.teams?.find(y => y.team.id === x.id)?.statistics || []).map(s => [s.name, parseFloat(s.displayValue)])));
  if (t.some(x => x.totalShots == null)) return '<h2>Números do jogo</h2><p class="vazio">Os números aparecem pouco depois de a bola rolar.</p>';
  const xg = await D.xg(d.header.league?.slug, d.header.id || d.header.competitions[0].id, c[0].id);
  const n = k => t.map(x => x[k]), S = [['Posse de bola', t.map(x => Math.round(x.possessionPct) + '%'), n('possessionPct')], ...(xg ? [['Gols esperados (xG)', xg.map(n2), xg]] : []), ['Finalizações', n('totalShots')], ['No gol', n('shotsOnTarget')], ['Chutes bloqueados', n('blockedShots')], ['Defesas do goleiro', n('saves')], ['Escanteios', n('wonCorners')], ['Passes', n('totalPasses')], ['Passes certos', t.map(x => pc(x.accuratePasses, x.totalPasses)), t.map(x => x.accuratePasses / x.totalPasses)], ['Cruzamentos certos', t.map(x => `${x.accurateCrosses}/${x.totalCrosses}`), n('accurateCrosses')], ['Bolas longas certas', t.map(x => `${x.accurateLongBalls}/${x.totalLongBalls}`), n('accurateLongBalls')], ['Desarmes', n('effectiveTackles')], ['Interceptações', n('interceptions')], ['Cortes', n('totalClearance')], ['Faltas', n('foulsCommitted')], ['Impedimentos', n('offsides')], ['Amarelos', n('yellowCards')], ['Vermelhos', n('redCards')]];
  const ln = S.filter(s => s[1].every(x => x != null && !/NaN|undefined/.test(x))), html = v => v.map(([k, v, w = v]) => `<div class="st"><b class="${w[0] > w[1] ? 'v' : ''}">${v[0]}</b><span>${k}</span><b class="${w[1] > w[0] ? 'v' : ''}">${v[1]}</b></div>`).join('');
  const um = ln.filter(x => PRI.includes(x[0])), dois = ln.filter(x => !PRI.includes(x[0]));
  return `<h2>Números do jogo</h2><div class="cab"><span>${esc(c[0].id, 22)}${h(c[0].n)}</span><span>${h(c[1].n)}${esc(c[1].id, 22)}</span></div>${html(um)}${dois.length ? dobra('nums', I.numeros, 'Mais números', `Desarmes, faltas, cruzamentos e outros ${dois.length - 3}`, html(dois)) : ''}`;
}
async function vPrevia(d, c) {
  const lg = d.header.league?.slug, tb = D.time.completo ? tab : D.tabelas().includes(lg) ? await D.classificacao(lg).catch(() => []) : [];
  const u = c.map(t => (d.lastFiveGames?.find(x => x.team.id === t.id)?.events || []).filter(e => !D.mudo(e.id)).map(e => ({ W: 'V', D: 'E', L: 'D' })[e.gameResult]).filter(Boolean)), t = c.map(x => tb.find(y => y.id === x.id));
  const L = t.every(Boolean) ? [['Posição', t.map(x => ord(x.pos)), t.map(x => -x.pos)], ['Pontos', t.map(x => x.pt)], ['Vitórias', t.map(x => x.v)], ['Gols marcados', t.map(x => x.gp)], ['Gols sofridos', t.map(x => x.gc), t.map(x => -x.gc)], ['Saldo de gols', t.map(x => sg(x.sg)), t.map(x => x.sg)]] : [];
  const e = (d.seasonseries || []).flatMap(s => s.events || []).filter(x => x.statusType?.completed && !D.mudo(x.id)).sort((a, b) => a.date < b.date ? 1 : -1).slice(0, 5);
  return `<div class="cab"><span>${esc(c[0].id, 22)}${h(c[0].n)}</span><span>${h(c[1].n)}${esc(c[1].id, 22)}</span></div>${u.some(x => x.length) ? `<div class="cab">${forma(u[0])}${forma(u[1])}</div>` : ''}${L.map(([k, v, w = v]) => `<div class="st"><b class="${w[0] > w[1] ? 'v' : ''}">${v[0]}</b><span>${k}</span><b class="${w[1] > w[0] ? 'v' : ''}">${v[1]}</b></div>`).join('')}
${e.length ? `<div class="vao"></div><h2>Últimos confrontos</h2>${e.map(x => { const [a, b] = ['home', 'away'].map(l => x.competitors.find(y => y.homeAway === l)); return `<div class="jg"><span class="qd"><b>${fmt({ year: 'numeric' })(x.date)}</b>${dia(x.date)}</span><span class="ts"><span>${esc(a.team.id, 22)}${h(D.nome(a.team))}</span><span>${esc(b.team.id, 22)}${h(D.nome(b.team))}</span></span><span class="gs"><div>${h(a.score)}</div><div>${h(b.score)}</div></span></div>`; }).join('')}` : ''}`;
}
// `q`: sub aba pedida. `so`: só o miolo dela, pra aparecer ao lado enquanto o dedo desliza.
async function jogo(id, v, q = aba, so = false) {
  if (!id) return topo('Jogo') + `<div class="folha">${falhou ? erro : busca}</div>`;
  const d = await D.resumo(id), k = d.header.competitions[0], c = lados(d), s = k.status.type, L = lances(d, s.state !== 'pre' && daLiga(d) ? await D.linhaOficial(c[0].id, c[1].id, k.date, s.state === 'in') : null), est = d.gameInfo?.venue?.fullName, sj = D.semJogo(s.name), pr = s.state === 'pre' || sj, par = D.parado({ st: s.name }), sh = sj || k.timeValid === false;
  const op = pr ? [['previa', 'Antes do jogo'], ['escala', 'Escalação']] : [['jogo', 'Resumo'], ['escala', 'Escalação']], at = op.some(o => o[0] === q) ? q : op[0][0];
  const gols = i => { const g = {}; L.filter(l => l.i === i && (l.t === 'gol' || l.t === 'contra')).forEach(l => (g[l.a[0]?.n + (l.t === 'contra' ? ' (contra)' : '')] ||= []).push(l.m)); return Object.entries(g).map(([n, m]) => `${h(n)} ${h(m.join(', '))}`).join('<br>'); };
  const ps = k.competitors.map(x => x.shootoutScore).filter(x => x != null), pen = ps.length === 2 ? ['home', 'away'].map(l => k.competitors.find(x => x.homeAway === l).shootoutScore).join('-') : '';
  vivoJogo = s.state === 'in' || (pr && !sj && Date.parse(k.date) - Date.now() < 54e5);
  const lg = comp(d.header.league?.name), m = D.mudo(id), par0 = s.state !== 'pre' || Date.parse(k.date) < Date.now();
  if (m && par0 && !sj) { vivoJogo = false; return `<header class="topo">${v ? volta() : ''}<p>${quando(k.date)}, ${hora(k.date)}</p><h1>${h(c[0].n)}<br><small>x</small> ${h(c[1].n)}</h1><div class="duelo"><span>${esc(c[0].id, 62)}</span><b class="h">x</b><span>${esc(c[1].id, 62)}</span></div></header>
<div class="folha"><div class="escudo">${I.mudo}<h2>Jogo silenciado</h2><p>Placar, lances e escalação estão escondidos. A tabela não conta este jogo, e os avisos dele não chegam.</p><button data-revela="${h(id)}">Já assisti, mostrar tudo</button></div></div>`; }
  const miolo = `${await { jogo: () => vJogo(d, L, c), escala: () => vEscala(d, L, c), previa: () => vPrevia(d, c) }[at]()}
<p class="nota">${[lg, est, d.gameInfo?.attendance > 0 && `${d.gameInfo.attendance.toLocaleString('pt-BR')} pessoas`, d.gameInfo?.officials?.[0] && `árbitro ${d.gameInfo.officials[0].displayName}`].filter(Boolean).map(h).join(' · ')}</p>`; if (so) return miolo;
  return `<header class="topo">${v ? volta() : ''}<p>${s.state === 'in' ? `<span class="vivo">${h(min(k.status.displayClock, s.name))}</span>` : par ? D.rotulo(s.name) : `${pr ? '' : 'Encerrado, '}${pr ? quando(k.date) : quando(k.date).toLowerCase()}${pr && k.timeValid === false ? ', horário a definir' : ''}`}</p>
<h1>${h(c[0].n)}<br><small>x</small> ${h(c[1].n)}</h1><div class="duelo"><span>${esc(c[0].id, 62)}</span><b class="${pr ? 'h' : ''}">${pr ? (sh ? 'x' : hora(k.date)) : `${h(c[0].g)}-${h(c[1].g)}`}</b><span>${esc(c[1].id, 62)}</span></div>
${pen ? `<p style="margin-top:10px">Pênaltis: ${h(pen)}</p>` : ''}${gols(0) || gols(1) ? `<div class="quem"><div>${gols(0)}</div><div>${gols(1)}</div></div>` : ''}</header>
<div class="folha">${sj || (s.state === 'post' && Date.now() - Date.parse(k.date) > 1728e5) ? '' : silencio(id, m)}${abas(op, at, 'aba')}<div class="palco"><div class="sub">${miolo}</div></div></div>`;
}

/* ---------- tabela ---------- */
// Posição do time e de até 5 outros ao fim de cada rodada (ou semana). 1º em cima.
// Cada vaga tem uma cor fixa: tirar um time não muda a cor dos outros. Cores no app.css, 1 jogo pro claro e 1 pro escuro, validadas pra daltonismo.
const COR = [1, 2, 3, 4, 5].map(n => `var(--g${n})`), AZ = 'var(--g0)', CG = l => 'pc:grafico' + (l === 'eng.1' ? '' : ':' + D.base(l));
let gSel = null, gV = [], gT = null, gC = null, gMeu = false;
const topo4 = () => { const q = tab.slice(0, 4).map(t => t.id).filter(i => i !== D.eu); return COR.map((_, i) => q[i] || null); };
// Times escolhidos em cada campeonato. Quem não está mais na tabela sai.
function leG(l) {
  if (gC === l && gT) return; gC = l; gT = null; gMeu = false; const tem = i => tab.some(t => t.id === i);
  try { const x = JSON.parse(localStorage.getItem(CG(l))); if (Array.isArray(x)) { gT = COR.map((_, i) => tem(x[i]) ? x[i] : null); gMeu = true; } } catch { /* sem escolha salva */ }
  gT ||= topo4();
}
function mudaG(v) { gT = v || topo4(); gMeu = !!v; try { if (v) localStorage.setItem(CG(gC), JSON.stringify(v)); else localStorage.removeItem(CG(gC)); } catch { /* sem espaço: vale só agora */ } }
const gx = (i, n) => 30 + i * (n > 1 ? 268 / (n - 1) : 0), gy = p => 14 + (p - gL) * 285 / (gH - gL);
let gL = 1, gH = 20; // melhor e pior posição entre os times do gráfico
function grafico(l) {
  gV = D.posicoes(l, D.time.completo ? [] : tab); const n = gV.length; if (n < 2) return '<p class="vazio">O gráfico aparece depois da 2ª rodada.</p>';
  leG(l); const rd = D.porRodada(l), eu = h(D.time.n), ate = g => rd ? `${g.r}ª rodada` : `Até ${dia(g.d)}`, mes = fmt({ month: 'short' }), eixo = (g, k) => rd ? g.r : mes(g.d).replace('.', '');
  const i = gSel === null ? n - 1 : Math.min(gSel, n - 1), s = gV[i], passo = Math.ceil(n / 7), marcaX = k => rd ? k % passo === 0 || k === n - 1 && k % passo > passo / 2 : k % passo === 0, ts = [...gT.map((id, k) => ({ id, c: COR[k] })).filter(t => t.id && s.t[t.id]), { id: D.eu, c: AZ }];
  const mim = gV.map(g => g.t[D.eu].pos), livre = gT.includes(null), ordem = [...ts].sort((a, b) => s.t[a.id].pos - s.t[b.id].pos);
  const ps = gV.flatMap(g => ts.map(t => g.t[t.id].pos)); gL = Math.min(...ps); gH = Math.max(...ps); if (gL === gH) { gL = Math.max(1, gL - 1); gH++; }
  const pg = Math.max(1, Math.round((gH - gL) / 4)), marca = []; for (let p = gL; p <= gH - pg * .7; p += pg) marca.push(p); marca.push(gH);
  return `<h2>Posição ${rd ? 'rodada a rodada' : 'semana a semana'}</h2><p class="info" aria-live="polite"><b>${ate(s)}: ${eu} em ${ord(s.t[D.eu].pos)}</b>${s.meia ? '. Rodada em andamento' : ''}</p>
<svg class="graf" viewBox="0 0 335 328" role="img" aria-label="Posição por ${rd ? 'rodada' : 'semana'}. Agora: ${ordem.map(t => `${h(D.nomeId(t.id))} ${ord(gV[n - 1].t[t.id].pos)}`).join(', ')}.">${marca.map(p => `<path class="gr" d="M30 ${gy(p)}H298"/><text x="22" y="${gy(p) + 4}" text-anchor="end">${ord(p)}</text>`).join('')}
<path class="cur" d="M${gx(i, n)} 8V305"/>${ts.map(t => `<path class="li ${t.id === D.eu ? 'eu' : ''}" style="stroke:${t.c}" d="M${gV.map((g, k) => `${gx(k, n).toFixed(1)} ${gy(g.t[t.id].pos)}`).join('L')}"/>`).join('')}${ts.map(t => `<circle class="pa" style="fill:${t.c}" cx="${gx(i, n)}" cy="${gy(s.t[t.id].pos)}" r="${t.id === D.eu ? 6 : 5}"/><circle class="fe" cx="317" cy="${gy(gV[n - 1].t[t.id].pos)}" r="10"/>${semEsc.has(t.id) ? `<text class="sgl" x="317" y="${gy(gV[n - 1].t[t.id].pos) + 4}" text-anchor="middle">${h(D.nomeId(t.id)[0])}</text>` : `<image href="${LOCAL[t.id] || `https://a.espncdn.com/combiner/i?img=/i/teamlogos/soccer/500/${t.id}.png&amp;h=48&amp;w=48`}" x="309" y="${gy(gV[n - 1].t[t.id].pos) - 8}" width="16" height="16"/>`}`).join('')}
${gV.map((g, k) => marcaX(k) ? `<text x="${gx(k, n)}" y="322" text-anchor="middle">${eixo(g)}</text>` : '').join('')}</svg>
<p class="nota">Vai da melhor à pior posição dos times escolhidos, do ${ord(gL)} ao ${ord(gH)}. Embaixo, ${rd ? 'o número da rodada' : 'o mês'}. Toque no gráfico pra ver cada ${rd ? 'uma' : 'semana'}.</p>
<div class="gl">${ordem.map(t => `<div class="${t.id === D.eu ? 'che' : ''}"><b>${ord(s.t[t.id].pos)}</b><i style="background:${t.c}"></i>${esc(t.id, 22)}<span>${h(D.nomeId(t.id))}</span><small>${s.t[t.id].pt} pts</small>${t.id === D.eu ? '' : `<button data-tira="${t.id}" aria-label="Tirar ${h(D.nomeId(t.id))} do gráfico">${I.x}</button>`}</div>`).join('')}</div>
<div class="gb">${livre ? '<button data-addt="1">Adicionar time</button>' : `<p>São até 5 times além do ${eu}. Tire um pra trocar.</p>`}${gMeu ? '<button data-top4="1">Voltar aos 4 primeiros</button>' : ''}</div>
<p class="nota">${eu} na temporada: melhor posição ${ord(Math.min(...mim))}, pior ${ord(Math.max(...mim))}.</p>
<details class="lista"><summary>Ver em lista</summary><div class="gt" style="--n:${ts.length}"><span>${rd ? 'Rod.' : 'Até'}</span>${[...ts].reverse().map(t => `<span>${esc(t.id, 20)}<span class="sr">${h(D.nomeId(t.id))}</span></span>`).join('')}</div>${[...gV].reverse().map(g => `<div class="gt" style="--n:${ts.length}"><span>${rd ? `${g.r}ª` : dia(g.d)}</span>${[...ts].reverse().map(t => `<span>${ord(g.t[t.id].pos)}</span>`).join('')}</div>`).join('')}</details>`;
}
function escolheTime() {
  $('#ficha').innerHTML = `<h2>Adicionar time</h2><div class="ops">${tab.filter(t => t.id !== D.eu && !gT.includes(t.id)).map(t => `<button data-poe="${t.id}">${esc(t.id, 24)}<span>${h(t.n)}</span><small>${ord(t.pos)}</small></button>`).join('')}</div><button data-fecha>Fechar</button>`;
  $('#ficha').showModal();
}
let spoiler = false;
// Campeonatos e copas do time. A escolha fica no topo e vale pra Tabela e pras Estatísticas. A edição pode virar enquanto a pessoa olha, por isso compara sem o ano.
const quadros = () => [...D.tabelas(), ...D.copas()], qualQ = () => quadros().find(l => camp && D.base(l) === D.base(camp)) || D.tabelaDaVez(), ehCopa = l => D.copas().includes(l);
// Nas Estatísticas, a copa só entra depois do 1º jogo.
const quadrosE = () => quadros().filter(l => !ehCopa(l) || D.comecou(l)), qualE = () => quadrosE().includes(qualQ()) ? qualQ() : D.tabelaDaVez();
const tempo = l => l.startsWith('eng.') ? `${D.temporada(l)}/${String(D.temporada(l) + 1).slice(2)}` : D.temporada(l);
const topoQ = (l, t = 'Classificação') => `<header class="topo curto cc"><h1>${t}</h1><p>${tempo(l)}</p><div class="camps mais" role="group" aria-label="Campeonato">${(t === 'Classificação' ? quadros() : quadrosE()).map(x => `<button data-camp="${x}" aria-pressed="${x === l}">${LIGAS[D.base(x)]}</button>`).join('')}</div></header>`;
const uMata = l => ({ h, esc, I, dia, eu: D.eu, nome: D.nomeId, liga: LIGAS[D.base(l)], ano: tempo(l), sel: conf, abertos });
const velha = l => l.includes('@') ? `<p class="nota">Campeonato encerrado. O de ${D.temporada(l) + 1} entra aqui depois do 1º jogo.</p>` : '';
// Faixas da tabela: até que posição vale a de cima, o nome dela e quantos caem.
// Brasileirão: 5 vagas na Libertadores, e o número cresce conforme os campeões das copas. Em 2026 fechou em 7. Conferir no fim de cada ano.
const ZONA = { 'eng.1': [4, '4 primeiros', 3], 'bra.1@2026': [7, 'Libertadores', 4], 'bra.1': [5, 'Libertadores', 4], 'bra.camp.paulista': [8, 'Vão pro mata-mata', 2] };
// Diz qual edição de cada copa mostrar. Na 1ª vez espera um pouco, depois vai por trás.
let copasP = null;
async function edicoes() {
  const novo = !copasEm, vence = Date.now() - copasEm >= 3e5; if (vence) { copasEm = Date.now(); const p = D.buscaCopas(); if (novo) copasP = p; } if (copasP && !D.temCopas()) await Promise.race([copasP, new Promise(f => setTimeout(f, 2500))]);
}
async function tabela() {
  await edicoes(); const c = qualQ();
  if (ehCopa(c)) {
    await D.buscaCopa(c); if (c !== qualQ()) return tabela(); const m = D.mata(c), li = D.base(c) === 'conmebol.libertadores'; if (D.temQuente(c)) vivoJogo = true;
    const gs = li ? await D.grupos(c) : [], pt = !li ? 'mata' : parte || (m.tem || !gs.length ? 'mata' : 'grupos'); if (c !== qualQ()) return tabela();
    return topoQ(c) + `<div class="folha">${li ? M.troca([['grupos', 'Grupos'], ['mata', 'Mata-mata']], pt) : ''}${pt === 'mata' ? M.telaMata(m, uMata(c)) : M.telaGrupos(gs, uMata(c))}${velha(c)}</div>`;
  }
  const t = await D.classificacao(c); if (c !== qualQ()) return tabela(); if (c === D.time.ligas[0] || !D.time.completo) tab = t; // trocou de campeonato na espera
  const pau = D.base(c) === 'bra.camp.paulista', mt = pau && D.mata(c), pt = pau && (parte || (mt.tem ? 'mata' : 'grupos')), tr = pau ? M.troca([['grupos', '1ª fase'], ['mata', 'Mata-mata']], pt) : '';
  if (pt === 'mata') return topoQ(c) + `<div class="folha">${tr}${M.telaMata(mt, uMata(c))}${velha(c)}</div>`;
  const op = [['geral', 'Geral'], ['casa', 'Em casa'], ['fora', 'Fora'], ['graf', 'Gráfico']], esq = D.escondidos(c).length, ns = esq ? `<p class="nota">Sem contar ${esq === 1 ? 'o jogo silenciado' : `os ${esq} jogos silenciados`}.</p>` : '';
  if (lado === 'graf') return topoQ(c) + `<div class="folha">${tr}${abas(op, lado, 'lado')}${grafico(c)}${ns}${velha(c)}</div>`;
  const l = { casa: 'h', fora: 'a' }[lado], v = l ? D.parcial(l, c) : tab, [z1, zn, z2] = ZONA[c] || ZONA[D.base(c)];
  return topoQ(c) + `<div class="folha">${tr}${abas(op, lado, 'lado')}${ns}<p class="dica">Role pro lado: gols, aproveitamento, clean sheets e últimos 5</p><div class="rola" tabindex="0" role="region" aria-label="Tabela, role pro lado pra ver mais"><table><thead><tr><th scope="col"><span class="sr">Time</span></th>${[['Pts', 'Pontos'], ['J', 'Jogos'], ['V', 'Vitórias'], ['E', 'Empates'], ['D', 'Derrotas'], ['SG', 'Saldo de gols'], ['GP', 'Gols marcados'], ['GC', 'Gols sofridos'], ['Aprov.', 'Aproveitamento'], ['CS', 'Clean sheets'], ['Últimos 5', 'Últimos 5 jogos, o mais recente à direita']].map(([a, b]) => `<th scope="col" title="${b}">${a}</th>`).join('')}</tr></thead><tbody>${v.map(t => { const g = D.doTime(t.id, l, c); return `<tr class="${t.id === D.eu ? 'che' : ''} ${l ? '' : t.pos <= z1 ? 'z1' : t.pos > v.length - z2 ? 'z2' : ''}"><td><span class="t"><i>${t.pos}</i>${esc(t.id, 22)}<span>${h(t.n)}</span></span></td><td class="pt">${t.pt}</td><td>${t.j}</td><td>${t.v}</td><td>${t.e}</td><td>${t.d}</td><td>${sg(t.sg)}</td><td>${t.gp}</td><td>${t.gc}</td><td>${pc(t.pt, t.j * 3)}</td><td>${g.filter(x => !x.q).length}</td><td>${forma(g.slice(-5).map(x => x.r))}</td></tr>`; }).join('')}</tbody></table></div>
${l ? '' : `<div class="zona"><span><i style="background:var(--z1)"></i>${zn}</span><span><i style="background:var(--vivo)"></i>Rebaixamento</span></div>`}<p class="nota">CS é o total de jogos sem sofrer gol. Nos últimos 5, o jogo mais recente fica à direita.${D.base(c) === 'bra.camp.paulista' ? ' A tabela conta só a 1ª fase.' : c === 'bra.1' ? ' A zona da Libertadores pode crescer conforme os campeões das copas.' : ''}</p>${velha(c)}</div>`;
}

/* ---------- estatísticas do campeonato ---------- */
const CJ = [['goals','Gols'],['assists','Assistências'],['ga','Gols + assistências'],['gan','G/A por 90'],['cs','Clean sheets'],['totalShots','Finalizações'],['shotsOnTarget','Chutes no gol'],['cp','Chances perdidas'],['de','Desarmes'],['it','Interceptações'],['dg','Duelos ganhos'],['accuratePasses','Passes certos'],['saves','Defesas'],['foulsSuffered','Faltas sofridas'],['foulsCommitted','Faltas cometidas'],['yellowCards','Amarelos'],['redCards','Vermelhos']];
const n1 = v => v.toLocaleString('pt-BR', { maximumFractionDigits: 1 }), n2 = v => v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const CT = [['totalGoals','Gols',s=>s.totalGoals],['goalsConceded','Gols sofridos',s=>s.goalsConceded,1],['cleanSheet','Clean sheets',s=>s.cleanSheet],['avgExpectedGoals','xG por jogo',s=>s.avgExpectedGoals,0,n2],['possessionPct','Posse média',s=>s.possessionPct,0,v=>n1(v)+'%'],['totalShots','Finalizações',s=>s.totalShots],['bigChanceCreated','Grandes chances',s=>s.bigChanceCreated],['passes','Acerto de passe',s=>s.accuratePasses/s.totalPasses*100,0,v=>n1(v)+'%'],['wonCorners','Escanteios',s=>s.wonCorners],['yellowCards','Amarelos',s=>s.yellowCards],['redCards','Vermelhos',s=>s.redCards]];
// Rankings que vêm do arquivo do servidor: valor, linha de apoio e explicação.
const PO = { G: 'goleiro', D: 'defensor', M: 'meio-campo', F: 'atacante' }, pl = (n, a, b) => `${n} ${n === 1 ? a : b}`;
const EX = {
  ga: [x => x.g + x.a, x => [x.g && pl(x.g, 'gol', 'gols'), x.a && pl(x.a, 'assistência', 'assistências')].filter(Boolean).join(' e '), 'Gols e assistências somados. No empate, vem antes quem jogou menos minutos.', x => (x.g + x.a) / x.min],
  gan: [x => (x.g + x.a) * 90 / x.min, x => `${x.g + x.a} em ${x.min.toLocaleString('pt-BR')} min`, 'Gols e assistências a cada 90 minutos em campo.', x => x.g + x.a, n2],
  cp: [x => x.cp, x => pl(x.g, 'gol', 'gols') + ' na temporada', 'Chances claras de gol que o jogador não aproveitou.', x => -x.g],
  de: [x => x.de, x => `${PO[x.p] || ''}, ${pl(x.dt, 'tentativa', 'tentativas')}`, 'Só desarmes certos.', x => -x.dt],
  it: [x => x.it, x => `${PO[x.p] || ''}, ${pl(x.j, 'jogo', 'jogos')}`, 'Passes do adversário cortados.', x => -x.j],
  dg: [x => x.dg, x => `${PO[x.p] || ''}, venceu ${pc(x.dg, x.du)}`, 'Disputas de bola vencidas, no chão e no alto.', x => x.dg / x.du],
};
// Raio-x: posição do time entre todos em cada número. O 4º item marca onde menos é melhor.
const pj = k => s => s[k] / s.appearances, pg = k => s => s[k] / (s.jogos || s.appearances), RX = [
  ['Ataque', [['Gols por jogo', pg('totalGoals'), n2], ['xG por jogo', s => s.avgExpectedGoals, n2], ['Finalizações por jogo', pj('totalShots'), n1], ['Chutes no gol por jogo', pj('shotsOnTarget'), n1], ['Grandes chances por jogo', pj('bigChanceCreated'), n2], ['Escanteios por jogo', s => s.wonCorners / (s.jogosEsc || s.appearances), n1]]],
  ['Com a bola', [['Posse média', s => s.possessionPct, v => n1(v) + '%'], ['Acerto de passe', s => s.accuratePasses / s.totalPasses * 100, v => n1(v) + '%'], ['Duelos ganhos', s => s.duelsWon / s.duels * 100, v => n1(v) + '%']]],
  ['Defesa', [['Gols sofridos por jogo', pg('goalsConceded'), n2, 1], ['xG sofrido por jogo', s => s.avgExpectedGoalsConceded, n2, 1], ['Jogos sem sofrer gol', s => pg('cleanSheet')(s) * 100, v => Math.round(v) + '%'], ['Desarmes por jogo', pj('effectiveTackles'), n1], ['Interceptações por jogo', pj('interceptions'), n1]]],
  ['Disciplina', [['Faltas por jogo', pj('foulsCommitted'), n1, 1], ['Amarelos por jogo', pj('yellowCards'), n2, 1], ['Vermelhos', s => s.redCards, n1, 1]]]];
async function raio(l) {
  const ts = await D.numerosTimes(l), eu = h(D.time.n), g = RX.map(([t, ls]) => [t, ls.map(([n, f, fm, menos]) => { const v = ts.map(x => ({ id: x.id, v: f(x.s) })).filter(x => Number.isFinite(x.v)), c = v.some(x => x.v) && v.find(x => x.id === D.eu); return c && { // tudo zerado: a fonte não tem o número neste campeonato
    n, f: fm(c.v), de: v.length, p: 1 + v.filter(x => menos ? x.v < c.v : x.v > c.v).length }; }).filter(Boolean)]), L = g.flatMap(x => x[1]);
  if (!L.length) return `<p class="vazio">Sem números do ${eu} ainda.</p>`;
  const o = [...L].sort((a, b) => a.p - b.p), i = x => `${h(x.n.replace(' por jogo', ''))} (${ord(x.p)})`;
  return `<h2>Raio-x do ${eu}</h2><p class="info"><b>Melhor:</b> ${i(o[0])}. <b>Pior:</b> ${i(o.at(-1))}.</p>${g.map(([t, ls]) => ls.length ? `<h3>${t}</h3>${ls.map(x => `<div class="rx"><span>${h(x.n)}<small>${x.f}</small></span><i aria-hidden="true"><u style="width:${(x.de + 1 - x.p) / x.de * 100}%"></u></i><b>${ord(x.p)}</b></div>`).join('')}` : '').join('')}<p class="nota">Posição entre os ${ts.length} times. Barra cheia é o 1º lugar. ${L.some(x => /xG/.test(x.n)) ? 'xG são os gols esperados pela qualidade das chances. Em gols sofridos, xG sofrido' : 'Em gols sofridos'} e disciplina, o 1º é quem tem menos.${comMata(l)}${ts.some(x => x.s.parcial) && L.some(x => /xG|Duelos/.test(x.n)) ? ' xG e duelos não contam todos os jogos, porque a fonte deixa fases de fora.' : ''}</p>${velha(l)}`;
}
const comMata = l => D.base(l) === 'bra.camp.paulista' ? ' Conta também o mata-mata.' : '', artigo = l => /^bra\.(1|camp)/.test(l) ? 'do' : 'da';
const faseN = (l, sc) => { const f = sc?.fase || D.naCopa(l).fase; return f === 'group-stage' ? 'a fase de grupos' : `a ${nomeFase(f, D.base(l))}`; };
async function numeros() {
  await edicoes(); const l = qualE(); if (l === 'eng.1') return numerosDe(l);
  try { await (ehCopa(l) ? D.buscaCopa(l) : D.nomesTimes(l)); if (l !== qualE()) return numeros(); return await numerosDe(l); }
  catch (e) { if (!D.semAinda(e)) throw e; return topoQ(l, 'Estatísticas') + `<div class="folha"><p class="vazio">A fonte ainda não tem os números de ${D.temporada(l)}. Eles entram aqui assim que saírem.</p></div>`; }
}
async function numerosDe(l) {
  if (D.escondidos(l).length && !spoiler) return topoQ(l, 'Estatísticas') + `<div class="folha"><div class="escudo">${I.mudo}<h2>Pode ter spoiler</h2><p>Os rankings já contam o jogo que você silenciou.</p><button data-spoiler="1">Mostrar mesmo assim</button></div></div>`;
  const rx = D.jogou(l), ms = abas([['jog', 'Jogadores'], ['tim', 'Times'], ...(rx ? [['raio', 'Raio-x']] : [])], modo === 'raio' && !rx ? modo = 'jog' : modo, 'modo'); // sem jogo do time, não há raio-x
  if (modo === 'raio') return topoQ(l, 'Estatísticas') + `<div class="folha">${ms}${await raio(l)}</div>`;
  const jog = modo === 'jog', tem = jog && await D.comDados(l), cj = CJ.filter(c => !tem || tem.has(c[0])); if (jog && !cj.some(c => c[0] === cat)) cat = 'goals';
  const ex = jog && EX[cat], lg = LIGAS[D.base(l)], art = artigo(l); let L, em = 0, corte = 0, ct = CT, nt = 20; const sc = await D.somaCopa(l);
  if (ex) {
    const r = await D.jogadores(cat, l);
    em = r.em; corte = cat === 'gan' ? r.corte || Math.max(90, Math.round(Math.max(0, ...r.js.map(x => x.min)) / 360) * 90) : 1; L = r.js.filter(x => ex[0](x) > 0 && x.min >= corte && x.t && (corte < 2 || x.g + x.a > 1)).sort((a, b) => ex[0](b) - ex[0](a) || ex[3](b) - ex[3](a)).slice(0, 20).map(x => ({ a: x.n, b: D.nomeId(x.t), c: ex[1](x), t: x.t, v: ex[0](x), f: (ex[4] || n1)(ex[0](x)) }));
  } else
  if (jog) { const v = cat === 'cs' ? await D.goleiros(l) : await D.ranking(cat === 'goals' ? 'goalsLeaders' : cat === 'assists' ? 'assistsLeaders' : cat, l); L = v.slice(0, 20).map(x => ({ a: x.n, b: D.nomeId(x.t) + (x.x ? `, ${pl(x.x, 'jogo', 'jogos')}` : ''), t: x.t, v: x.v, f: n1(x.v) })); }
  else { const ts = await D.numerosTimes(l); nt = ts.length; ct = CT.filter(c => ts.some(x => c[2](x.s) > 0)); if (!ct.some(c => c[0] === catT)) catT = 'totalGoals'; // tudo zerado: a fonte não tem o número neste campeonato
    const [, , f, asc, fm = n1] = CT.find(c => c[0] === catT), v = ts.map(x => ({ t: x.id, v: f(x.s) })).filter(x => Number.isFinite(x.v)).sort((a, b) => asc ? a.v - b.v : b.v - a.v); L = v.map(x => ({ a: D.nomeId(x.t), b: '', t: x.t, v: x.v, f: fm(x.v) })); }
  const pos = L.map(x => L.findIndex(y => y.f === x.f) + 1);
  return topoQ(l, 'Estatísticas') + `<div class="folha">${ms}${abas(jog ? cj : ct.map(c => [c[0], c[1]]), jog ? cat : catT, 'cat', false)}${L.length ? L.map((x, i) => `<div class="rk ${i < 3 ? `top3 p${i + 1}` : ''} ${x.t === D.eu ? 'che' : ''}"><i>${pos[i]}</i>${esc(x.t, i > 2 ? 26 : i ? 40 : 48)}<span><b>${h(x.a)}</b>${x.b ? `<small>${h(x.b)}${x.c ? `, ${x.c}` : ''}</small>` : ''}</span><span class="n ${x.f.length > 3 ? 'lo' : ''}">${x.f}</span></div>`).join('') : '<p class="vazio">Sem números nesta categoria ainda.</p>'}
<p class="nota">${ex ? `${ex[2]}${corte > 1 ? ` Só quem tem 2 ou mais somados e jogou pelo menos ${corte} minutos.` : ''} ${em ? `Números de ${dia(em)}, ${hora(em)}.` : l === 'eng.1' ? 'Fonte: Premier League.' : 'Refeito 4 vezes por dia.'}` : jog ? (cat === 'cs' ? 'Só goleiros, somando os jogos sem sofrer gol.' : `Os 20 primeiros ${art} ${lg}.`) : ehCopa(l) ? `Times que jogaram ${faseN(l, sc)}, com os números da copa toda.` : `Os ${nt} times ${art} ${lg}.`}${comMata(l)}${(jog ? cat === 'cs' ? sc?.cs : sc?.js : sc?.times) && !ex ? ` Números de ${dia(sc.em)}, ${hora(sc.em)}.` : ''}</p>${velha(l)}</div>`;
}

/* ---------- navegação e atualização ---------- */
let vai0 = null, caiu = false, falhou = false, vivoJogo = false, ultimo = '', vez = 0, fundo = false;
const telas = () => [['inicio', 'Início'], ['jogo', 'Jogo'], ['tabela', 'Tabela'], ['numeros', 'Estatísticas']];
const rota = () => { const [, a = 'inicio', b, c] = location.hash.split('/'); return { a: telas().some(t => t[0] === a) ? a : 'inicio', b: b ? decodeURIComponent(b) : null, c: c || null }; };
// O menu de baixo só é refeito se o time mudar. Trocar de tela muda a marca, sem piscar.
function marcaNav(a, b) {
  const v = $('#nav'), nv = telas().map(([k, t]) => `<a href="#/${k}">${I[k]}${h(t)}</a>`).join(''); if (marcaNav.v !== nv) v.innerHTML = marcaNav.v = nv;
  telas().forEach(([k], i) => k === a && !(k === 'jogo' && b) ? v.children[i].setAttribute('aria-current', 'page') : v.children[i].removeAttribute('aria-current'));
}
// Troca só os pedaços que mudaram: o que é igual fica parado, e escudo não pisca.
function poeTudo(el, html) {
  const m = document.createElement('template'); m.innerHTML = html;
  const junta = (el, novo) => { const a = [...el.children], b = [...novo.children]; if (a.length !== b.length || a.some((x, i) => x.tagName !== b[i].tagName || x.className !== b[i].className)) return el.replaceChildren(...novo.childNodes); a.forEach((x, i) => { if (x.outerHTML !== b[i].outerHTML) x.matches('.folha,.palco,.sub') ? junta(x, b[i]) : x.replaceWith(b[i]); }); };
  junta(el, m.content);
}
const esqueleto = (a, b) => topo({ jogo: 'Jogo', tabela: 'Classificação', numeros: 'Estatísticas', inicio: 'Camisa 12' }[a], '', !!b) + `<div class="folha">${busca}</div>`;
// Filtro marcado à vista, nas faixas que rolam pro lado.
const centra = el => { for (const q of ['.camps', '.abas:not(.cheia)']) for (const cx of el.querySelectorAll(q)) { const cp = cx.querySelector('[aria-pressed=true]'); if (cp && (cp.offsetLeft < cx.scrollLeft || cp.offsetLeft + cp.offsetWidth > cx.scrollLeft + cx.clientWidth)) cx.scrollLeft = cp.offsetLeft - 20; } };
async function desenha(novo = false) {
  if (vai0) return; // a troca de tela está a caminho, e o endereço ainda é o de antes
  const n = ++vez, { a, b } = rota(); vivoJogo = false; cores();
  if (perguntando()) { const x = P.pergunta(agoraE(), util()); if (x !== ultimo) tela.innerHTML = ultimo = x; agenda(); return; }
  marcaNav(a, b);
  const espera = setTimeout(() => { if (n === vez && novo) { tela.innerHTML = esqueleto(a, b); ultimo = ''; } }, 150);
  let x; try { x = await ({ inicio: async () => inicio(), jogo: () => jogo(b || jogoTab(), !!b), tabela, numeros }[a])(); }
  catch (e) { console.warn(e); x = null; }
  clearTimeout(espera); if (n !== vez) return;
  if (!novo && $('.viz')) return void setTimeout(() => { if (n === vez) desenha(); }, 300); // o dedo está levando a tela: espera ele soltar
  caiu = falhou || x === null; agenda(); if (!caiu) aviso('');
  if (x === null) { if (ultimo && !novo) return aviso('Sem conexão com a fonte. Os números podem estar atrasados.'); x = (a === 'tabela' ? topoQ(qualQ()) : a === 'numeros' ? topoQ(qualE(), 'Estatísticas') : topo('Camisa 12', '', !!b)) + `<div class="folha">${erro}</div>`; } // a troca de campeonato continua à mão
  if (x === ultimo) return guia();
  const ro = ['.rola', '.abas:not(.cheia)', '.camps'].map(s => [s, novo ? 0 : $(s)?.scrollLeft || 0]);
  if (novo) tela.innerHTML = x; else poeTudo(tela, x); ultimo = x; ro.forEach(([s, l]) => { if ($(s) && l) $(s).scrollLeft = l; }); centra(tela);
  guia();
}
// Aba do time: o jogo ao vivo, ou o último. Resultado com mais de 7 dias dá lugar ao próximo, como no topo.
function jogoTab() { const v = D.semPista(chel).filter(j => !D.parado(j)); const u = v.findLast(j => j.ok), p = v.find(pre); return (v.find(j => j.s === 'in') || (p && u && Date.now() - Date.parse(u.d) > 6048e5 ? p : u) || v[0])?.id; }
const aviso = t => { if ($('#aviso').textContent !== t) $('#aviso').textContent = t; };
async function busco(tudo) {
  const e = era, js = tudo ? D.carregaJogos() : D.aoVivo(), r = await Promise.allSettled([js, D.time.completo ? js.catch(() => {}).then(() => D.classificacao()) : null]); // a tabela espera os jogos pra saber quais silenciados tirar da conta
  if (e !== era) return; // trocou de time no meio da busca
  let v; try { v = await D.agenda(); } catch { v = D.todos().filter(j => [j.h.id, j.a.id].includes(D.eu)); }
  const p = D.time.completo ? null : await D.posicaoBr(); if (e !== era) return;
  if (r[1].value) tab = r[1].value; chel = v; posBr = p;
  falhou = r.some(x => x.status === 'rejected'); if (falhou) throw r.find(x => x.status === 'rejected').reason;
}
const salvos = {}; let antes = location.hash;
async function mudou() {
  if (location.hash === antes) return; salvos[antes] = rolou ?? scrollY; rolou = null; const vim = indo; indo = false; antes = location.hash; aba = rota().c || abaNova; abaNova = null; chT = chSel = gSel = null; abertos.clear(); spoiler = false;
  const p = posta; posta = false; await desenha(!p); scrollTo(0, vim ? salvos[antes] || 0 : 0); chegou?.(); chegou = null;
}
// Cada tela guarda no histórico a posição dela: 0 é a 1ª desde que o app abriu. As abas ocupam só a 1, então o Voltar do celular leva ao Início, e dali sai do app.
const calma = matchMedia('(prefers-reduced-motion:reduce)'), raiz = () => /^(#\/?)?(inicio)?$/.test(location.hash); let indo = false, chegou = null, rolou = null, posta = false, abaNova = null, pos = history.state?.n ?? 0;
const poeTela = k => { history.replaceState({ n: pos }, '', '#/' + k); return mudou(); };
history.replaceState({ n: pos }, '');
addEventListener('popstate', () => {
  const n = history.state?.n; if (n == null) { if (location.hash !== antes) pos++; history.replaceState({ n: pos }, ''); } else { indo = !vai0; pos = n; } // sem posição é tela nova: link ou toque num aviso
  if (vai0) { const { k } = vai0; vai0 = null; poeTela(k); }
});
addEventListener('hashchange', mudou);
// Troca de aba, no toque ou deslizando.
function irAba(k) {
  const r = rota(), p = k === 'inicio' ? 0 : 1; if (vai0) return; // já está voltando: o 2º toque não conta
  if (r.a === k && !r.b) { scrollTo({ top: 0, behavior: calma.matches ? 'auto' : 'smooth' }); return; }
  if (pos > p) { const v = vai0 = { k }; setTimeout(() => { if (vai0 === v) { vai0 = null; poeTela(k); } }, 700); return history.go(p - pos); }
  if (pos === p) return poeTela(k);
  if (!raiz()) history.replaceState({ n: 0 }, '', '#/inicio'); pos = 1; history.pushState({ n: 1 }, '', '#/' + k); return mudou(); // aberto por um aviso: o Início entra embaixo
}
// Tela vizinha, na ordem: as sub abas da tela (time e rodada no Início, resumo e escalação no Jogo), depois as abas de baixo. Jogo aberto pela lista só troca as sub abas.
// A vizinha é desenhada ao lado enquanto o dedo anda, e vira a tela de verdade no fim, sem redesenhar.
function vizinha(l) {
  const r = rota(), sub = $('.sub'), bs = sub ? [...tela.querySelectorAll('[data-ini],[data-aba]')] : [], qual = b => b.dataset.ini || b.dataset.aba, i = bs.findIndex(x => x.ariaPressed === 'true'), par = bs[i + l] && qual(bs[i + l]);
  if (par) {
    const palco = sub.parentElement, no = r.a === 'inicio'; let ate = Math.min(scrollY, $('.folha .abas').getBoundingClientRect().top + scrollY - 8); // rolado lá embaixo, a vizinha começa pelo topo dela
    const alto = ate, poeEm = cx => { ate = Math.max(0, Math.min(alto, palco.getBoundingClientRect().top + scrollY + cx.offsetHeight + parseFloat(getComputedStyle(palco.parentElement).paddingBottom) - innerHeight)); cx.style.top = `${scrollY - ate}px`; }; // vizinha curta não rola tanto: sem isso, ela pularia no fim
    return { alvo: sub, poe(cx) { cx.innerHTML = no ? inicio(par) : busca; cx.style.left = l * 100 + '%'; palco.append(cx); poeEm(cx); if (!no) jogo(r.b || jogoTab(), !!r.b, par, true).then(x => { if (cx.isConnected) { cx.innerHTML = x; poeEm(cx); } }, () => {}); return cx; },
      larga() { bs.forEach(b => b.setAttribute('aria-pressed', qual(b) === par)); },
      vai(cx) { if (no) ini = par; else aba = par; if (cx) { sub.replaceChildren(...cx.childNodes); cx.remove(); sub.removeAttribute('style'); scrollTo(0, ate); } return desenha(); } };
  }
  const ks = telas().map(t => t[0]), k = r.b ? null : ks[ks.indexOf(r.a) + l], fim = l < 0 ? 'escala' : null; if (!k) return null; // voltando, o Jogo abre na última sub aba, como o Início abre na rodada
  // O Início guarda a escolha em variável: a prévia troca, desenha e devolve.
  const previa = async () => { const g = [ini, vivoJogo]; try { if (k === 'inicio') ini = 'rodada'; return await { inicio: () => inicio(), jogo: () => jogo(jogoTab(), false, fim), tabela, numeros }[k](); } finally { [ini, vivoJogo] = g; } };
  let html = '';
  return { alvo: tela, poe(cx) {
    const q = tela.getBoundingClientRect(), fora = document.createElement('div'); fora.className = 'janelinha'; fora.style.cssText = `left:${q.left}px;width:${q.width}px`; cx.style.left = l * 100 + '%'; fora.append(cx); document.body.append(fora);
    const espera = setTimeout(() => { cx.innerHTML = esqueleto(k); }, 60); previa().then(x => { if (!cx.isConnected) return; cx.innerHTML = html = x; centra(cx); }, () => {}).finally(() => clearTimeout(espera)); return fora;
  }, larga() { marcaNav(k); },
  vai(cx) {
    if (k === 'inicio') ini = 'rodada'; abaNova = k === 'jogo' ? fim : null;
    if (cx) { rolou = scrollY; const pronta = !!html; tela.replaceChildren(...cx.childNodes); cx.parentElement?.remove(); ultimo = pronta ? html : ''; posta = pronta; centra(tela); scrollTo(0, 0); }
    return new Promise(f => { chegou = f; irAba(k); });
  } };
}
deslize(tela, { pode: x => !perguntando() && !document.querySelector('dialog[open]') && !x.closest('.graf,.mapa'), destino: vizinha, calma: () => calma.matches });
document.addEventListener('click', e => {
  const mp = e.target.closest('.mapa, .graf');
  if (mp) { // o toque pega o ponto mais perto, sem exigir mira
    const r = mp.getBoundingClientRect(), v = mp.viewBox.baseVal, x = (e.clientX - r.left) * v.width / r.width, y = (e.clientY - r.top) * v.height / r.height;
    if (mp.classList.contains('graf')) gSel = gV.reduce((m, _, i) => Math.abs(gx(i, gV.length) - x) < Math.abs(gx(m, gV.length) - x) ? i : m, 0);
    else { const d = chV.map(s => Math.hypot(s.x - x, s.y - y)), m = d.indexOf(Math.min(...d)); chSel = d[m] < 30 ? m : null; }
    return desenha();
  }
  const ab = e.target.closest('#nav a'); if (ab) { e.preventDefault(); return irAba(ab.getAttribute('href').slice(2)); }
  const lk = e.target.closest('a[href^="#"]'); if (lk) { if (vai0 || lk.getAttribute('href') === location.hash) e.preventDefault(); return; }
  if (e.target.matches('dialog')) return e.target.close();
  const b = e.target.closest('button'); if (!b) return; const s = b.dataset;
  if ('volta' in s) { if (pos > 0) history.back(); else poeTela('inicio'); return; }
  if ('fecha' in s) return b.closest('dialog').close();
  if (s.janela) { if ($('#guia').open) $('#guia').close(); return janela(s.janela); }
  const per = perguntando(); if (per && Date.now() - trocou < 500) return; // toque duplo não responde a pergunta seguinte
  if ('antes' in s) return vai(etapas()[etapas().indexOf(passo) - 1]);
  if ('pronto' in s) { E.poeTema(E.tema); return vai(''); }
  if (s.time) { poeTime(s.time); if (per) return vai(E.feito ? '' : etapas()[1]); $('#janela').close(); if (!raiz()) irAba('inicio'); if (A.estado === 'ligado' && !A.conhece(s.time)) recado(`Avisos do ${D.time.n} desligados.`, '<button data-janela="avisos">Escolher</button>'); return vai(''); }
  if ('avpronto' in s) { A.confirma(); mandaAvisos(); return vai('tema'); }
  if ('avpula' in s) return vai('tema');
  if ('instala' in s) { const i = window.instala; window.instala = null; i?.prompt(); ultimo = ''; return desenha(); }
  if ('dispensa' in s) { E.dispensa(); ultimo = ''; return desenha(); }
  if (s.abre) return janelaTime(s.abre);
  if (s.liga) { if (b.getAttribute('aria-checked') === 'true') A.desliga(s.liga); else if (!A.religa(s.liga)) return janelaTime(s.liga); return mudaAvisos(`[data-liga=${s.liga}]`); } // time sem escolha: a janela pergunta, e nada liga sozinho
  if (s.nv) { A.poeNivel(s.t, s.l, s.nv); return mudaAvisos(`[data-t="${s.t}"][data-l="${s.l}"][data-nv="${s.nv}"]`); }
  if (s.tema) { E.poeTema(s.tema, !per); cores(); if (!per) return refaz(`[data-tema=${s.tema}]`); return desenha().then(() => $(`button[data-tema=${s.tema}]`)?.focus({ preventScroll: true })); }
  if ('lembra' in s) { E.poeLembra(!E.lembra); if (!per) return refaz('[data-lembra]'); return desenha().then(() => $('[data-lembra]')?.focus({ preventScroll: true })); }
  if (s.ficha) return abreFicha(s.ficha);
  if (s.addt) return escolheTime();
  if (s.top4) { mudaG(null); return desenha(); }
  if (s.tira) { mudaG(gT.map(t => t === s.tira ? null : t)); return desenha(); }
  if (s.poe) { const v = [...gT], k = v.indexOf(null); if (k >= 0) v[k] = s.poe; mudaG(v); $('#ficha').close(); return desenha(); }
  if (s.mudo || s.som) return troca(s.mudo || s.som, !!s.mudo);
  if (s.revela) { $('#ficha').innerHTML = `<h2>Mostrar o placar?</h2><p>O resultado e os lances aparecem na hora.</p><button data-som="${h(s.revela)}">Mostrar</button><button class="sec" data-fecha>Ainda não vi</button>`; return $('#ficha').showModal(); }
  if (s.tenta) { b.disabled = true; b.textContent = 'Buscando…'; ultimo = ''; return ciclo(); }
  if (s.spoiler) { spoiler = true; return desenha(); }
  if (s.cht) { chT = +s.cht; chSel = null; return desenha(); }
  const foco = Object.entries(s)[0];
  if (s.rod) rod = +s.rod; else if (s.ini) ini = s.ini; else if (s.tudo) tudo[s.tudo] = !tudo[s.tudo]; else if (s.aba) aba = s.aba; else if (s.lado) lado = s.lado; else if (s.camp) { camp = s.camp; gSel = parte = conf = null; spoiler = false; } else if (s.parte) parte = s.parte; else if (s.conf) conf = s.conf; else if (s.modo) modo = s.modo; else if (s.cat) { if (modo === 'jog') cat = s.cat; else catT = s.cat; } else return;
  if (s.cat || s.modo || s.camp) { // marca o toque na hora e avisa se a rede demorar
    b.parentElement.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); ultimo = '';
    const n = vez + 1; setTimeout(() => { if (n === vez && !ultimo) { if (s.camp && rota().a === 'tabela') $('.folha').textContent = ''; tela.querySelectorAll('.rk,.rx,.nota,.vazio,.info,.folha>h2,.folha>h3' + (s.camp ? ',.rola,.zona,.dica,.tit,.jg,.graf,.gl,.gb,.lista' : '')).forEach(x => x.remove()); $('.folha').insertAdjacentHTML('beforeend', busca); } }, 150);
  }
  desenha().then(() => { if (s.rod) return; const q = document.querySelector(`[data-${foco[0]}="${foco[1]}"]`); q?.focus({ preventScroll: true }); if (s.cat) q?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); });
});
document.addEventListener('scroll', e => { const r = e.target; if (r.classList?.contains('rola')) r.classList.toggle('fim', r.scrollLeft + r.clientWidth > r.scrollWidth - 8); }, true);
async function troca(id, sim) {
  if ($('#ficha').open) $('#ficha').close();
  D.silencia(id, sim); try { if (D.time.completo) tab = await D.classificacao(); else posBr = await D.posicaoBr(); } catch { /* o ciclo tenta de novo */ }
  await desenha(); const ok = await A.sincroniza();
  recado(!ok ? sim ? 'Escondido neste celular. Sem sinal pra avisar o servidor, tento de novo sozinho.' : 'Reativado no app. Os avisos voltam quando houver sinal.' : sim ? 'Jogo silenciado.' : 'Jogo reativado.', `<button data-${sim ? 'som' : 'mudo'}="${h(id)}">Desfazer</button>`);
}
function recado(t, bt = '') { if (!t) return; const a = $('#recado'); a.textContent = t; a.insertAdjacentHTML('beforeend', bt); clearTimeout(recado.t); recado.t = setTimeout(() => { a.textContent = ''; }, 5000); }
let cheio = 0;
async function ciclo() {
  if (fundo || !E.time) return; fundo = true; const e = era;
  if (!document.hidden) A.pendente().then(m => m && desenha());
  try { if (!document.hidden) { const t = Date.now() - cheio > 3e5; try { await busco(t); if (t && e === era) cheio = Date.now(); if (e === era) adianta(); } catch (x) { console.warn(x); if (D.todos().length && !perguntando()) aviso('Sem conexão com a fonte. Os números podem estar atrasados.'); } if (!$('#ficha').open) await desenha(); } }
  finally { fundo = false; if (e === era) agenda(); else ciclo(); }
}
// Com o Início pronto e o celular parado, busca o que a Tabela e a aba Jogo vão pedir. Quem economiza dados fica de fora.
let adiantou = '';
function adianta() {
  if (adiantou === E.time || navigator.connection?.saveData) return; adiantou = E.time;
  (window.requestIdleCallback || setTimeout)(() => { if (!D.temCopas()) edicoes().catch(() => {}); const i = jogoTab(); if (i) D.resumo(i).catch(() => {}); });
}
// De 15 em 15 s com bola rolando ou depois de uma falha. Fora disso, 1 vez por minuto.
function agenda() { clearTimeout(ciclo.t); ciclo.t = setTimeout(ciclo, caiu || vivoJogo || D.todos().some(D.quente) || chel.some(D.quente) ? 15e3 : 6e4); }
addEventListener('online', () => ciclo());
// Versão nova já guardada: entra quando a pessoa sai do app, sem recarregar na cara dela.
let nova = false; navigator.serviceWorker?.addEventListener('message', e => { if (e.data === 'nova') nova = true; if (e.data === 'silenciou') colhe(true); });
// Jogo silenciado pela notificação entra antes de a tela aparecer, pra o placar não escapar.
async function colhe(mostra) { const v = await A.colhe(D.listaMudos, i => D.silencia(i, true)); if (mostra) for (const i of v) await troca(i, true); }
document.addEventListener('visibilitychange', () => { if (!document.hidden) return colhe(true).then(ciclo); if (nova && !perguntando() && !document.querySelector('dialog[open]')) location.reload(); });
await colhe(); // antes do inicia(), que manda a lista de silenciados pro servidor
A.inicia(D.listaMudos, () => E.time || 'che').then(() => { desenha(); if (qual) janela(qual); });
aba = rota().c; abreGuardado(); desenha(true); ciclo();
