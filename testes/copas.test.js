import test from 'node:test'; import assert from 'node:assert/strict';
import { soma, minutos } from '../scripts/numeros-copas.mjs';
// Copa do Brasil de 2026 de mentira, com o Palmeiras campeão da 5ª fase em diante.
const real = Date; globalThis.Date = class extends real { constructor(...a) { super(...(a.length ? a : ['2026-12-10T12:00Z'])); } static now() { return +new real('2026-12-10T12:00Z'); } };
const jogo = (id, d, f, h, a, gh, ga, o) => ({ id, d, f, h: { id: h, n: 'T' + h }, a: { id: a, n: 'T' + a }, gh, ga, s: 'post', ok: true, st: 'STATUS_FULL_TIME', tv: true, ...o });
const C = 'bra.copa_do_brazil', L = 'conmebol.libertadores', cdb = [jogo('1', '2026-02-10T20:00Z', 'first-round', '50', '51', 1, 0), jogo('2', '2026-04-20T20:00Z', 'fifth-round', '2029', '50', 2, 0), jogo('3', '2026-05-10T20:00Z', 'fifth-round', '50', '2029', 1, 1), jogo('4', '2026-08-01T20:00Z', 'round-of-16', '2029', '60', 3, 0)];
const pac = js => JSON.stringify({ t: Date.now(), j: Object.fromEntries(js.map(j => [j.id, j])) }), arm = { [`pc:jogos:${C}:2026`]: pac(cdb), [`pc:jogos:${L}:2026`]: pac([jogo('9', '2026-04-10T20:00Z', 'group-stage', '2029', '70', 1, 0)]) };
globalThis.localStorage = { getItem: k => arm[k] ?? null, setItem: (k, v) => { arm[k] = v; } };
const D = await import('../app/dados.js'); D.escolheTime('pal');
const fichas = [{ d: '2026-04-10', g: [['2029', 2], ['70', 0]], ts: [['2029', { possessionPct: 60, totalShots: 10 }], ['70', { possessionPct: 40, totalShots: 5 }]], js: [{ i: 'a', n: 'Ana', t: '2029', p: 'F', min: 90, s: { appearances: 1, totalGoals: 2 } }, { i: 'g', n: 'Gol', t: '2029', p: 'G', min: 90, s: { appearances: 1, saves: 3 } }, { i: 'b', n: 'Banco', t: '70', p: 'SUB', s: { appearances: 0 } }] },
  { d: '2026-04-17', g: [['70', 1], ['2029', 1]], ts: [['2029', { possessionPct: 50, totalShots: 20 }], ['70', { possessionPct: 50, totalShots: 5 }]], js: [{ i: 'a', n: 'Ana', t: '2029', p: 'F', min: 60, s: { appearances: 1, totalGoals: 1 } }, { i: 'g', n: 'Gol', t: '2029', p: 'G', min: 90, s: { appearances: 1, saves: 1 } }] }];
