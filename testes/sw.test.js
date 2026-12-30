import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import vm from 'node:vm';
import { cabe } from '../servidor/push.js';
// Roda o app/sw.js de verdade com um celular de mentira: `tela` são as notificações visíveis.
function celular(mudos = []) {
  const ouve = {}, c = { tela: [], abas: [], abriu: [], pedidos: [], posts: [], escudos: [], rede: true }, self = { location: { origin: 'https://x.dev' }, clients: { matchAll: async () => c.abas, openWindow: async u => { c.abriu.push(u); } }, addEventListener: (n, f) => { ouve[n] = f; }, registration: { pushManager: { getSubscription: async () => ({ toJSON: () => ({ endpoint: 'e' }) }) }, getNotifications: async ({ tag } = {}) => c.tela.filter(x => !tag || x.tag === tag).map(x => Object.assign(x, { close: () => { c.tela = c.tela.filter(y => y !== x); } })), showNotification: async (title, o) => { await null; c.tela = [...c.tela.filter(x => !o.tag || x.tag !== o.tag), { title, ...o }]; } } };
  vm.runInNewContext(fs.readFileSync(new URL('../app/sw.js', import.meta.url), 'utf8'), { self, String, URL, Response, AbortSignal, fetch: async (u, o) => { if (!c.rede) throw new Error('sem rede'); if (/teamlogos|logos/.test(u)) { c.escudos.push(u); if (c.demora) await new Promise(r => setTimeout(r, c.demora.shift())); c.ultimoEsc = u.match(/(\d+)\.png/)[1]; return new Response('x'); } c.posts.push([u, JSON.parse(o.body)]); return new Response('{}'); }, btoa, createImageBitmap: async () => ({ width: 10, height: 20 }), OffscreenCanvas: class { getContext() { return { fillRect() { }, drawImage(...a) { if (a.length > 3) c.desenho = a.slice(1); }, getImageData: (x, y, w, h) => { const data = new Uint8ClampedArray(w * h * 4); for (let i = 0; i < w * h; i++) if (Math.floor(i / w) >= 5 && Math.floor(i / w) < 15) data.fill(255, i * 4, i * 4 + 4); return { data }; } }; } async convertToBlob() { return new Blob([c.ultimoEsc]); } }, caches: { open: async () => ({ match: async k => Response.json(k === '/pedidos' ? c.pedidos : mudos), put: async (k, r) => { assert.equal(k, '/pedidos'); c.pedidos = await r.json(); } }) } });
  c.chega = async (...as) => { const p = []; as.forEach(a => ouve.push({ data: { json: () => JSON.parse(cabe(a)) }, waitUntil: x => p.push(x) })); await Promise.all(p); };
  c.toca = async (n, action = '') => { let p; ouve.notificationclick({ action, notification: { ...n, close: () => { c.tela = c.tela.filter(x => x !== n); } }, waitUntil: x => { p = x; } }); await p; };
  return c;
}
const aviso = (id, titulo, texto) => ({ titulo, texto, tag: 'jogo-' + id, ids: [id], url: '/#/jogo/' + id });

