// As 3 perguntas da 1ª abertura e as janelas do sino e da engrenagem. Só monta o HTML; quem responde aos toques é o app.js.
import { TIMES, LIGAS, torneios } from './times.js';
const OK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>';
// Miniatura do app nas cores do time: topo, folha, cartão claro e linhas de texto. Iguais às do app.css.
const COR = { che: [['#1230F5', '#FFFFFF', '#E9EDFF', '#56608F'], ['#0F23B8', '#0B1030', '#1A2350', '#A7B0DA']], pal: [['#006437', '#FFFFFF', '#E3F2E9', '#4C6558'], ['#00502C', '#0A1711', '#15291F', '#9DB8A9']], cap: [['#C4161C', '#FFFFFF', '#FCE9E8', '#765252'], ['#9A1016', '#1A0D0D', '#321A1A', '#CFA9A7']] };
const pinta = ([a, b, c, d]) => `<rect width="56" height="88" fill="${a}"/><circle cx="17" cy="15" r="5.5" fill="#fff"/><circle cx="39" cy="15" r="5.5" fill="#fff"/><path d="M0 35a7 7 0 0 1 7-7h42a7 7 0 0 1 7 7v53H0z" fill="${b}"/><rect x="7" y="35" width="42" height="13" rx="4" fill="${c}"/><path d="M7 57h42M7 66h42M7 75h28" stroke="${d}" stroke-width="2.5" stroke-linecap="round" opacity=".6"/>`;
const mini = (v, corte) => `<svg class="mini" viewBox="0 0 56 88" aria-hidden="true">${corte ? `<defs><clipPath id="mm"><path d="M56 0v88H0z"/></clipPath></defs>${pinta(v[0])}<g clip-path="url(#mm)">${pinta(v[1])}</g>` : pinta(v)}</svg>`;
const lista = v => v.length < 2 ? v.join('') : `${v.slice(0, -1).join(', ')} e ${v.at(-1)}`, liga = l => LIGAS[l] || 'Outros torneios';
export const rotuloAvisos = ks => ks.length ? lista(ks.map(k => TIMES[k].n)) : 'desligados';
// O que está ligado no time, em 1 frase.
export function resumo(k, nv) {
  const c = torneios(k), q = n => c.filter(l => nv(k, l) === n), n = TIMES[k].n, td = q('todos'), tm = q('time'), nd = q('nada');
  if (nd.length === c.length) return 'Desligado'; if (tm.length === c.length) return `Só os jogos do ${n}`; if (td.length === c.length) return `Todos os jogos dos ${c.length} campeonatos`;
  const a = td.length ? `${lista(td.map(liga))} ${/League|Libert|Copa|Cup/.test(liga(td.at(-1))) ? 'inteira' : 'inteiro'}${td.length > 1 ? 's' : ''}` : ''; if (!tm.length) return a;
  const r = nd.length ? lista(tm.map(l => `${/^(Paul|Bras)/.test(liga(l)) ? 'no' : 'na'} ${liga(l)}`)) : 'no resto'; return a ? `${a}, e só o ${n} ${r}` : `Só o ${n}, ${r}`;
}
// Lista de avisos: 1 linha por time, o favorito primeiro. O toque no nome abre a janela do time; o botão liga ou desliga o time inteiro.
const listaAvisos = (s, u) => Object.keys(TIMES).sort((a, b) => (b === s.time) - (a === s.time)).map(k => `<div class="tav"><button class="ab" data-abre="${k}" aria-haspopup="dialog">${u.esc(TIMES[k].id, 36)}<span><b>${TIMES[k].n}</b><small>${resumo(k, s.nivel)}</small></span>${u.I.dir}</button><button class="lig" role="switch" aria-label="Avisos do ${TIMES[k].n}" aria-checked="${torneios(k).some(l => s.nivel(k, l) !== 'nada')}" data-liga="${k}"><i></i></button></div>`).join('');
// Janela de 1 time, em 2 níveis: o bloco de cima muda todos os campeonatos de uma vez; embaixo, 1 faixa pra cada um.
export function janelaTime(s, u, k, diz) {
  const c = torneios(k), n = TIMES[k].n, vs = c.map(l => s.nivel(k, l)), igual = vs.every(v => v === vs[0]);
  const faixa = (nome, l, at) => `<div class="troca" role="group" aria-label="${nome}">${[['nada', 'Nada'], ['time', 'Só o time'], ['todos', 'Todos']].map(([v, t]) => `<button data-nv="${v}" data-t="${k}" data-l="${l}" aria-pressed="${v === at}">${t}</button>`).join('')}</div>`;
  return `<h2 tabindex="-1">${u.esc(TIMES[k].id, 28)}Avisos do ${n}</h2><p class="diz" role="status">${diz}</p><div class="nv tds"><b>Todos os campeonatos</b><small>${igual ? 'Muda os de baixo de uma vez.' : 'Cada campeonato está de um jeito.'}</small>${faixa('Todos os campeonatos', '*', igual ? vs[0] : '')}</div><h3>Ou escolha em cada um</h3>${c.map((l, i) => `<div class="nv"><span>${liga(l)}</span>${faixa(liga(l), l, vs[i])}</div>`).join('')}<p class="obs"><b>Só o time:</b> escalação, gols e placar final dos jogos do ${n}. <b>Todos:</b> também os gols e o placar final dos outros jogos do campeonato. Supercopa, amistoso e outros torneios do ${n} avisam junto.</p><button class="ir" data-fecha>Pronto</button>`;
}
const lembrar = v => `<button class="lig" role="switch" aria-checked="${v}" data-lembra><span>Lembrar minha escolha<small>${v ? 'O app abre direto no time' : 'O app pergunta toda vez'}</small></span><i></i></button>`;
const carta = (k, v, at, i, n, d) => `<button class="bt nt" data-${k}="${v}" aria-pressed="${at === v}">${i}<span><b>${n}</b><small>${d}</small></span>${at === v ? `<em>${OK}</em>` : ''}</button>`;

