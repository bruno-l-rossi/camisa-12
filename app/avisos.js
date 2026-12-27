// Liga e desliga o aviso de gol neste aparelho.
// Estados: '' (sem serviço, sem rede ou navegador sem suporte), 'desligado', 'ligado', 'instalar' (iPhone fora da Tela de Início), 'bloqueado'.
export let estado = '';
const PEND = 'pc:pendente';
const post = async (rota, corpo) => { const r = await fetch('/api/' + rota, { method: 'POST', signal: AbortSignal.timeout(25000), headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) }); if (!r.ok) throw new Error((await r.json().catch(() => ({}))).erro || 'HTTP ' + r.status); };
const b64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const suporta = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const iphone = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const instalado = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const marca = v => { try { v ? localStorage.setItem(PEND, '1') : localStorage.removeItem(PEND); } catch { /* sem armazenamento */ } };
const devendo = () => { try { return !!localStorage.getItem(PEND); } catch { return false; } };
let chave = '', reg = null, mudos = () => [], semRede = false, indo = null;
const inscrito = async () => reg && await reg.pushManager.getSubscription();
// Cópia dos silenciados que o sw.js lê antes de mostrar um aviso. Funciona sem sinal.
const copia = async () => { try { await (await caches.open('silenciados')).put('/silenciados', Response.json(mudos().map(String))); } catch { /* sem armazenamento */ } };
// Manda a lista atual. Se ela mudar durante o envio, manda de novo.
async function manda(novo) { const s = await inscrito(); let l; do { l = String(mudos()); await post('inscrever', { sub: s.toJSON(), mudos: mudos(), novo }); novo = false; } while (l !== String(mudos())); marca(false); }

export async function inicia(lista) {
  if (lista) mudos = lista; semRede = false; await copia();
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
    if (p !== 'granted') { estado = p === 'denied' ? 'bloqueado' : 'desligado'; return ''; }
    await navigator.serviceWorker.ready;
    const s = await inscrito() || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(chave) });
    try { await manda(true); } catch (e) { await s.unsubscribe(); throw e; }
    estado = 'ligado'; return 'Pronto. Um aviso de teste deve chegar em instantes.';
  } catch (e) { console.warn('avisos', e); return e.message === 'cheio' ? 'O limite de aparelhos foi atingido.' : 'Não consegui ligar os avisos. Tente de novo.'; }
}
export async function desligar() {
  try { const s = await inscrito(); if (s) { await post('sair', { endpoint: s.endpoint }).catch(() => {}); await s.unsubscribe(); } estado = 'desligado'; marca(false); return 'Avisos desligados.'; }
  catch (e) { console.warn('avisos', e); return 'Não consegui desligar. Tente de novo.'; }
}
// Depois de silenciar ou reativar. Devolve false se o servidor ainda não sabe.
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