test('soma das fichas: gols, posse média, jogos sem sofrer gol e quem não entrou fica fora', () => {
  const r = soma(fichas, true); assert.deepEqual([r.ts['2029'].appearances, r.ts['2029'].possessionPct, r.ts['2029'].totalShots], [2, 55, 30]);
  assert.deepEqual(r.js.map(x => [x.n, x.j, x.goals || 0]), [['Ana', 2, 3], ['Gol', 2, 0]]); assert.deepEqual(r.cs, [{ n: 'Gol', t: '2029', v: 1, x: 2 }]);
});
test('quem mudou de clube fica no último, com tudo somado; código que vai e volta conta em cada clube', () => {
  const f = (d, t) => ({ d, g: [['1', 0], ['2', 0]], ts: [], js: [{ i: 'z', n: 'Zé', t, p: 'F', min: 90, s: { appearances: 1, totalGoals: 1 } }] });
  assert.deepEqual(soma([f('2026-08-01', '2'), f('2026-04-01', '1'), f('2026-05-01', '1')], true).ga.map(x => [x.t, x.j, x.g]), [['2', 3, 3]]);
  assert.deepEqual(soma([f('2026-04-01', '1'), f('2026-05-01', '2'), f('2026-06-01', '1')], true).js.map(x => [x.t, x.j, x.goals]), [['1', 2, 2], ['2', 1, 1]]);
});
test('Copa do Brasil: conta só os jogos que têm ficha', () => assert.deepEqual(soma([...fichas, { d: '2026-05-01', g: [['2029', 1], ['70', 0]], ts: [['2029', {}]], js: [] }], false), { ts: { 2029: { appearances: 2 }, 70: { appearances: 2 } } }));
test('estatísticas da copa: entram os times da fase dos grandes, e o do app mesmo que caia antes', () => {
  assert.deepEqual([...D.naCopa(C).ids].sort(), ['2029', '50', '60']); assert.equal(D.naCopa(C).fase, 'fifth-round');
  D.escolheTime('cap'); arm[`pc:jogos:${C}:2025`] = pac([jogo('8', '2025-02-10T20:00Z', 'first-round', '17635', '80', 0, 1)]); assert.deepEqual([...D.naCopa(`${C}@2025`).ids].sort(), ['17635', '80']); assert.equal(D.naCopa(`${C}@2025`).fase, 'first-round'); D.escolheTime('pal');
});
const ARQ = { [C]: { ano: 2026, times: { 2029: { appearances: 2, jogos: 3, cleanSheet: 2 } }, ga: [], cs: [] }, [L]: { em: 1, ano: 2026, ...soma(fichas, true), times: { 2029: { appearances: 2, totalGoals: 3, parcial: true } } } };
test('média por jogo: gols usam todos os jogos, e o resto só os que têm ficha', async () => {
  globalThis.fetch = async u => /numeros-copas/.test(u) ? Response.json(ARQ) : Response.json({ splits: { categories: [{ stats: [{ name: 'appearances', value: 3 }, { name: 'totalGoals', value: 6 }] }] } });
  const s = (await D.numerosTimes(C)).find(x => x.id === '2029').s; assert.deepEqual([s.jogos, s.appearances, s.cleanSheet], [3, 2, 2]);
});
test('copa: jogador, goleiro e time vêm prontos do arquivo do site, sem pedido à ESPN', async () => {
  globalThis.fetch = async u => /numeros-copas/.test(u) ? Response.json(ARQ) : assert.fail(u);
  const s = (await D.numerosTimes(L)).find(x => x.id === '2029').s; assert.deepEqual([s.totalGoals, s.appearances, s.parcial], [3, 2, true]);
  assert.deepEqual((await D.ranking('goalsLeaders', L)).map(x => [x.n, x.v, x.x]), [['Ana', 3, 2]]); assert.deepEqual((await D.goleiros(L)).map(x => [x.n, x.v]), [['Gol', 1]]);
});
test('minutos: titular, reserva, expulso e prorrogação', () => {
  const sub = (v, a, b) => ({ type: { type: 'substitution' }, clock: { value: v }, participants: [{ athlete: { id: a } }, { athlete: { id: b } }] }), red = { type: { type: 'red-card' }, clock: { value: 1800 }, participants: [{ athlete: { id: 'x' } }] }, p = (id, starter) => ({ athlete: { id }, starter }), st = name => ({ competitions: [{ status: { type: { name } } }] });
  const m = minutos({ header: st('STATUS_FULL_TIME'), keyEvents: [sub(3600, 'e', 's'), red] }); assert.deepEqual([m(p('t', true)), m(p('s', true)), m(p('e', false)), m(p('x', true))], [90, 60, 30, 30]);
  const q = minutos({ header: st('STATUS_FINAL_AET'), keyEvents: [sub(6000, 'e', 's')] }); assert.deepEqual([q(p('t', true)), q(p('s', true)), q(p('e', false))], [120, 100, 20]);
  assert.equal(minutos({ header: st('STATUS_FINAL_PEN'), keyEvents: [sub(3600, 'e', 's')] })(p('t', true)), 90); // direto pros pênaltis
});
test('só aparece ranking que tem número: sem chute, passe nem cartão na fonte, eles somem', async () => {
  assert.deepEqual([...await D.comDados(L)].sort(), ['cs', 'ga', 'gan', 'goals', 'saves']); assert.equal(await D.comDados('eng.1'), null);
  assert.deepEqual((await D.jogadores('gan', L)).js.map(x => [x.n, x.g, x.a, x.min]), [['Ana', 3, 0, 150]]);
  assert.deepEqual([D.comecou(L), D.jogou(L), D.comecou(`${L}@2024`), D.jogou(`${L}@2024`), D.comecou('eng.fa')], [true, true, true, true, false]);
});
