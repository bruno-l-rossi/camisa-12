// Envio de aviso pro celular (Web Push): cifra o texto (RFC 8291) e assina o pedido (RFC 8292).
const te = new TextEncoder(), ES = { name: 'ECDSA', namedCurve: 'P-256' }, DH = { name: 'ECDH', namedCurve: 'P-256' };
export const de64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
export const em64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const junta = (...ps) => { const o = new Uint8Array(ps.reduce((n, p) => n + p.length, 0)); let i = 0; for (const p of ps) { o.set(p, i); i += p.length; } return o; };

export async function novaChave() {
  const p = await crypto.subtle.generateKey(ES, true, ['sign', 'verify']);
  return { privada: await crypto.subtle.exportKey('jwk', p.privateKey), publica: em64(await crypto.subtle.exportKey('raw', p.publicKey)) };
}
async function hkdf(sal, ikm, info, n) {
  const k = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: sal, info }, k, n * 8));
}
// `fixo` só existe pro teste com o exemplo oficial da norma.
export async function cifra(texto, p256dh, auth, fixo) {
  const ua = de64(p256dh), par = fixo?.par || await crypto.subtle.generateKey(DH, true, ['deriveBits']), sal = fixo?.sal || crypto.getRandomValues(new Uint8Array(16));
  const as = new Uint8Array(await crypto.subtle.exportKey('raw', par.publicKey)), pub = await crypto.subtle.importKey('raw', ua, DH, false, []);
  const seg = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: pub }, par.privateKey, 256));
  const ikm = await hkdf(de64(auth), seg, junta(te.encode('WebPush: info\0'), ua, as), 32);
  const cek = await hkdf(sal, ikm, te.encode('Content-Encoding: aes128gcm\0'), 16), iv = await hkdf(sal, ikm, te.encode('Content-Encoding: nonce\0'), 12);
  const k = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, junta(te.encode(texto), new Uint8Array([2]))));
  return junta(sal, new Uint8Array([0, 0, 16, 0, as.length]), as, ct);
}
export async function assina(endpoint, chave, dono, agora = Date.now()) {
  const j = o => em64(te.encode(JSON.stringify(o))), base = `${j({ typ: 'JWT', alg: 'ES256' })}.${j({ aud: new URL(endpoint).origin, exp: Math.floor(agora / 1000) + 43200, sub: dono })}`;
  const k = await crypto.subtle.importKey('jwk', chave.privada, ES, false, ['sign']);
  return `vapid t=${base}.${em64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, k, te.encode(base)))}, k=${chave.publica}`;
}
// Só aceita os serviços de aviso conhecidos. Sem isso, o servidor poderia ser usado pra chamar qualquer endereço.
const OK = /^(fcm\.googleapis\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)*notify\.windows\.com)$/;
export function valida(s) {
  try { const u = new URL(s.endpoint); return u.protocol === 'https:' && !u.port && OK.test(u.hostname) && s.endpoint.length < 1000 && de64(s.keys.p256dh).length === 65 && de64(s.keys.auth).length === 16; } catch { return false; }
}
// O texto cabe em ~3 mil bytes. Corta pelo fim, linha a linha, se um dia passar disso.
export function cabe(a) { const t = a.texto.split('\n'); while (t.length > 1 && te.encode(JSON.stringify({ ...a, texto: t.join('\n') })).length > 3000) t.pop(); return JSON.stringify({ ...a, texto: t.join('\n') }); }
// Com `topic`, o serviço guarda só o último aviso daquele tipo enquanto o celular está sem sinal. Gol vai sem, pra chegar todos.
export async function envia(sub, aviso, chave, dono) {
  const r = await fetch(sub.endpoint, { method: 'POST', signal: AbortSignal.timeout(10000), headers: { authorization: await assina(sub.endpoint, chave, dono), 'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream', ttl: '7200', urgency: 'high', ...(aviso.tag && { topic: aviso.tag }) }, body: await cifra(cabe(aviso), sub.keys.p256dh, sub.keys.auth) });
  return r.status;
}