test('1 notificação por jogo: o gol novo troca só a do jogo dele, e toca de novo', async () => {
  const c = celular(); await c.chega(aviso('1', 'A 1 - 0 B', 'X'), aviso('2', 'C 1 - 0 D', 'Y')); await c.chega(aviso('1', 'A 2 - 0 B', 'Z\nX'));
  assert.deepEqual(c.tela.map(x => [x.title, x.body]), [['C 1 - 0 D', 'Y'], ['A 2 - 0 B', 'Z\nX']]); assert.ok(c.tela.every(x => x.renotify)); assert.equal(c.tela[1].data.url, '/#/jogo/1');
});
test('gol anulado: corrige sem som a que está na tela, e não cria nenhuma se ela foi limpa', async () => {
  const c = celular(), nulo = { ...aviso('1', 'A 0 - 0 B', 'Gol anulado: A'), mudo: true }; await c.chega(aviso('1', 'A 1 - 0 B', 'X')); await c.chega(nulo);
  assert.equal(c.tela.length, 1); assert.deepEqual([c.tela[0].title, c.tela[0].silent, c.tela[0].renotify], ['A 0 - 0 B', true, false]); c.tela = []; await c.chega(nulo); assert.equal(c.tela.length, 0);
});
test('jogo silenciado sem sinal: a notificação dele fica neutra, e a dos outros não muda', async () => {
  const mudos = [], c = celular(mudos); await c.chega(aviso('1', 'A 1 - 0 B', 'X'), aviso('2', 'C 1 - 0 D', 'Y')); mudos.push('1'); await c.chega(aviso('1', 'A 2 - 0 B', 'Z'));
  assert.equal(c.tela.length, 2); assert.equal(c.tela[1].title, 'Atualização da rodada'); assert.ok(!/A |X|Z/.test(c.tela[1].body + c.tela[1].title)); assert.equal(c.tela[0].title, 'C 1 - 0 D');
});
test('toque: abre a página do jogo, com o app fechado ou aberto', async () => {
  const c = celular(); await c.chega(aviso('7', 'A [1] - 0 B', 'X')); await c.toca(c.tela[0]); assert.deepEqual(c.abriu, ['https://x.dev/#/jogo/7']);
  const foi = []; c.abas = [{ focus: async () => foi.push('foco'), navigate: async u => foi.push(u) }]; await c.chega(aviso('7', 'A [2] - 0 B', 'X')); await c.toca(c.tela.at(-1)); assert.deepEqual(foi, ['foco', 'https://x.dev/#/jogo/7']); assert.equal(c.abriu.length, 1);
});
test('todo arquivo que o app importa está na lista que abre sem sinal', () => {
  const ler = f => fs.readFileSync(new URL('../app/' + f, import.meta.url), 'utf8'), sw = ler('sw.js'), js = fs.readdirSync(new URL('../app/', import.meta.url)).filter(f => /\.js$/.test(f) && f !== 'sw.js');
  for (const f of [...js, 'app.css', 'numeros-paulista.json', 'numeros-brasileirao.json', 'numeros-copas.json']) assert.ok(sw.includes(`'/${f}'`), f + ' fora da lista do sw.js');
});
// Rede e armazenamento de mentira: `site` é o que está no ar.
function guarda(site) {
  const ouve = {}, pastas = new Map(), avisos = [], est = { rede: true, pedidos: [] }, self = { location: { origin: 'https://x.dev' }, skipWaiting() {}, clients: { claim: async () => {}, matchAll: async () => [{ postMessage: m => avisos.push(m) }] }, addEventListener: (n, f) => { ouve[n] = f; } };
  const resp = (u, v) => site.corta === u ? new Response(new ReadableStream({ start: c => { c.enqueue(new TextEncoder().encode('meio')); c.error(new Error('caiu')); } }), { headers: { etag: v } }) : site.pagina === u ? new Response('<!doctype html>', { headers: { etag: 'pag', 'content-type': 'text/html; charset=utf-8' } }) : new Response(v, { headers: { etag: v.length > 99 ? String(v.length) : encodeURIComponent(v) } });
  const caches = { open: async p => { if (!pastas.has(p)) pastas.set(p, new Map()); const cx = pastas.get(p); return { match: async k => cx.get(k)?.clone(), put: async (k, r) => { const b = await r.arrayBuffer(); cx.set(k, new Response(b, { headers: r.headers })); } }; }, keys: async () => [...pastas.keys()], delete: async p => pastas.delete(p) };
  const fetch = async x => { const u = typeof x === 'string' ? x : new URL(x.url).pathname; est.pedidos.push(u); if (!est.rede || site.cai === u) throw new Error('sem rede'); return resp(u, site[u] || site.v); };
  let agora = 1e12; const D = class extends Date { static now() { return agora; } }; vm.runInNewContext(fs.readFileSync(new URL('../app/sw.js', import.meta.url), 'utf8'), { self, String, URL, caches, fetch, AbortSignal, Date: D, Promise, Error, Response, TextDecoder, RegExp, setTimeout: f => setImmediate(f) });
  const roda = async (n, e) => { const p = []; let r; ouve[n]({ ...e, waitUntil: x => p.push(x), respondWith: x => { r = x; } }); const t = r && await (await r).text(); await Promise.all(p); return t; };
  return { est, avisos, pastas, instala: () => roda('install', {}), abre: (u, mode = 'no-cors') => roda('fetch', { request: { url: 'https://x.dev' + u, method: 'GET', mode } }), passa: ms => { agora += ms; } };
}
test('abre com a versão guardada, troca por trás e avisa o app; sem sinal, segue com ela', async () => {
  const site = { v: 'v1' }, g = guarda(site); await g.instala(); assert.equal(g.avisos.length, 0); site.v = 'v2'; g.passa(7e4);
  assert.equal(await g.abre('/', 'navigate'), 'v1'); assert.deepEqual(g.avisos, ['nova']); assert.equal(await g.abre('/app.js'), 'v2'); g.est.rede = false; g.passa(7e4); assert.equal(await g.abre('/', 'navigate'), 'v2'); assert.equal(await g.abre('/numeros.json'), 'v2');
});
test('versão que chegou pela metade não entra', async () => { const site = { v: 'v1' }, g = guarda(site); await g.instala(); site.v = 'v2'; site.cai = '/dados.js'; g.passa(7e4); await g.abre('/', 'navigate'); assert.equal(await g.abre('/app.js'), 'v1'); assert.equal(g.avisos.length, 0); });
test('números novos vêm da rede, e não contam como versão nova do app', async () => { const site = { v: 'v1' }, g = guarda(site); await g.instala(); site['/numeros.json'] = 'n2'; assert.equal(await g.abre('/numeros.json'), 'n2'); site['/numeros.json'] = 'n3'; g.passa(7e4); await g.abre('/', 'navigate'); assert.equal(g.avisos.length, 0); });
test('conexão que cai no meio de 1 arquivo: a versão antiga fica inteira', async () => {
  const site = { v: 'v1' }, g = guarda(site); await g.instala(); site.v = 'v2'; site.corta = '/gestos.js'; g.passa(7e4); await g.abre('/', 'navigate'); assert.equal(g.avisos.length, 0);
  g.est.rede = false; for (const u of ['/app.js', '/gestos.js', '/dados.js']) assert.equal(await g.abre(u), 'v1'); g.est.rede = true; site.corta = ''; g.passa(7e4); await g.abre('/', 'navigate'); for (const u of ['/app.js', '/gestos.js']) assert.equal(await g.abre(u), 'v2'); assert.deepEqual(g.avisos, ['nova']);
});
test('1ª visita: número ou imagem que falha não impede a instalação; código que falha, sim. E a pasta da versão anterior do app sai', async () => {
  const site = { v: 'v1', cai: '/numeros-copas.json' }, g = guarda(site); g.pastas.set('app', new Map()); g.pastas.set('silenciados', new Map()); await g.instala(); assert.equal(await g.abre('/app.js'), 'v1'); assert.ok(!g.pastas.has('app')); assert.ok(g.pastas.has('silenciados'));
  await assert.rejects(guarda({ v: 'v1', cai: '/app.js' }).instala());
});
test('site no meio da publicação: página no lugar do arquivo não entra, e a versão antiga fica inteira', async () => {
  for (const u of ['/gestos.js', '/app.css']) {
    const site = { v: 'v1' }, g = guarda(site); await g.instala(); site.v = 'v2'; site.pagina = u; g.passa(7e4); await g.abre('/', 'navigate'); assert.equal(await g.abre('/app.js'), 'v1'); assert.equal(await g.abre(u), 'v1'); assert.equal(g.avisos.length, 0);
    site.pagina = ''; g.passa(7e4); await g.abre('/', 'navigate'); assert.equal(await g.abre(u), 'v2');
  }
  await assert.rejects(guarda({ v: 'v1', pagina: '/gestos.js' }).instala()); const site = { v: 'v1' }, g = guarda(site); await g.instala(); site.pagina = '/numeros.json'; assert.equal(await g.abre('/numeros.json'), 'v1');
});
test('site no meio da publicação: arquivo antigo que não encaixa no novo segura a troca', async () => {
  const site = { v: 'v1' }, g = guarda(site); await g.instala(); Object.assign(site, { v: 'v2', '/app.js': "import { deslize, novo as n } from './gestos.js';", '/gestos.js': 'export const deslize = 1;' }); g.passa(7e4); await g.abre('/', 'navigate'); assert.equal(await g.abre('/app.js'), 'v1');
  site['/gestos.js'] = 'export const deslize = 1, novo = 2;'; g.passa(7e4); await g.abre('/', 'navigate'); assert.match(await g.abre('/app.js'), /novo/); assert.deepEqual(g.avisos, ['nova']);
});
test('os arquivos de verdade encaixam: a conferência não pode travar a atualização', async () => {
  const site = { v: 'x' }; for (const f of fs.readdirSync(new URL('../app/', import.meta.url)).filter(f => f.endsWith('.js') && f !== 'sw.js')) site['/' + f] = fs.readFileSync(new URL('../app/' + f, import.meta.url), 'utf8');
  const g = guarda(site); await g.instala(); assert.equal(await g.abre('/app.js'), site['/app.js']);
});
test('Silenciar jogo na notificação: fecha as do jogo, avisa o servidor e o app, e o próximo gol chega sem placar', async () => {
  const c = celular(['5']), app = []; c.abas = [{ postMessage: m => app.push(m) }]; await c.chega(aviso('1', 'A [1] - 0 B', 'X'), { ...aviso('1', 'A x B', '4-3-3'), tag: 'jogo-1-363' }, aviso('2', 'C 1 - 0 D', 'Y'));
  assert.equal(JSON.stringify(c.tela[0].actions), '[{"action":"silenciar","title":"Silenciar jogo"}]'); await c.toca(c.tela[0], 'silenciar'); assert.deepEqual(c.tela.map(x => x.title), ['C 1 - 0 D']); assert.deepEqual(c.abriu, []); assert.deepEqual(app, ['silenciou']);
  assert.deepEqual(c.posts, [['/api/inscrever', { sub: { endpoint: 'e' }, mudos: ['5', '1'] }]]); await c.chega(aviso('1', 'A [2] - 0 B', 'Z')); const n = c.tela.at(-1); assert.equal(n.title, 'Atualização da rodada'); assert.equal(n.actions, undefined);
});
test('Silenciar sem sinal vale no celular na hora; fim de jogo e aviso de teste não têm o botão', async () => {
  const c = celular(); c.rede = false; await c.chega(aviso('1', 'A [1] - 0 B', 'X')); await c.toca(c.tela[0], 'silenciar'); assert.deepEqual(c.pedidos, ['1']); await c.chega(aviso('1', 'A [2] - 0 B', 'Z')); assert.equal(c.tela[0].title, 'Atualização da rodada');
  c.tela = []; await c.chega(aviso('2', 'C 1 - 0 D', 'Fim de jogo'), aviso('3', 'E 1 - [1] F', "Fim de jogo\nZé 90'"), { titulo: 'Avisos ligados', texto: 'x', tag: 'teste', url: '/' }); assert.ok(c.tela.every(x => !x.actions));
});
test('gol mostra o escudo de quem marcou; sem sinal, sem escudo pedido ou com jogo silenciado, o logo do app', async () => {
  const c = celular(['9']), so = async a => { c.tela = []; await c.chega(a); return c.tela[0].icon; }, b = x => 'data:image/png;base64,' + btoa(x), g = { ...aviso('1', 'Chelsea [1] - 0 Liverpool', 'X'), esc: '363' };
  assert.equal(await so(g), b('363')); assert.equal(await so({ ...g, esc: '364' }), b('364')); assert.equal(await so({ ...g, esc: '17635' }), b('17635')); assert.equal(c.escudos.at(-1), '/logos/17635.png');
  assert.equal(await so(aviso('1', 'A 1 - 0 B', 'Fim de jogo')), '/icone-2-192.png'); assert.equal(await so({ ...g, esc: '../x' }), '/icone-2-192.png'); assert.equal(await so({ ...g, ids: ['9'] }), '/icone-2-192.png'); c.rede = false; assert.equal(await so(g), '/icone-2-192.png'); assert.equal(c.tela[0].title, 'Chelsea [1] - 0 Liverpool');
});
test('escudo lento no 1º gol não põe o placar velho por cima do 2º', async () => {
  const c = celular(); c.demora = [60, 1]; await c.chega({ ...aviso('1', 'A [1] - 0 B', 'X'), esc: '363' }, { ...aviso('1', 'A 1 - [1] B', 'Y'), esc: '364' }); assert.deepEqual(c.tela.map(x => x.title), ['A 1 - [1] B']);
});
test('escudo perde a sobra transparente e ocupa a imagem toda', async () => { // o de mentira tem 10x20, com 5 linhas vazias em cima e embaixo
  const c = celular(); await c.chega({ ...aviso('1', 'A [1] - 0 B', 'X'), esc: '363' }); assert.deepEqual([...c.desenho], [0, 5, 10, 10, 4, 4, 184, 184]);
});
