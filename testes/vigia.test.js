import test from 'node:test'; import assert from 'node:assert/strict'; import { registerHooks } from 'node:module';
// Roda o vigia de verdade, com armazenamento, fonte e serviço de aviso de mentira.
registerHooks({ resolve: (e, c, n) => e === 'cloudflare:workers' ? { url: 'data:text/javascript,export class DurableObject{constructor(c,e){this.ctx=c;this.env=e}}', shortCircuit: true } : n(e, c) });
const { Vigia, default: api } = await import('../servidor/index.js'); const { novaChave } = await import('../servidor/push.js');
const ev = (id, liga, h, a, gh, ga, gols, s = 'in') => ({ id, date: new Date(Date.now() - 36e5).toISOString(), competitions: [{ status: { type: { state: s, name: '', completed: s === 'post' } }, competitors: [[h, 'home', gh], [a, 'away', ga]].map(([t, homeAway, score]) => ({ homeAway, score: String(score), team: { id: t[0], shortDisplayName: t[1] } })), details: gols.map(([t, n]) => ({ scoringPlay: true, team: { id: t }, athletesInvolved: [{ shortName: n }], clock: { displayValue: "10'" } })) }] });
const CHE = ['363', 'Chelsea'], PAL = ['2029', 'Palmeiras'], SAN = ['2674', 'Santos'], ARS = ['359', 'Arsenal'];
async function monta() {
  const m = new Map(), f = { placar: {}, cai: new Set(), envios: [], pedidos: [] }, k = await novaChave(); let al = null;
  const storage = { get: async x => structuredClone(m.get(x)), put: async (x, v) => { for (const [a, b] of typeof x === 'object' ? Object.entries(x) : [[x, v]]) m.set(a, structuredClone(b)); }, delete: async x => m.delete(x), list: async ({ prefix }) => new Map([...m].filter(([x]) => x.startsWith(prefix)).map(([x, v]) => [x, structuredClone(v)])), getAlarm: async () => al, setAlarm: async t => { al = t; }, deleteAlarm: async () => { al = null; } };
  globalThis.fetch = async (u, o) => {
    u = String(u); if (o?.method === 'POST') { f.envios.push(u.split('/').at(-1)); const s = f.push?.(u) || 201; if (s === 'mudo') throw new Error('sem resposta'); return new Response(null, { status: s }); }
    const l = u.match(/soccer\/([^/]+)\//)[1]; f.pedidos.push(l); if (f.cai.has(l)) return new Response('', { status: 500 });
    if (/summary/.test(u)) return Response.json({ rosters: f.escalados || [] });
    return Response.json({ events: /scoreboard/.test(u) ? f.placar[l] || [] : [] });
  };
  const v = new Vigia({ storage, blockConcurrencyWhile: g => g() }, {}), sub = n => ({ endpoint: 'https://fcm.googleapis.com/fcm/send/' + n, keys: { p256dh: k.publica, auth: 'BTBZMqHH6r4Tts7J_aSIgg' } });
  f.volta = async () => { al = null; f.envios = []; f.pedidos = []; await v.alarm(); return f.envios.sort(); };
  return { v, f, m, sub, api: async corpo => (await api.fetch(new Request('https://x.dev/api/inscrever', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) }), { VIGIA: { getByName: () => v } })).status, alarme: () => al };
}
const real = globalThis.fetch; test.afterEach(() => { globalThis.fetch = real; });

