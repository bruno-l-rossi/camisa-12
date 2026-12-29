// Tela do mata-mata e dos grupos, na aba Tabela. Só monta o HTML. `u`: o que vem do app (h, esc, I, dia, eu, nome, liga, ano, sel, abertos).
import { nomeFase } from './chave.js';
const EM = { quarterfinals: 'nas quartas', semifinals: 'na semifinal', final: 'na final' };
export const chaveDe = t => `${t.f}|${t.t.join('|')}`;
const sigla = x => (x.s || x.n.normalize('NFD').replace(/[^A-Za-z]/g, '').slice(0, 3)).slice(0, 3).toUpperCase();
const nomeT = (t, i, u) => t.t[i] ? u.h(t.n[t.t[i]]?.n || u.nome(t.t[i])) : 'A definir';
const meu = (t, u) => t.t.includes(u.eu), meuPrimeiro = (v, u) => [...v].sort((a, b) => meu(b, u) - meu(a, u));
const passou = (t, u) => t.pen && t.v != null && t.s[0] === t.s[1] ? `${nomeT(t, t.v, u)} passou nos pênaltis, ${t.pen[t.v]} a ${t.pen[1 - t.v]}` : '';

// Embaixo da vaga: pênaltis, bola rolando ou a data do próximo jogo.
function legenda(t, u) {
  if (t.oc || !t.js.length) return '';
  if (t.v != null) return t.pen && t.s[0] === t.s[1] ? `pên. ${t.pen[0]}-${t.pen[1]}` : '';
  if (t.vivo) return '<span class="on">ao vivo</span>';
  const p = t.js.find(j => j.s === 'pre' || /POSTPONED/.test(j.st)); if (!p) return '';
  return /POSTPONED/.test(p.st) ? 'adiado' : `${t.n2 > 1 && t.js.indexOf(p) > 0 ? 'volta ' : ''}${u.dia(p.d)}`;
}
// Ida, volta e total de 1 confronto. `link` leva a linha toda pro jogo; sem ele, os jogos viram botões embaixo.
function bloco(t, u, link) {
  const dois = t.n2 > 1, ja = t.js.findLast(j => j.s !== 'pre') || t.js[0], tag = link && ja ? 'a' : 'div', ps = passou(t, u);
  const l = i => `<span class="l ${t.v === 1 - i ? 'p' : ''}"><span>${t.t[i] ? u.esc(t.t[i], 22) : '<i class="vg"></i>'}<u>${nomeT(t, i, u)}</u></span>${dois ? `<span>${t.g[0]?.p?.[i] ?? ''}</span><span>${t.g[1]?.p?.[i] ?? ''}</span>` : ''}<span class="tot ${t.vivo ? 'on' : ''}">${t.oc ? (i ? '' : `${u.I.mudo}<span class="sr">Silenciado</span>`) : t.s ? t.s[i] : ''}</span></span>`;
  return `<${tag} class="cfr ${meu(t, u) ? 'che' : ''}" style="--n:${dois ? 3 : 1}" ${tag === 'a' ? `href="#/jogo/${u.h(ja.id)}"` : ''}><span class="l c"><span>${t.js.map(j => u.dia(j.d)).join(' e ')}${t.vivo ? ', <b class="on">ao vivo</b>' : ''}</span>${dois ? '<span>Ida</span><span>Volta</span><span>Total</span>' : ''}</span>${l(0)}${l(1)}${ps ? `<span class="pe">${ps}</span>` : ''}</${tag}>${link ? '' : `<div class="vai">${t.js.map((j, i) => `<a href="#/jogo/${u.h(j.id)}">${t.js.length > 1 ? (i ? 'Ver a volta' : 'Ver a ida') : 'Ver o jogo'}</a>`).join('')}</div>`}`;
}
const dobra = ([f, ts], m, u) => `<details class="ou" data-dob="f:${f}" ${u.abertos.has('f:' + f) ? 'open' : ''}><summary>${nomeFase(f, m.b)}</summary>${meuPrimeiro(ts, u).map(t => bloco(t, u, true)).join('')}</details>`;

