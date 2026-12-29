// Avisos deste aparelho: 1 nível por campeonato, em cada time. Os níveis e o que cada um manda estão em times.js.
import { TIMES, torneios, completa, padrao, ligado, limpa } from './times.js';
// Estados: '' (sem serviço, sem rede ou navegador sem suporte), 'desligado', 'ligado', 'instalar' (iPhone fora da Tela de Início), 'bloqueado'.
export let estado = '';
const PEND = 'pc:pendente', QUER = 'pc:quer', ULT = 'pc:estado';
const le = k => { try { return localStorage.getItem(k) || ''; } catch { return ''; } }, grava = (k, v) => { try { localStorage.setItem(k, v); } catch { /* sem armazenamento */ } };
// O que a pessoa pediu: { che: { v: níveis de agora, g: níveis de antes de desligar } }. null é quem nunca respondeu.
// Na versão de 1 time, o pedido era 1 palavra, guardada em pc:aviso.
// Na tela antiga dava pra ligar só "Outros torneios". A linha saiu, e quem tinha só ela passa a receber os jogos do time, pra não ficar sem aviso.
const soOutros = (k, v) => v.outros === 'time' && torneios(k).every(l => v[l] === 'nada') ? padrao(k, 'time') : v;
let quer = (() => {
  try { const q = JSON.parse(le(QUER)); if (q && typeof q === 'object') return Object.fromEntries(Object.keys(TIMES).filter(k => q[k]).map(k => [k, { v: soOutros(k, limpa({ [k]: q[k].v })[k] || padrao(k, 'nada')), g: limpa({ [k]: q[k].g })[k] }])); } catch { /* ainda não tem */ }
  const m = le('pc:aviso'), k = TIMES[le('pc:time')] ? le('pc:time') : 'che'; return ['time', 'todos'].includes(m) ? { [k]: { v: padrao(k, m) } } : m === 'nada' ? {} : null;
})();
const poe = q => { quer = q; grava(QUER, JSON.stringify(q)); };
if (quer && !le(QUER)) poe(quer); // passa pro formato novo já: trocar de time no app não pode mudar os avisos de quem veio da versão antiga
const ativos = () => limpa(Object.fromEntries(Object.entries(quer || {}).map(([k, x]) => [k, completa(k, x.v)])));
let pedindo = false; // a tela já mostra o pedido enquanto o celular e o servidor não respondem
// Antes de o servidor responder vale o estado da última visita. Sem isso, a lista abre toda desligada e uma troca apaga os outros times.
const valendo = () => pedindo || sino() === 'ligado';
// O que está valendo de verdade, com permissão e tudo.
export const nivelDe = (k, l) => valendo() && ativos()[k]?.[l] || 'nada';
export const times = () => valendo() ? Object.keys(ativos()) : [];
export const conhece = k => !!quer?.[k];
export const recusou = () => !!quer && !Object.keys(ativos()).length;
export const sino = () => estado || le(ULT);
export const aceso = () => times().length > 0;
const anota = () => { if (estado) grava(ULT, estado); };
export const pode = () => suporta() || iphone();
const post = async (rota, corpo) => { const r = await fetch('/api/' + rota, { method: 'POST', signal: AbortSignal.timeout(25000), headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) }); if (!r.ok) throw new Error((await r.json().catch(() => ({}))).erro || 'HTTP ' + r.status); };
const b64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const suporta = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const iphone = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const instalado = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
// iPhone ou iPad no Safari: aviso só chega depois de pôr o app na Tela de Início.
export const falta = () => iphone() && !instalado() && !suporta();
const marca = v => { try { v ? localStorage.setItem(PEND, '1') : localStorage.removeItem(PEND); } catch { /* sem armazenamento */ } };
const devendo = () => { try { return !!localStorage.getItem(PEND); } catch { return false; } };
let chave = '', reg = null, mudos = () => [], quem = () => 'che', semRede = false, indo = null, pronto = null, servido = null, ocupado = null;
const inscrito = async () => reg && await reg.pushManager.getSubscription();
// Cópia dos silenciados que o sw.js lê antes de mostrar um aviso. Funciona sem sinal.
const copia = async () => { try { await (await caches.open('silenciados')).put('/silenciados', Response.json(mudos().map(String))); } catch { /* sem armazenamento */ } };
// Jogos silenciados pelo botão da notificação, com o app fechado. O sw.js anota em `/pedidos`; só sai de lá depois de entrar na lista do app.
export async function colhe(lista, poe) {
  try { const c = await caches.open('silenciados'), r = await c.match('/pedidos'); if (!r) return []; const v = (await r.json()).map(String); mudos = lista; v.forEach(poe); await copia(); await c.delete('/pedidos'); return v; } catch { return []; }
}
// Manda a lista atual. Se ela mudar durante o envio, manda de novo.
const resumo = () => JSON.stringify([mudos(), ativos()]);
async function manda(novo) { const s = await inscrito(); let l; do { l = resumo(); await post('inscrever', { sub: s.toJSON(), mudos: mudos(), quer: ativos(), novo }); novo = false; servido = l; } while (l !== resumo()); marca(false); }

