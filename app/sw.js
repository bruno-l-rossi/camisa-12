// Recebe o aviso e abre o jogo no toque. Antes de mostrar, confere os jogos silenciados neste aparelho.
// O app inteiro já fica guardado na 1ª visita, pra abrir sem sinal depois. Arquivo novo em app/ entra nesta lista (o teste cobra).
const ARQUIVOS = ['/', '/app.css', '/app.js', '/avisos.js', '/campo.js', '/chave.js', '/chaves.js', '/dados.js', '/destaque.js', '/escolhas.js', '/fotos.js', '/lances.js', '/mata.js', '/nomes.js', '/perguntas.js', '/rodadas.js', '/rodadas-br.js', '/times.js', '/manifest.webmanifest', '/icone-2-180.png', '/logos/17635.png', '/numeros.json', '/numeros-paulista.json', '/numeros-brasileirao.json', '/numeros-copas.json'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open('app').then(c => Promise.allSettled(ARQUIVOS.map(async u => { const r = await fetch(u, { cache: 'no-cache' }); if (r.ok) await c.put(u, r); })))); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json(); } catch { /* aviso sem texto */ }
  e.waitUntil((async () => {
    let m = []; try { m = await (await (await caches.open('silenciados')).match('/silenciados')).json(); } catch { /* nada silenciado */ }
    // O celular exige mostrar algo a cada aviso recebido, então o texto sai neutro.
    if ((d.ids || []).some(i => m.includes(String(i)))) d = { titulo: 'Atualização da rodada', texto: 'Placar escondido por causa de um jogo silenciado.', tag: d.tag, mudo: d.mudo, url: '/#/inicio' };
    // Gol anulado só corrige o placar de quem ainda está na tela, sem som. Se a notificação já foi limpa, não aparece nada.
    if (d.mudo && !(await self.registration.getNotifications({ tag: d.tag })).length) return;
    await self.registration.showNotification(d.titulo || 'Gol', { body: d.texto || '', tag: d.tag, renotify: !!d.tag && !d.mudo, silent: !!d.mudo, icon: '/icone-2-192.png', badge: '/emblema.png', lang: 'pt-BR', data: { url: d.url || '/' } });
  })());
});
self.addEventListener('notificationclick', e => {
  e.notification.close(); const url = new URL(e.notification.data?.url || '/', self.location.origin).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async cs => { const c = cs[0]; if (c) { await c.focus(); try { return await c.navigate(url); } catch { /* cai pra abrir */ } } return self.clients.openWindow(url); }));
});
// Abre sem sinal com a última versão baixada. Com sinal, busca sempre a mais nova.
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== self.location.origin || u.pathname.startsWith('/api/')) return;
  e.respondWith((async () => {
    const c = await caches.open('app');
    try { const r = await fetch(e.request, { signal: AbortSignal.timeout(6000) }); if (r.ok) e.waitUntil(c.put(u.pathname, r.clone())); return r; }
    catch (x) { const v = await c.match(e.request.mode === 'navigate' ? '/' : u.pathname); if (v) return v; throw x; }
  })());
});
