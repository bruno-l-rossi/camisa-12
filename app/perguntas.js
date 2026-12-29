// As 3 perguntas da 1ª abertura e as janelas do sino e da engrenagem. Só monta o HTML; quem responde aos toques é o app.js.
import { TIMES, LOGOS } from './times.js';
const OK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>';
// Miniatura do app nas cores do time: topo, folha, cartão claro e linhas de texto. Iguais às do app.css.
const COR = { che: [['#1230F5', '#FFFFFF', '#E9EDFF', '#56608F'], ['#0F23B8', '#0B1030', '#1A2350', '#A7B0DA']], pal: [['#006437', '#FFFFFF', '#E3F2E9', '#4C6558'], ['#00502C', '#0A1711', '#15291F', '#9DB8A9']], cap: [['#C4161C', '#FFFFFF', '#FCE9E8', '#765252'], ['#9A1016', '#1A0D0D', '#321A1A', '#CFA9A7']] };
const pinta = ([a, b, c, d]) => `<rect width="56" height="88" fill="${a}"/><circle cx="17" cy="15" r="5.5" fill="#fff"/><circle cx="39" cy="15" r="5.5" fill="#fff"/><path d="M0 35a7 7 0 0 1 7-7h42a7 7 0 0 1 7 7v53H0z" fill="${b}"/><rect x="7" y="35" width="42" height="13" rx="4" fill="${c}"/><path d="M7 57h42M7 66h42M7 75h28" stroke="${d}" stroke-width="2.5" stroke-linecap="round" opacity=".6"/>`;
const mini = (v, corte) => `<svg class="mini" viewBox="0 0 56 88" aria-hidden="true">${corte ? `<defs><clipPath id="mm"><path d="M56 0v88H0z"/></clipPath></defs>${pinta(v[0])}<g clip-path="url(#mm)">${pinta(v[1])}</g>` : pinta(v)}</svg>`;
// Logo do campeonato. Com 2, o círculo se divide: Paulistão em cima, Brasileirão embaixo, só o emblema.
const logos = ls => ls.length > 1 ? `<svg class="cp" viewBox="0 0 80 80" aria-hidden="true"><image href="${LOGOS[ls[0]]}" x="13" y="10.5" width="54" height="26"/><path d="M1 40h78" stroke="#C9CFD6"/><svg x="22" y="42.5" width="36" height="33" viewBox="60 8 380 425"><image href="${LOGOS[ls[1]]}" width="500" height="500"/></svg></svg>` : `<img class="lgo ${ls[0] === 'eng.1' ? '' : 'larga'}" alt="" src="${LOGOS[ls[0]]}">`;
const opcoes = t => [['time', `Só o ${t.n}`, 'Escalação, gols e fim de jogo.'], ['todos', 'Campeonato inteiro', `Todos os jogos ${t.camp}.`], ['nada', 'Nenhum aviso', 'O app não manda nada.']];
export const rotuloAvisos = (k, v) => opcoes(TIMES[k]).find(x => x[0] === v)[1];
const lembrar = v => `<button class="lig" role="switch" aria-checked="${v}" data-lembra><span>Lembrar minha escolha<small>${v ? 'O app abre direto no time' : 'O app pergunta toda vez'}</small></span><i></i></button>`;
const carta = (k, v, at, i, n, d) => `<button class="bt nt" data-${k}="${v}" aria-pressed="${at === v}">${i}<span><b>${n}</b><small>${d}</small></span>${at === v ? `<em>${OK}</em>` : ''}</button>`;

// `s`: passo, time, tema, avisos (o que já respondeu), lembra, feito, etapas (as perguntas desta abertura), iphone (falta pôr na Tela de Início). `u`: esc e ícones do app.
export function pergunta(s, u) {
  const n = s.etapas.indexOf(s.passo) + 1, tela = (t, c) => `<div class="esco"><div class="pas">${n > 1 ? `<button data-antes aria-label="Voltar">${u.I.esq}</button>` : ''}${s.feito ? '' : `<span>${n} de ${s.etapas.length}</span>`}</div><h1 tabindex="-1">${t}</h1>${c}</div>`;
  if (s.passo === 'avisos') {
    const t = TIMES[s.time], ic = { time: u.esc(t.id, 52), todos: logos(t.ligas), nada: u.I.mudo };
    return tela('Quais avisos você quer?', opcoes(t).map(([k, a, b]) => carta('avisos', k, s.avisos, `<i>${ic[k]}</i>`, a, b)).join('') + `<p class="obs">${s.iphone ? 'No iPhone, aviso só chega com o app na Tela de Início: toque em Compartilhar e em Adicionar à Tela de Início. Ao abrir por lá, o app pergunta de novo.' : 'Se quiser avisos, o celular vai pedir a sua permissão. Dá pra mudar depois, no sino.'}</p>`);
  }
  if (s.passo === 'tema') { const c = COR[s.time]; return tela('Claro ou escuro?', carta('tema', 'claro', s.tema, mini(c[0]), 'Claro', 'Sempre com fundo branco.') + carta('tema', 'escuro', s.tema, mini(c[1]), 'Escuro', 'Menos luz na tela à noite.') + carta('tema', 'auto', s.tema, mini(c, 1), 'Do celular', 'Muda junto com o aparelho.') + '<p class="obs">Dá pra mudar depois, na engrenagem.</p><button class="ir" data-pronto>Confirmar</button>'); }
  return tela('Qual é o seu time?', Object.entries(TIMES).map(([k, t]) => `<button class="bt ${k}" data-time="${k}"><i>${u.esc(t.id, 60)}</i><span><b>${t.n}</b><small>${t.sub}</small></span></button>`).join('') + lembrar(s.lembra));
}
const fecha = '<button class="sec" data-fecha>Fechar</button>';
export const janelaAvisos = (s, impede) => `<h2>${impede ? impede[0] : 'Avisos'}</h2>${impede ? `<p>${impede[1]}</p>` : `${opcoes(TIMES[s.time]).map(([k, n, d]) => `<button class="op av" data-avisos="${k}" aria-pressed="${k === s.avisos}"><span>${n}<small>${d}</small></span>${k === s.avisos ? OK : ''}</button>`).join('')}<p class="obs">Jogo silenciado fica de fora.</p>`}${fecha}`;
export const janelaConf = (s, u) => `<h2>Time</h2>${Object.entries(TIMES).map(([k, t]) => `<button class="op" data-time="${k}" aria-pressed="${k === s.time}">${u.esc(t.id, 36)}<span>${t.n}</span>${k === s.time ? OK : ''}</button>`).join('')}<h2 class="seg">Tema</h2><div class="abas cheia" role="group" aria-label="Tema">${[['claro', 'Claro'], ['escuro', 'Escuro'], ['auto', 'Do celular']].map(([k, n]) => `<button data-tema="${k}" aria-pressed="${k === s.tema}">${n}</button>`).join('')}</div>${lembrar(s.lembra)}${fecha}`;