export function inicia(lista, time) { if (lista) mudos = lista; if (time) quem = time; return pronto = prepara().finally(anota); }
async function prepara() {
  semRede = false; await copia();
  try {
    if (!suporta()) { if (falta() && (await fetch('/api/chave')).ok) estado = 'instalar'; return; }
    reg = await navigator.serviceWorker.register('/sw.js');
    const s = await inscrito();
    if (!chave) { const r = await fetch('/api/chave', { signal: AbortSignal.timeout(12000) }); if (r.status === 404) return; if (!r.ok) throw new Error('HTTP ' + r.status); chave = (await r.json()).chave; }
    if (Notification.permission === 'denied') { estado = 'bloqueado'; return; }
    estado = s && Notification.permission === 'granted' ? 'ligado' : 'desligado';
    // Aviso ligado antes de existir a pergunta: segue no campeonato inteiro. E quem desligou sem sinal termina de desligar agora.
    if (estado === 'ligado' && !quer) poe({ [quem()]: { v: padrao(quem(), 'todos') } });
    if (estado === 'ligado' && !Object.keys(ativos()).length) { await desligar(); return; }
    if (estado === 'ligado') await manda().catch(e => { marca(true); console.warn('avisos', e); });
  } catch (e) { semRede = true; console.warn('avisos', e); }
}
export async function ligar() {
  try {
    const p = await Notification.requestPermission(); // tem que ser a 1ª coisa depois do toque
    if (p !== 'granted') { estado = p === 'denied' ? 'bloqueado' : 'desligado'; return p === 'denied' ? 'O celular bloqueou os avisos. Libere nos ajustes dele.' : 'Os avisos ficaram desligados.'; }
    await pronto; if (!chave) await inicia(); if (!chave) throw new Error('sem serviço'); // na 1ª abertura, o toque pode vir antes da chave
    reg = await navigator.serviceWorker.register('/sw.js'); // se a instalação falhou antes, tenta outra vez
    await Promise.race([navigator.serviceWorker.ready, new Promise((_, n) => setTimeout(n, 30000, new Error('instalação demorou')))]);
    const s = await inscrito() || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(chave) });
    try { await manda(true); } catch (e) { await s.unsubscribe(); throw e; }
    estado = 'ligado';
    return 'Pronto. Um aviso de teste deve chegar em instantes.';
  } catch (e) { console.warn('avisos', e); return e.message === 'cheio' ? 'O limite de aparelhos foi atingido.' : 'Não consegui ligar os avisos. Tente de novo.'; }
}
export async function desligar() {
  try { const s = await inscrito(); if (s) { await post('sair', { endpoint: s.endpoint }).catch(() => {}); await s.unsubscribe(); } estado = 'desligado'; marca(false); return 'Avisos desligados.'; }
  catch (e) { console.warn('avisos', e); return 'Não consegui desligar. Tente de novo.'; }
}
// Trocas da tela. Só mudam o pedido; quem manda pro celular e pro servidor é o aplica().
// Sem permissão, nada está ligado de verdade: o que ficou guardado vira só lembrança.
const base = () => valendo() ? { ...quer } : Object.fromEntries(Object.entries(quer || {}).map(([k, x]) => [k, { v: padrao(k, 'nada'), g: ligado(x.v) ? x.v : x.g }]));
const troca = (k, x) => { poe({ ...base(), [k]: x }); pedindo = true; };
// `l` é o campeonato, ou '*' pra todos do time de uma vez.
export const poeNivel = (k, l, n) => { const b = base()[k]?.v; troca(k, { v: completa(k, { ...(ligado(b) ? b : padrao(k, 'nada')), ...Object.fromEntries((l === '*' ? torneios(k) : [l]).map(x => [x, n])) }) }); };
export const desliga = k => troca(k, { v: padrao(k, 'nada'), g: base()[k]?.v });
// Religa com a escolha de antes. Devolve false se o time nunca teve uma: aí a tela pergunta.
export const religa = k => { const g = base()[k]?.g; if (!ligado(g)) return false; troca(k, { v: g }); return true; };
// 1ª abertura: a lista começa vazia e é rascunho até o Confirmar. Quem volta ou recarrega acha o que tinha marcado.
export const rascunho = () => { pedindo = true; };
export const confirma = () => poe(quer || {}); // sem nada marcado, vale como "não quero"
// Devolve o texto pra mostrar, ou '' se não há o que dizer.
// Uma troca por vez: quem toca em outra opção no meio espera a anterior acabar, e só a última vale.
let vez = 0;
export async function aplica() {
  const n = ++vez; while (ocupado) await ocupado; if (n !== vez) return null; // outra troca veio depois e responde por esta
  const p = envia(); ocupado = p.catch(() => {}); try { return await p; } finally { ocupado = null; if (n === vez) pedindo = false; anota(); }
}
const SEM = 'Sem sinal pra avisar o servidor. Tento de novo sozinho.';
async function envia() {
  if (!estado && sino() === 'ligado') { await pronto; if (!estado) { marca(true); return SEM; } }
  if (!Object.keys(ativos()).length) return estado === 'ligado' ? desligar() : '';
  if (estado === 'instalar' || !suporta()) return '';
  if (estado !== 'ligado') return ligar(); // sem nada antes: o pedido de permissão precisa sair junto do toque
  if (servido === resumo()) return '';
  return await sincroniza() ? '' : SEM;
}
// Depois de silenciar, reativar ou trocar de opção. Devolve false se o servidor ainda não sabe.
export async function sincroniza() {
  await copia();
  if (estado === 'desligado' || estado === 'instalar' || estado === 'bloqueado') return true;
  marca(true);
  try { if (estado !== 'ligado') { await inicia(); if (estado !== 'ligado') { if (!semRede) marca(false); return !semRede; } return !devendo(); } await manda(); return true; } catch (e) { console.warn('avisos', e); return false; }
}
// Chamado a cada volta do app: tenta de novo o que ficou pra trás. Devolve true se o estado mudou.
export async function pendente() {
  if (indo || !(semRede || devendo())) return false; const a = estado;
  try { indo = semRede ? inicia() : sincroniza(); await indo; } finally { indo = null; }
  return a !== estado;
}