// `s`: passo, time, tema, nivel (lista de avisos, a mesma do sino), lembra, feito, etapas (as perguntas desta abertura), iphone (falta pôr na Tela de Início). `u`: esc e ícones do app.
export function pergunta(s, u) {
  const n = s.etapas.indexOf(s.passo) + 1, tela = (t, c) => `<div class="esco"><div class="pas">${n > 1 ? `<button data-antes aria-label="Voltar">${u.I.esq}</button>` : ''}${s.feito ? '' : `<span>${n} de ${s.etapas.length}</span>`}</div><h1 tabindex="-1">${t}</h1>${c}</div>`;
  if (s.passo === 'avisos') {
    // No iPhone, fora da Tela de Início, aviso não chega e a escolha daqui não passa pro app instalado.
    if (s.iphone) return tela('Instale pra receber avisos', `<ol class="pss"><li>Toque em <b>Compartilhar</b>, no Safari.</li><li>Escolha <b>Adicionar à Tela de Início</b>.</li><li>Abra pelo ícone e escolha os avisos lá.</li></ol><p class="obs">No iPhone, os avisos só chegam pelo app instalado.</p><button class="ir" data-avpula>Seguir sem instalar</button>`);
    const algum = Object.keys(TIMES).some(k => torneios(k).some(l => s.nivel(k, l) !== 'nada'));
    return tela('Quais avisos você quer?', `<p class="obs">Ligue 1 ou mais times. O toque no nome abre os campeonatos.</p><div class="avs">${listaAvisos(s, u)}</div><p class="obs fim">${algum ? 'O celular vai pedir a sua permissão.' : 'Dá pra ligar depois, no sino.'}</p><button class="ir" data-avpronto>${algum ? 'Confirmar' : 'Seguir sem avisos'}</button>`);
  }
  if (s.passo === 'tema') { const c = COR[s.time]; return tela('Claro ou escuro?', carta('tema', 'claro', s.tema, mini(c[0]), 'Claro', 'Sempre com fundo branco.') + carta('tema', 'escuro', s.tema, mini(c[1]), 'Escuro', 'Menos luz na tela à noite.') + carta('tema', 'auto', s.tema, mini(c, 1), 'Do celular', 'Muda junto com o aparelho.') + '<p class="obs">Dá pra mudar depois, na engrenagem.</p><button class="ir" data-pronto>Confirmar</button>'); }
  return tela('Qual é o seu time?', Object.entries(TIMES).map(([k, t]) => `<button class="bt ${k}" data-time="${k}"><i>${u.esc(t.id, 60)}</i><span><b>${t.n}</b><small>${t.sub}</small></span></button>`).join('') + lembrar(s.lembra));
}
const fecha = '<button class="sec" data-fecha>Fechar</button>';
export const janelaAvisos = (s, u, impede, diz) => `<h2>${impede ? impede[0] : 'Avisos'}</h2>${impede ? `<p>${impede[1]}</p>` : `<p class="diz" role="status">${diz}</p>${listaAvisos(s, u)}`}${fecha}`;
// Destaque da 1ª vez: os botões de verdade ficam acesos no topo e o cartão diz pra que servem.
export const guia = (u, sino) => `<div class="foco"></div><div class="dica1"><h2 id="gt">Dá pra mudar quando quiser</h2>${sino ? `<button data-janela="avisos">${sino}<span><b>Avisos</b><small>Times e campeonatos que avisam você.</small></span></button>` : ''}<button data-janela="conf">${u.I.conf}<span><b>Configurações</b><small>Seu time e o tema claro ou escuro.</small></span></button><button class="ir" data-fecha autofocus>Entendi</button></div>`;
export const janelaConf = (s, u) => `<h2>Time</h2>${Object.entries(TIMES).map(([k, t]) => `<button class="op" data-time="${k}" aria-pressed="${k === s.time}">${u.esc(t.id, 36)}<span>${t.n}</span>${k === s.time ? OK : ''}</button>`).join('')}<h2 class="seg">Tema</h2><div class="abas cheia" role="group" aria-label="Tema">${[['claro', 'Claro'], ['escuro', 'Escuro'], ['auto', 'Do celular']].map(([k, n]) => `<button data-tema="${k}" aria-pressed="${k === s.tema}">${n}</button>`).join('')}</div>${lembrar(s.lembra)}${fecha}`;
