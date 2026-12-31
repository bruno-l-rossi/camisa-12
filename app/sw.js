// Recebe o aviso e abre o jogo no toque. Antes de mostrar, confere os jogos silenciados neste aparelho.
// O app inteiro já fica guardado na 1ª visita, pra abrir sem sinal depois. Arquivo novo em app/ entra nesta lista (o teste cobra).
const ARQUIVOS = ['/', '/app.css', '/app.js', '/avisos.js', '/campo.js', '/chave.js', '/chaves.js', '/dados.js', '/destaque.js', '/escolhas.js', '/fotos.js', '/gestos.js', '/lances.js', '/linha.js', '/mata.js', '/narra.js', '/nomes.js', '/perguntas.js', '/rodadas.js', '/rodadas-br.js', '/times.js', '/manifest.webmanifest', '/manifest-che.webmanifest', '/manifest-pal.webmanifest', '/manifest-cap.webmanifest', '/icone-2-180.png', '/logos/17635.png', '/numeros.json', '/numeros-paulista.json', '/numeros-brasileirao.json', '/numeros-copas.json'];
const NUMEROS = /^\/numeros[\w-]*\.json$/;
// Cada versão do app mora numa pasta própria, e `atual` diz qual vale. Assim nunca se mistura arquivo novo com velho, nem se a conexão cair no meio.
let nome = '';
// Durante a publicação, o arquivo que ainda não chegou volta como a página inicial, com cara de certo.
const errado = (u, r) => u !== '/' && /text\/html/.test(r.headers.get('content-type') || '');
// E o antigo pode vir junto dos novos. Cada nome que um arquivo importa tem que existir no outro, senão o app abre em branco.
const encaixa = js => Object.values(js).every(t => [...t.matchAll(/^import \{([^}]*)\} from '\.(\/[\w-]+\.js)'/gm)].every(([, ns, u]) => ns.split(',').every(n => new RegExp(`\\b${n.trim().split(' ')[0]}\\b`).test(js[u] || ''))));
const guardada = async () => { nome ||= await (await (await caches.open('atual')).match('/atual'))?.text() || ''; return nome ? caches.open(nome) : null; };
// Baixa tudo até o fim antes de guardar. Imagem e números podem faltar; código, não. Devolve true se trocou uma versão por outra.
async function confere() {
  const js = {}, c = await guardada(), rs = (await Promise.all(ARQUIVOS.map(async u => {
    try { const r = await fetch(u, { cache: 'no-cache' }); if (!r.ok || errado(u, r)) throw new Error(u + ' ' + r.status); const e = r.headers.get('etag') || '', b = await r.arrayBuffer(); if (/\.js$/.test(u)) js[u] = new TextDecoder().decode(b); return [u, new Response(b, { headers: { 'content-type': r.headers.get('content-type') || '', etag: e } }), !e || (await c?.match(u))?.headers.get('etag') !== e]; }
    catch (x) { if (!/\.(json|png)$/.test(u)) throw x; const v = await c?.match(u); return v ? [u, v, false] : null; }
  }))).filter(Boolean), muda = rs.filter(x => x[2]);
  if (!encaixa(js)) throw new Error('versões misturadas');
  if (c && muda.every(([u]) => NUMEROS.test(u))) { await Promise.all(muda.map(([u, r]) => c.put(u, r))); return false; }
  const novo = 'app-' + Date.now(), d = await caches.open(novo); await Promise.all(rs.map(([u, r]) => d.put(u, r)));
  await (await caches.open('atual')).put('/atual', new Response(novo)); nome = novo;
  for (const k of await caches.keys()) if (/^app(-|$)/.test(k) && k !== novo) await caches.delete(k);
  return !!c;
}
const avisa = async () => { for (const c of await self.clients.matchAll({ type: 'window' })) c.postMessage('nova'); };
let olhou = 0; // 1 conferida por minuto basta. Espera 3 s: a tela que está abrindo termina de ler a versão dela
const renova = async () => { if (Date.now() - olhou < 6e4) return; olhou = Date.now(); try { await new Promise(f => setTimeout(f, 3000)); if (await confere()) await avisa(); } catch { olhou = 0; /* sem sinal: segue com a guardada */ } };
self.addEventListener('install', e => { self.skipWaiting(); olhou = Date.now(); e.waitUntil(confere().then(async m => { if (m) await avisa(); })); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
// Os do app e os que foram silenciados aqui, pelo botão da notificação, e o app ainda não recolheu.
const leLista = async k => { try { return (await (await (await caches.open('silenciados')).match(k)).json()).map(String); } catch { return []; } };
const silenciados = async () => [...new Set([...await leLista('/silenciados'), ...await leLista('/pedidos')])];
async function silencia(ids) {
  await (await caches.open('silenciados')).put('/pedidos', Response.json([...new Set([...await leLista('/pedidos'), ...ids])]));
  const mudos = await silenciados(); // antes de avisar o app, que recolhe `/pedidos` na hora
  for (const n of await self.registration.getNotifications()) if ((n.data?.ids || []).some(i => ids.includes(i))) n.close(); // a escalação do mesmo jogo
  for (const c of await self.clients.matchAll({ type: 'window' })) c.postMessage('silenciou');
  // Sem time nem campeonato, o servidor troca só a lista de silenciados. Sem sinal, o app avisa quando abrir; até lá, o aviso chega sem placar.
  try { const s = await self.registration.pushManager.getSubscription(); if (s) await fetch('/api/inscrever', { method: 'POST', signal: AbortSignal.timeout(15000), headers: { 'content-type': 'application/json' }, body: JSON.stringify({ sub: s.toJSON(), mudos }) }); } catch { /* o app tenta de novo */ }
}
// Escudo de quem marcou, sem fundo e sem a sobra transparente do arquivo, ocupando a imagem toda. Se não vier a tempo, fica o logo do app. O do Capivariano não existe na ESPN.
const LOGO = '/icone-2-192.png', LADO = 192, FOLGA = 4; // a folga evita que o canto arredondado do Android corte a ponta do escudo
const quadro = (w, h) => new OffscreenCanvas(w, h);
// Caixa do que é visível, e se a borda do desenho é escura, caso em que ele sumiria em fundo escuro.
function medida({ data: p }, w, h) {
  let l = w, t = h, r = -1, b = -1, borda = 0, escura = 0; const cheio = (x, y) => x >= 0 && y >= 0 && x < w && y < h && p[(y * w + x) * 4 + 3] > 127;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4; if (p[i + 3] > 24) { l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y); }
    if (cheio(x, y) && !(cheio(x - 1, y) && cheio(x + 1, y) && cheio(x, y - 1) && cheio(x, y + 1))) { borda++; if (.3 * p[i] + .59 * p[i + 1] + .11 * p[i + 2] < 60) escura++; }
  }
  return r < 0 ? null : { l, t, w: r - l + 1, h: b - t + 1, escuro: escura > borda * .6 };
}
async function escudo(id) {
  try {
    const r = await fetch(id === '17635' ? '/logos/17635.png' : `https://a.espncdn.com/combiner/i?img=/i/teamlogos/soccer/500/${id}.png&h=320&w=320`, { signal: AbortSignal.timeout(2500) }); if (!r.ok) return LOGO;
    const im = await createImageBitmap(await r.blob()), o = quadro(im.width, im.height).getContext('2d'); o.drawImage(im, 0, 0);
    const m = medida(o.getImageData(0, 0, im.width, im.height), im.width, im.height); if (!m) return LOGO;
    const k = (LADO - 2 * FOLGA) / Math.max(m.w, m.h), w = m.w * k, h = m.h * k, c = quadro(LADO, LADO), x = c.getContext('2d'), poe = (dx = 0, dy = 0) => x.drawImage(im, m.l, m.t, m.w, m.h, (LADO - w) / 2 + dx, (LADO - h) / 2 + dy, w, h);
    if (m.escuro) { for (let i = 0; i < 24; i++) poe(FOLGA * Math.cos(i * Math.PI / 12), FOLGA * Math.sin(i * Math.PI / 12)); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff'; x.fillRect(0, 0, LADO, LADO); x.globalCompositeOperation = 'source-over'; } // contorno branco fino, no formato do escudo
    poe(); return 'data:image/png;base64,' + btoa(Array.from(new Uint8Array(await (await c.convertToBlob()).arrayBuffer()), b => String.fromCharCode(b)).join(''));
  } catch { return LOGO; }
}
let vez = Promise.resolve(); // 1 aviso por vez, na ordem de chegada: o escudo que demora não pode pôr o placar velho por cima do novo
self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json(); } catch { /* aviso sem texto */ }
  const img = /^\d+$/.test(d.esc) ? escudo(String(d.esc)) : LOGO;
  e.waitUntil(vez = vez.catch(() => {}).then(async () => {
    const m = await silenciados();
    // O celular exige mostrar algo a cada aviso recebido, então o texto sai neutro.
    if ((d.ids || []).some(i => m.includes(String(i)))) d = { titulo: 'Atualização da rodada', texto: 'Placar escondido por causa de um jogo silenciado.', tag: d.tag, mudo: d.mudo, url: '/#/inicio' }; // sem `ids`: fica sem o botão. Sem `esc`: o escudo diria quem marcou
    // Gol anulado só corrige o placar de quem ainda está na tela, sem som. Se a notificação já foi limpa, não aparece nada.
    if (d.mudo && !(await self.registration.getNotifications({ tag: d.tag })).length) return;
    const ids = (d.ids || []).map(String), botao = ids.length && !/^Fim de jogo/m.test(d.texto || ''); // jogo que acabou não tem mais o que esconder. No iPhone o botão não aparece
    await self.registration.showNotification(d.titulo || 'Gol', { body: d.texto || '', tag: d.tag, renotify: !!d.tag && !d.mudo, silent: !!d.mudo, icon: d.esc ? await img : LOGO, badge: '/emblema.png', lang: 'pt-BR', data: { url: d.url || '/', ids }, ...(botao && { actions: [{ action: 'silenciar', title: 'Silenciar jogo' }] }) });
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close(); if (e.action === 'silenciar') return e.waitUntil(silencia(e.notification.data?.ids || []));
  const url = new URL(e.notification.data?.url || '/', self.location.origin).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async cs => { const c = cs[0]; if (c) { await c.focus(); try { return await c.navigate(url); } catch { /* cai pra abrir */ } } return self.clients.openWindow(url); }));
});
// O app abre na hora com a versão guardada, com ou sem sinal, e confere a nova por trás. Ela entra na abertura seguinte.
// Os números dos jogadores vêm da rede; se ela não responder em 3 s, valem os guardados, e a tela diz de quando são.
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET') return;
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) return e.respondWith(caches.open('fontes').then(async c => { const v = await c.match(e.request); if (v) return v; const r = await fetch(e.request); if (r.ok) e.waitUntil(c.put(e.request, r.clone())); return r; }));
  if (u.origin !== self.location.origin || u.pathname.startsWith('/api/')) return;
  const k = e.request.mode === 'navigate' ? '/' : u.pathname, num = NUMEROS.test(k); if (k === '/') e.waitUntil(renova());
  e.respondWith((async () => {
    const c = await guardada(), v = await c?.match(k); if (v && !num) return v;
    try { const r = await fetch(e.request, v ? { signal: AbortSignal.timeout(3000) } : {}); if (num && errado(k, r)) throw new Error('página no lugar dos números'); if (c && num && r.ok) { const b = r.clone(); e.waitUntil(b.arrayBuffer().then(x => c.put(k, new Response(x, { headers: { 'content-type': 'application/json', etag: r.headers.get('etag') || '' } }))).catch(() => {})); } return r; }
    catch (x) { if (v) return v; throw x; }
  })());
});
