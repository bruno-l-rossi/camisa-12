// Avisos deste aparelho: 1 nível por campeonato, em cada time. Os níveis e o que cada um manda estão em times.js.
import { TIMES, padrao, ligado, limpa } from './times.js';
// Estados: '' (sem serviço, sem rede ou navegador sem suporte), 'desligado', 'ligado', 'instalar' (iPhone fora da Tela de Início), 'bloqueado'.
export let estado = '';
const PEND = 'pc:pendente', QUER = 'pc:quer', ULT = 'pc:estado';
const le = k => { try { return localStorage.getItem(k) || ''; } catch { return ''; } }, grava = (k, v) => { try { localStorage.setItem(k, v); } catch { /* sem armazenamento */ } };
// O que a pessoa pediu: { che: { v: níveis de agora, g: níveis de antes de desligar } }. null é quem nunca respondeu.
// Na versão de 1 time, o pedido era 1 palavra, guardada em pc:aviso.
let quer = (() => {
  try { const q = JSON.parse(le(QUER)); if (q && typeof q === 'object') return Object.fromEntries(Object.keys(TIMES).filter(k => q[k]).map(k => [k, { v: limpa({ [k]: q[k].v })[k] || padrao(k, 'nada'), g: limpa({ [k]: q[k].g })[k] }])); } catch { /* ainda não tem */ }
  const m = le('pc:aviso'), k = TIMES[le('pc:time')] ? le('pc:time') : 'che'; return ['time', 'todos'].includes(m) ? { [k]: { v: padrao(k, m) } } : m === 'nada' ? {} : null;
})();
const poe = q => { quer = q; grava(QUER, JSON.stringify(q)); };
if (quer && !le(QUER)) poe(quer); // passa pro formato novo já: trocar de time no app não pode mudar os avisos de quem veio da versão antiga
const ativos = () => limpa(Object.fromEntries(Object.entries(quer || {}).map(([k, x]) => [k, x.v])));
let pedindo = false; // a tela já mostra o pedido enquanto o celular e o servidor não respondem
// Antes de o servidor responder vale o estado da última visita. Sem isso, a lista abre toda desligada e uma troca apaga os outros times.
const valendo = () => pedindo || sino() === 'ligado';
// O que está valendo de verdade, com permissão e tudo.
export const nivelDe = (k, l) => valendo() && ativos()[k]?.[l] || 'nada';
export const times = () => valendo() ? Object.keys(ativos()) : [];
export const conhece = k => !!quer?.[k];
export const recusou = () => !!quer && !Object.keys(ativos()).length;
// A resposta em 1 palavra, pra 1ª abertura: 'time', 'todos', 'nada' ou '' (não respondeu, ou escolheu por campeonato).
export const modoDe = k => { const q = quer && ativos(), ks = q && Object.keys(q); return !q ? '' : !ks.length ? 'nada' : String(ks) !== k ? '' : ['time', 'todos'].find(m => Object.entries(padrao(k, m)).every(([l, n]) => q[k][l] === n)) || ''; };
export const sino = () => estado || le(ULT);
export const aceso = () => times().length > 0;
const anota = () => { if (estado) grava(ULT, estado); };
export const pode = () => suporta() || iphone();
const post = async (rota, corpo) => { const r = await fetch('/api/' + rota, { method: 'POST', signal: AbortSignal.timeout(25000), headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) }); if (!r.ok) throw new Error((await r.json().catch(() => ({}))).erro || 'HTTP ' + r.status); };
const b64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const suporta = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const iphone = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const instalado = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const marca = v => { try { v ? localStorage.setItem(PEND, '1') : localStorage.removeItem(PEND); } catch { /* sem armazenamento */ } };
const devendo = () => { try { return !!localStorage.getItem(PEND); } catch { return false; } };
let chave = '', reg = null, mudos = () => [], quem = () => 'che', semRede = false, indo = null, pronto = null, servido = null, ocupado = null;
const inscrito = async () => reg && await reg.pushManager.getSubscription();
// Cópia dos silenciados que o sw.js lê antes de mostrar um aviso. Funciona sem sinal.
const copia = async () => { try { await (await caches.open('silenciados')).put('/silenciados', Response.json(mudos().map(String))); } catch { /* sem armazenamento */ } };
// Manda a lista atual. Se ela mudar durante o envio, manda de novo.
const resumo = () => JSON.stringify([mudos(), ativos()]);
async function manda(novo) { const s = await inscrito(); let l; do { l = resumo(); await post('inscrever', { sub: s.toJSON(), mudos: mudos(), quer: ativos(), novo }); novo = false; servido = l; } while (l !== resumo()); marca(false); }

export function inicia(lista, time) { if (lista) mudos = lista; if (time) quem = time; return pronto = prepara().finally(anota); }
async function prepara() {
  semRede = false; await copia();
  try {
    if (!suporta()) { if (iphone() && !instalado() && (await fetch('/api/chave')).ok) estado = 'instalar'; return; }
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
export const poeNivel = (k, l, n) => troca(k, { v: { ...(ligado(base()[k]?.v) ? base()[k].v : padrao(k, 'nada')), [l]: n } });
export const poeTime = (k, sim) => { const x = base()[k]; troca(k, sim ? { v: ligado(x?.g) ? x.g : padrao(k, 'time') } : { v: padrao(k, 'nada'), g: x?.v }); };
export const poeModo = (k, m) => { quer = {}; troca(k, { v: padrao(k, m) }); };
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