function vaga(t, u, sel) {
  if (!t) return '<div class="no vz">A definir</div>';
  const l = [0, 1].map(i => `<span class="${t.v === 1 - i ? 'p' : ''} ${t.t[i] ? '' : 'vg'}">${t.t[i] ? `${u.esc(t.t[i], 18)}${u.h(sigla(t.n[t.t[i]] || { n: u.nome(t.t[i]) }))}<b class="${t.vivo ? 'on' : ''}">${t.oc ? (i ? '' : u.I.mudo) : t.s ? t.s[i] : ''}</b>` : 'A definir'}</span>`).join('');
  const lg = legenda(t, u), c = `no ${meu(t, u) ? 'eu' : ''}`;
  if (!t.js.length) return `<div class="${c}">${l}</div>`;
  const dito = `${nomeT(t, 0, u)} x ${nomeT(t, 1, u)}${t.oc ? ', silenciado' : t.s ? `, ${t.s[0]} a ${t.s[1]}` : ''}${passou(t, u) ? `, ${passou(t, u)}` : ''}`;
  return `<button class="${c}" data-conf="${u.h(chaveDe(t))}" aria-pressed="${t === sel}" aria-label="${dito}">${l}</button>${lg ? `<small>${lg}</small>` : ''}`;
}
export function telaMata(m, u) {
  const { cols, vagas, liga } = m, K = cols.length;
  if (!m.tem) { // ainda nas primeiras fases: mostra a que está em jogo
    if (!m.antes.length) return `<p class="vazio">${m.b === 'bra.camp.paulista' ? 'Os confrontos entram aqui quando a 1ª fase acabar.' : 'Os confrontos entram aqui quando os jogos forem marcados.'}</p>`;
    const at = m.antes.findLast(([, ts]) => ts.some(t => t.v == null)) || m.antes[0], ou = m.antes.filter(x => x !== at);
    return `<h2>${nomeFase(at[0], m.b)}</h2>${meuPrimeiro(at[1], u).map(t => bloco(t, u, true)).join('')}${ou.length ? `<h2 class="lt">Outras fases</h2>${ou.map(x => dobra(x, m, u)).join('')}` : ''}<p class="nota">A chave aparece aqui quando os confrontos das oitavas forem marcados.</p>`;
  }
  const AL = 2 ** (K - 1) * (K > 3 ? 68 : 78), y = (k, s) => AL / vagas[k].length * (s + .5), reais = vagas.flat().filter(t => t?.js.length);
  const sel = reais.find(t => chaveDe(t) === u.sel) || reais.findLast(t => meu(t, u)) || reais.at(-1), f = vagas[K - 1][0];
  const linhas = vagas.slice(0, -1).flatMap((v, k) => v.map((t, s) => liga[k][s] ? `<path class="${t && t.v != null && t.t[t.v] === u.eu ? 'eu' : ''}" d="M${k * 100 + 50} ${y(k, s)}H${k * 100 + 100}V${y(k + 1, s >> 1)}H${k * 100 + 150}"/>` : ''));
  const camp = f && f.v != null ? `<div class="campeao"><i>${u.esc(f.t[f.v], 36)}</i><div><span>${u.liga} de ${u.ano}</span><b>${nomeT(f, f.v, u)} campeão</b></div></div>` : '';
  const quem = m.b === 'bra.camp.paulista' ? 'O adversário sai quando as 4 quartas acabarem.' : m.b === 'conmebol.libertadores' ? 'O adversário aparece quando o jogo for marcado.' : 'O adversário sai no sorteio.';
  const esp = m.espera.map((v, k) => v.length ? `<p class="nota">Já ${EM[cols[k + 1]]}: <b>${v.map(i => u.h(u.nome(i))).join(', ')}</b>. ${quem}</p>` : '').join('');
  return `${camp}<div class="fs">${cols.map(x => `<span>${nomeFase(x, m.b)}</span>`).join('')}</div><div class="chave" style="height:${AL}px"><svg viewBox="0 0 ${K * 100} ${AL}" preserveAspectRatio="none" aria-hidden="true">${linhas.filter(x => !x.includes('"eu"')).join('')}${linhas.filter(x => x.includes('"eu"')).join('')}</svg>${vagas.map((v, k) => v.map((t, s) => `<div class="vaga" style="left:${100 / K * k}%;width:${100 / K}%;top:${y(k, s)}px">${vaga(t, u, sel)}</div>`).join('')).join('')}</div>${esp}${m.oculto ? '<p class="nota">Parte da chave está escondida por causa do jogo silenciado.</p>' : ''}${sel ? `<h2 class="lt">${nomeFase(sel.f, m.b)}</h2>${bloco(sel, u)}` : ''}${m.antes.length ? `<h2 class="lt">Fases anteriores</h2>${m.antes.map(x => dobra(x, m, u)).join('')}` : ''}`;
}
const sg = n => n > 0 ? '+' + n : String(n).replace('-', '−');
export function telaGrupos(gs, u) {
  if (!gs.length) return '<p class="vazio">Os grupos entram aqui depois do sorteio.</p>';
  return [...gs].sort((a, b) => b.ts.some(t => t.id === u.eu) - a.ts.some(t => t.id === u.eu)).map(g => `<div class="grp"><h2>${u.h(g.n)}</h2><div class="l c"><span></span><span></span><span>Time</span><span>Pts</span><span>J</span><span>SG</span></div>${g.ts.map(t => `<div class="l ${t.id === u.eu ? 'che' : ''} ${t.pos <= 2 ? 'z1' : t.pos === 3 ? 'z3' : ''}"><span>${t.pos}</span>${u.esc(t.id, 22)}<span>${u.h(t.n)}</span><b>${t.pt}</b><span>${t.j}</span><span>${sg(t.sg)}</span></div>`).join('')}</div>`).join('') + '<div class="zona"><span><i style="background:var(--z1)"></i>Oitavas</span><span><i style="background:var(--risco)"></i>Sul-Americana</span></div>';
}
export const troca = (op, at) => `<div class="troca" role="group">${op.map(([k, n]) => `<button data-parte="${k}" aria-pressed="${k === at}">${n}</button>`).join('')}</div>`;
