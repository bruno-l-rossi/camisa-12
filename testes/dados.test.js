import test from 'node:test'; import assert from 'node:assert/strict';
// Mata-mata do Paulista de 2026, visto em 24/02, com as quartas do Palmeiras silenciadas.
const real = Date; globalThis.Date = class extends real { constructor(...a) { super(...(a.length ? a : ['2026-02-24T12:00Z'])); } static now() { return +new real('2026-02-24T12:00Z'); } };
const jogo = (id, d, f, h, a, ok) => ({ id, d, f, h: { id: h, n: h }, a: { id: a, n: a }, gh: 0, ga: 0, s: ok ? 'post' : 'pre', ok, st: ok ? 'STATUS_FULL_TIME' : 'STATUS_SCHEDULED', tv: true, lg: 'Paulista', l: 'bra.camp.paulista' });
const js = [jogo('1', '2026-02-21T21:30Z', 'quarterfinals', '2029', '17635', true), jogo('2', '2026-02-22T21:30Z', 'quarterfinals', '10', '11', true), jogo('3', '2026-02-28T21:30Z', 'semifinals', '2029', '12', false), jogo('4', '2026-03-01T21:30Z', 'semifinals', '10', '13', false)];
const arm = { 'pc:jogos:bra.camp.paulista:2026': JSON.stringify({ t: Date.now(), j: Object.fromEntries(js.map(j => [j.id, j])) }) };
globalThis.localStorage = { getItem: k => arm[k] ?? null, setItem: (k, v) => { arm[k] = v; } };
const D = await import('../app/dados.js'); D.escolheTime('pal');
const ids = v => v.map(j => j.id), L = 'bra.camp.paulista';
test('mata-mata silenciado não entrega quem passou, nem na agenda nem na rodada', () => {
  assert.deepEqual(ids(D.semPista([js[0], js[2]])), ['1', '3']); assert.deepEqual(ids(D.rodadas(L)[102]), ['3', '4']);
  D.silencia('1', true); assert.deepEqual(ids(D.semPista([js[0], js[2]])), ['1']); assert.deepEqual(ids(D.rodadas(L)[102]), ['4']); assert.deepEqual(ids(D.rodadas(L)[101]), ['1', '2']);
  D.silencia('1', false); assert.deepEqual(ids(D.rodadas(L)[102]), ['3', '4']);
});
test('copa silenciada: some o que entrega quem passou, e jogo de grupo não esconde outro de grupo', () => {
  const c = (id, d, lg, o) => ({ id, d: `2025-${d}T20:00Z`, lg, h: { id: '1' }, a: { id: '2' }, s: 'post', ok: true, st: 'STATUS_FULL_TIME', ...o }), L = 'CONMEBOL Libertadores';
  const xs = [c('g1', '04-09', L, { gr: 1 }), c('g2', '04-16', L, { gr: 1 }), c('oit', '08-12', L), c('fin', '11-28', L), c('int', '12-10', 'FIFA Intercontinental Cup'), c('cb', '12-06', 'Copa do Brasil')], sem = id => { D.silencia(id, true); const r = ids(D.semPista(xs)); D.silencia(id, false); return r; };
  assert.deepEqual(sem('g1'), ['g1', 'g2', 'cb']); assert.deepEqual(sem('fin'), ['g1', 'g2', 'oit', 'fin', 'cb']);
});
test('fonte fora do ar: a espera cresce, e com bola rolando para em 1 minuto', () => {
  const s = v => [0, 1, 2, 3, 4, 5, 9].map(q => D.espera(q, v) / 1e3); assert.deepEqual(s(false), [60, 15, 30, 60, 120, 300, 300]); assert.deepEqual(s(true), [15, 15, 30, 60, 60, 60, 60]);
});
test('capa do vídeo vem reduzida, e endereço estranho fica sem capa', () => {
  const u = new URL(D.leve('https://espnmedia-cdn.akamaized.net/a b.jpg?x=1&y=2')); assert.equal(u.searchParams.get('img'), 'https://espnmedia-cdn.akamaized.net/a b.jpg?x=1&y=2'); assert.equal(u.searchParams.get('w'), '360'); for (const x of [null, '', 'javascript:alert(1)', 'http://x/a.jpg']) assert.equal(D.leve(x), '');
});