test('cada celular recebe só o que pediu, e o antigo segue como estava', async () => {
  const { v, f, m, sub, api } = await monta();
  assert.equal(await api({ sub: sub('antigo'), mudos: [], novo: true }), 200); await api({ sub: sub('pal-time'), mudos: [], time: 'pal', modo: 'time', novo: true }); await api({ sub: sub('pal-todos'), mudos: [], time: 'pal', modo: 'todos', novo: true });
  f.placar = { 'eng.1': [ev('1', 'eng.1', CHE, ARS, 0, 0, [])], 'bra.camp.paulista': [ev('2', '', PAL, SAN, 0, 0, []), ev('3', '', ['6', 'Guarani'], ['7', 'Mirassol'], 0, 0, [])] };
  assert.deepEqual(await f.volta(), []); assert.deepEqual([...new Set(f.pedidos)].sort(), ['all', 'bra.1', 'bra.camp.paulista', 'eng.1']);
  f.placar['bra.camp.paulista'][1] = ev('3', '', ['6', 'Guarani'], ['7', 'Mirassol'], 1, 0, [['6', 'Zé']]); assert.deepEqual(await f.volta(), ['pal-todos']);
  f.placar['bra.camp.paulista'][0] = ev('2', '', PAL, SAN, 1, 0, [['2029', 'Roque']]); assert.deepEqual(await f.volta(), ['pal-time', 'pal-todos']);
  f.placar['eng.1'] = [ev('1', '', CHE, ARS, 0, 1, [['359', 'Saka']])]; assert.deepEqual(await f.volta(), ['antigo']); assert.deepEqual(await f.volta(), []);
  // App antigo reenvia sem time nem modo: a escolha guardada não se perde.
  await v.inscrever(sub('pal-time'), ['2'], false, 'https://x.dev'); const a = [...m].filter(([x]) => x.startsWith('ap:')).map(([, y]) => y).find(y => y.sub.endpoint.endsWith('pal-time')); assert.deepEqual([a.time, a.modo, a.mudos], ['pal', 'time', ['2']]);
});
test('1 campeonato fora do ar não para os outros, e o gol dele não se perde', async () => {
  const { f, sub, api } = await monta(); await api({ sub: sub('c'), mudos: [], time: 'che', modo: 'todos', novo: true }); await api({ sub: sub('p'), mudos: [], time: 'pal', modo: 'todos', novo: true });
  f.placar = { 'eng.1': [ev('1', '', CHE, ARS, 0, 0, [])], 'bra.camp.paulista': [ev('2', '', PAL, SAN, 0, 0, [])] }; await f.volta();
  f.cai.add('bra.camp.paulista'); f.placar['eng.1'] = [ev('1', '', CHE, ARS, 1, 0, [['363', 'Palmer']])]; f.placar['bra.camp.paulista'] = [ev('2', '', PAL, SAN, 1, 0, [['2029', 'Roque']])];
  assert.deepEqual(await f.volta(), ['c']); f.cai.clear(); assert.deepEqual(await f.volta(), ['p']);
});
test('trocar de time acorda o vigia na hora', async () => {
  const { v, f, sub, api, alarme } = await monta(); await api({ sub: sub('c'), mudos: [], time: 'che', modo: 'todos', novo: true }); await f.volta(); assert.ok(alarme() > Date.now() + 36e5);
  await api({ sub: sub('c'), mudos: [], time: 'che', modo: 'time' }); assert.ok(alarme() > Date.now() + 36e5); await api({ sub: sub('c'), mudos: [], time: 'cap', modo: 'time' }); assert.ok(alarme() < Date.now() + 2e3);
});
test('muitos aparelhos e gols ao mesmo tempo: sai em lotes, sem passar de 50 chamadas nem perder ou repetir aviso', async () => {
  const { v, f, m, sub, api, alarme } = await monta(); for (let i = 0; i < 30; i++) await v.inscrever(sub('a' + i), [], true, 'https://x.dev', { time: ['che', 'pal', 'cap'][i % 3], modo: 'todos' });
  const jogos = g => ({ 'eng.1': [1, 2, 3].map(i => ev('1' + i, '', ['h' + i, 'H' + i], ['b' + i, 'B' + i], g, 0, g ? [['h' + i, 'Zé']] : [])), 'bra.camp.paulista': [1, 2, 3].map(i => ev('2' + i, '', ['p' + i, 'P' + i], ['q' + i, 'Q' + i], g, 0, g ? [['p' + i, 'Zé']] : [])) });
  f.placar = jogos(0); await f.volta(); f.placar = jogos(1); const tudo = [];
  for (let i = 0; i < 6; i++) { const e = await f.volta(); assert.ok(e.length + f.pedidos.length <= 50, `${e.length} + ${f.pedidos.length}`); tudo.push(...e); if (m.get('fila').length) assert.ok(alarme() < Date.now() + 2e3); }
  assert.equal(tudo.length, 90); for (let i = 0; i < 30; i++) assert.equal(tudo.filter(x => x === 'a' + i).length, 3);
});
test('escalação que a versão antiga já mandou não sai de novo depois da troca', async () => {
  const { v, f, m, sub } = await monta(); await v.inscrever(sub('c'), [], true, 'https://x.dev');
  const j = ev('9', '', CHE, ARS, 0, 0, [], 'pre'); j.date = new Date(Date.now() + 40 * 6e4).toISOString(); f.placar = { 'eng.1': [j] };
  f.escalados = [{ team: { id: '363' }, formation: '4-3-3', roster: Array.from({ length: 11 }, (_, i) => ({ starter: true, jersey: String(i + 1), formationPlace: String(i + 1), athlete: { id: String(i), displayName: 'J ' + i, shortName: 'J ' + i }, position: { abbreviation: i ? 'M' : 'G' } })) }];
  m.set('escala', { id: '9', em: Date.now() - 6e5, feito: true }); assert.deepEqual(await f.volta(), []); m.delete('escala'); assert.deepEqual(await f.volta(), ['c']); assert.deepEqual(await f.volta(), []);
});
test('por campeonato: 2 times num celular só, FA Cup inteira noutro, e o app antigo troca o pedido', async () => {
  const { f, m, sub, api, alarme } = await monta(), time = ls => Object.fromEntries(ls.map(l => [l, 'time'])), lido = n => [...m].filter(([x]) => x.startsWith('ap:')).map(([, y]) => y).find(y => y.sub.endpoint.endsWith(n));
  assert.equal(await api({ sub: sub('dois'), mudos: [], quer: { che: { 'eng.1': 'todos' }, pal: time(['bra.camp.paulista']) }, novo: true }), 200); assert.equal(await api({ sub: sub('copa'), mudos: [], quer: { che: { 'eng.fa': 'todos' } }, novo: true }), 200);
  assert.equal(await api({ sub: sub('vazio'), mudos: [], quer: { che: { 'eng.1': 'nada' } }, novo: true }), 400);
  const j = (g, h) => ({ 'eng.1': [ev('1', '', ['9', 'Leeds'], ARS, g, 0, g ? [['9', 'Zé']] : [])], 'eng.fa': [ev('2', '', ['8', 'Hull'], ARS, h, 0, h ? [['8', 'Zé']] : [])], 'bra.camp.paulista': [ev('3', '', PAL, SAN, g, 0, g ? [['2029', 'Roque']] : []), ev('4', '', ['6', 'Guarani'], SAN, g, 0, g ? [['6', 'Zé']] : [])] });
  f.placar = j(0, 0); await f.volta(); assert.deepEqual([...new Set(f.pedidos)].sort(), ['all', 'bra.camp.paulista', 'eng.1', 'eng.fa']); f.placar = j(1, 0); assert.deepEqual(await f.volta(), ['dois', 'dois']); f.placar = j(1, 1); assert.deepEqual(await f.volta(), ['copa']);
  f.placar = {}; await f.volta(); await f.volta(); assert.ok(alarme() > Date.now() + 36e5); await api({ sub: sub('copa'), mudos: [], quer: { che: { 'eng.fa': 'todos', 'eng.league_cup': 'todos' } } }); assert.ok(alarme() < Date.now() + 2e3);
  await api({ sub: sub('copa'), mudos: [], time: 'pal', modo: 'time' }); assert.deepEqual([lido('copa').quer, lido('copa').time], [undefined, 'pal']);
});
test('fim de jogo: 1 aviso por partida escolhida, sem repetir, e jogo silenciado fica quieto', async () => {
  const { f, sub, api } = await monta(), LEE = ['357', 'Leeds'], HUL = ['306', 'Hull'], j = s => ({ 'eng.1': [ev('1', '', CHE, ARS, 2, 1, [], s), ev('2', '', LEE, HUL, 0, 0, [], s)] });
  await api({ sub: sub('todos'), mudos: [], quer: { che: { 'eng.1': 'todos' } }, novo: true }); await api({ sub: sub('mudo'), mudos: ['2'], quer: { che: { 'eng.1': 'todos' } }, novo: true }); await api({ sub: sub('time'), mudos: [], quer: { che: { 'eng.1': 'time' } }, novo: true });
  f.placar = j('in'); assert.deepEqual(await f.volta(), []); f.placar = j('post'); assert.deepEqual(await f.volta(), ['mudo', 'time', 'todos', 'todos']); assert.deepEqual(await f.volta(), []);
});
test('jogo que passa da meia-noite da fonte: gol e fim não se perdem, e depois ela deixa de olhar o dia anterior', async t => {
  const { v, f, sub } = await monta(), D0 = Date.parse('2027-04-08T02:00:00Z'), pedidos = []; // 23h em Brasília, 22h em Nova York
  t.mock.timers.enable({ apis: ['Date'], now: D0 - 6e5 }); await v.inscrever(sub('a'), [], true, 'https://x.dev', { quer: { pal: { 'conmebol.libertadores': 'todos' } } });
  const velho = globalThis.fetch; globalThis.fetch = async (u, o) => { const d = String(u).match(/scoreboard\?dates=(\d+)/)?.[1]; if (d) pedidos.push(d); return d && d !== '20270407' ? Response.json({ events: [] }) : velho(u, o); };
  const em = async (hm, s, g) => { t.mock.timers.setTime(Date.parse(hm)); const e = ev('7', '', ['1', 'Emelec'], ['2', 'Junior'], g, 0, g ? [['1', 'Z']] : [], s); e.date = new Date(D0).toISOString(); f.placar = { 'conmebol.libertadores': [e] }; return (await f.volta()).length; };
  assert.equal(await em('2027-04-08T02:10:00Z', 'in', 0), 0); assert.equal(await em('2027-04-08T03:59:50Z', 'in', 0), 0); assert.equal(await em('2027-04-08T04:01:00Z', 'in', 1), 1); assert.equal(await em('2027-04-08T04:03:00Z', 'post', 1), 1);
  await em('2027-04-08T04:04:00Z', 'post', 1); pedidos.length = 0; assert.equal(await em('2027-04-08T04:05:00Z', 'post', 1), 0); assert.deepEqual(pedidos, ['20270408']);
});
test('silenciar pela notificação troca só os silenciados: times e campeonatos ficam como estavam', async () => {
  const { m, sub, api } = await monta(), quer = { che: { 'eng.1': 'todos' }, pal: { outros: 'time' } }; await api({ sub: sub('x'), mudos: [], quer, novo: true }); const lido = () => [...m].find(([k]) => k.startsWith('ap:'))[1], antes = lido().quer;
  assert.equal(await api({ sub: sub('x'), mudos: ['9'] }), 200); assert.deepEqual(lido().quer, antes); assert.deepEqual(lido().mudos, ['9']);
});
// Serviço de avisos que falha. O relógio anda à mão, pra conferir a hora de cada repetição e o texto que sairia.
async function comFalha(t, end = 'https://fcm.googleapis.com/fcm/send/x') {
  const x = await monta(), base = Date.now(); let anda = 0; t.mock.method(Date, 'now', () => base + anda);
  await x.v.inscrever({ ...x.sub('x'), endpoint: end }, [], true, 'https://x.dev', { time: 'che', modo: 'todos' });
  const saiu = [], real = x.v.manda.bind(x.v); x.v.manda = async (k, s, m) => { saiu.push(m.titulo); return real(k, s, m); };
  const gol = (n, s = 'in') => { x.f.placar = { 'eng.1': [{ ...ev('1', '', CHE, ARS, n, 0, Array.from({ length: n }, (_, i) => ['363', 'J' + i]), s), date: new Date(base - 36e5).toISOString() }] }; };
  gol(0); await x.f.volta(); saiu.length = 0;
  return { ...x, gol, saiu, passa: s => { anda += s * 1e3; }, falta: () => Math.round((x.alarme() - base - anda) / 1e3), fila: () => x.m.get('fila') };
}
test('aviso que falha é tentado de novo: 20 s, 60 s e para', async t => {
  for (const s of [503, 429, 'mudo']) { const c = await comFalha(t); c.f.push = () => s; c.gol(1); await c.f.volta(); assert.equal(c.saiu.length, 1); assert.equal(c.fila().length, 1);
    c.passa(15); await c.f.volta(); assert.equal(c.saiu.length, 1, 'antes da hora'); c.passa(6); c.f.push = null; await c.f.volta(); assert.deepEqual(c.saiu, ['Chelsea [1] - 0 Arsenal', 'Chelsea [1] - 0 Arsenal']); assert.equal(c.fila().length, 0); c.passa(90); await c.f.volta(); assert.equal(c.saiu.length, 2, 'repetiu depois de chegar'); t.mock.restoreAll(); }
  const c = await comFalha(t); c.f.push = () => 503; c.gol(1); for (let i = 0; i < 12; i++) { await c.f.volta(); c.passa(15); } assert.equal(c.saiu.length, 3); assert.equal(c.fila().length, 0);
});
test('aviso recusado de vez não é repetido', async t => { const c = await comFalha(t); c.f.push = () => 400; c.gol(1); await c.f.volta(); assert.equal(c.fila().length, 0); });
test('o placar não volta atrás: aviso novo do jogo derruba o que ia ser repetido', async t => {
  const c = await comFalha(t); c.f.push = () => 503; c.gol(1); await c.f.volta(); c.f.push = null; c.gol(2); c.passa(15); await c.f.volta(); c.passa(60); await c.f.volta(); assert.deepEqual(c.saiu, ['Chelsea [1] - 0 Arsenal', 'Chelsea [2] - 0 Arsenal']);
});
test('fim de jogo que falha não espera as 3 horas de descanso', async t => {
  const c = await comFalha(t); c.f.push = () => 503; c.gol(0, 'post'); await c.f.volta(); assert.ok(c.falta() <= 20, `volta em ${c.falta()} s`); c.f.push = null; c.passa(21); await c.f.volta(); assert.equal(c.saiu.length, 2); assert.ok(c.falta() > 3600);
});
test('gol anulado não vai pra aparelho da Apple, que cancela a inscrição de quem não mostra nada', async t => {
  for (const [end, n] of [['https://web.push.apple.com/abc', 1], ['https://fcm.googleapis.com/fcm/send/x', 2]]) { const c = await comFalha(t, end); c.gol(1); await c.f.volta(); c.gol(0); await c.f.volta(); assert.equal(c.saiu.length, n, end); t.mock.restoreAll(); }
  // O gol ainda ia ser repetido e foi anulado: nenhum dos 2 sai.
  const c = await comFalha(t, 'https://web.push.apple.com/abc'); c.f.push = () => 503; c.gol(1); await c.f.volta(); c.f.push = null; c.gol(0); c.passa(15); await c.f.volta(); c.passa(60); await c.f.volta(); assert.equal(c.saiu.length, 1);
});
