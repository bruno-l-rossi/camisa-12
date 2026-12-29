// Avisos deste aparelho: só o time, o campeonato inteiro ou nada.
// Estados: '' (sem serviço, sem rede ou navegador sem suporte), 'desligado', 'ligado', 'instalar' (iPhone fora da Tela de Início), 'bloqueado'.
export let estado = '';
const PEND = 'pc:pendente', MODO = 'pc:aviso';
// O que a pessoa pediu: 'time', 'todos', 'nada' ou '' (nunca respondeu). Quem já tinha aviso ligado antes das opções segue no campeonato inteiro.
export let modo = (() => { try { const v = localStorage.getItem(MODO); return ['time', 'todos', 'nada'].includes(v) ? v : ''; } catch { return ''; } })();
const pede = v => { modo = v; try { localStorage.setItem(MODO, v); } catch { /* sem armazenamento */ } };
// O que está valendo de verdade, com permissão e tudo.
export const vale = () => estado === 'ligado' ? modo === 'time' ? 'time' : 'todos' : 'nada';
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
const resumo = () => String([mudos(), quem(), vale(), modo]);
async function manda(novo) { const s = await inscrito(); let l; do { l = resumo(); const m = modo; await post('inscrever', { sub: s.toJSON(), mudos: mudos(), time: quem(), modo: modo === 'time' ? 'time' : 'todos', novo }); novo = false; servido = m; } while (l !== resumo()); marca(false); }

export function inicia(lista, time) { if (lista) mudos = lista; if (time) quem = time; return pronto = prepara(); }
async function prepara() {
  semRede = false; await copia();
  try {
    if (!suporta()) { if (iphone() && !instalado() && (await fetch('/api/chave')).ok) estado = 'instalar'; return; }
    reg = await navigator.serviceWorker.register('/sw.js');
    const s = await inscrito();
    if (!chave) { const r = await fetch('/api/chave', { signal: AbortSignal.timeout(12000) }); if (r.status === 404) return; if (!r.ok) throw new Error('HTTP ' + r.status); chave = (await r.json()).chave; }
    if (Notification.permission === 'denied') { estado = 'bloqueado'; return; }
    estado = s && Notification.permission === 'granted' ? 'ligado' : 'desligado';
    if (estado === 'ligado') await manda().catch(e => { marca(true); console.warn('avisos', e); });
  } catch (e) { semRede = true; console.warn('avisos', e); }
}
export async function ligar() {
  try {
    const p = await Notification.requestPermission(); // tem que ser a 1ª coisa depois do toque
    if (p !== 'granted') { estado = p === 'denied' ? 'bloqueado' : 'desligado'; return p === 'denied' ? 'O celular bloqueou os avisos. Libere nos ajustes dele.' : 'Os avisos ficaram desligados.'; }
    await pronto; if (!chave) await inicia(); if (!chave) throw new Error('sem serviço'); // na 1ª abertura, o toque pode vir antes da chave
    await navigator.serviceWorker.ready;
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
// As 3 opções da tela. Devolve o texto pra mostrar, ou '' se não há o que dizer.
// Uma troca por vez: quem toca em outra opção no meio espera a anterior acabar, e só a última vale.
export async function escolhe(v) {
  const meio = !!ocupado; pede(v); while (ocupado) await ocupado; if (modo !== v) return '';
  const p = aplica(v); ocupado = p.catch(() => {}); try { return await p || (meio && estado === 'ligado' && v !== 'nada' ? 'Avisos atualizados.' : ''); } finally { ocupado = null; }
}
async function aplica(v) {
  if (v === 'nada') return estado === 'ligado' ? desligar() : '';
  if (estado === 'instalar' || !suporta()) return '';
  if (estado !== 'ligado') return ligar(); // sem nada antes: o pedido de permissão precisa sair junto do toque
  if (servido === v) return '';
  return await sincroniza() ? 'Avisos atualizados.' : 'Sem sinal pra avisar o servidor. Tento de novo sozinho.';
}
// Depois de silenciar, reativar, trocar de time ou de opção. Devolve false se o servidor ainda não sabe.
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
