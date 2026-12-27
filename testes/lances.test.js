import test from 'node:test'; import assert from 'node:assert/strict';
import { comAnulados } from '../app/lances.js';
const T = { h: { id: '363', displayName: 'Chelsea' }, a: { id: '362', displayName: 'Aston Villa' } }, at = (id, n) => ({ athlete: { id, displayName: n } });
const nar = (id, w, n, time, x = {}) => ({ play: { id, type: { type: 'deleted-after-review' }, text: 'GOAL OVERTURNED BY VAR', wallclock: w, clock: { displayValue: "48'" }, team: { displayName: time }, participants: [at(undefined, n)], ...x } });
const D = c => ({ header: { competitions: [{ competitors: [{ team: T.h }, { team: T.a }] }] }, rosters: [{ team: T.h, roster: [at('9', 'Welbeck')] }, { team: T.a, roster: [at('11', 'Watkins')] }], keyEvents: [{ id: 'a', wallclock: '2026-12-21T20:10:00Z' }, { id: 'p', shootout: true, wallclock: '2026-12-21T20:20:00Z' }, { id: 'b', wallclock: '2026-12-21T21:30:00Z' }], commentary: c });
test('gol anulado entra 1 vez, na hora certa, com time e jogador', () => {
  const x = nar('v', '2026-12-21T21:05:00Z', 'Welbeck', 'Chelsea'), r = comAnulados(D([x, x])); assert.deepEqual(r.map(k => k.id), ['a', 'v', 'b']);
  assert.equal(r[1].anulado, 'var'); assert.equal(r[1].team.id, '363'); assert.equal(r[1].participants[0].athlete.id, '9'); assert.ok(!r[1].scoringPlay);
});
test('sem narração, outra revisão ou jogador fora da lista', () => {
  assert.equal(comAnulados(D(undefined)).length, 2); assert.equal(comAnulados(D([nar('v', '2026-12-21T21:05:00Z', 'Welbeck', 'Chelsea', { text: 'Card overturned' })])).length, 2);
  const r = comAnulados(D([nar('v', '2026-12-21T23:00:00Z', 'Fulano', 'Aston Villa')])); assert.equal(r.at(-1).team.id, '362'); assert.equal(r.at(-1).participants[0].athlete.displayName, 'Fulano');
});
const of = (tipo, hh, min, seg, time = '363', per = '2') => ({ eventType: tipo, isoTimestampUtc: `2026-12-21T${hh}.500Z`, minutes: min, seconds: seg, periodId: per, time });
test('gol anulado pelo árbitro: time, minuto e quem estava impedido, sem autor', () => {
  const imp = { play: { id: 'i', type: { type: 'offside' }, period: { number: 2 }, clock: { value: 4030 }, team: { displayName: 'Chelsea' }, participants: [at(undefined, 'Palmer')] } };
  const r = comAnulados(D([imp]), [of('GOAL_DISALLOWED', '21:20:00', 67, 14), of('GOAL_DISALLOWED', '21:50:00', 94, 53, '362')]); assert.deepEqual(r.map(k => k.clock?.displayValue), [undefined, "68'", undefined, "90'+5'"]);
  assert.equal(r[1].anulado, 'arbitro'); assert.equal(r[1].impedido, 'Palmer'); assert.equal(r[1].participants.length, 0); assert.equal(r[3].team.id, '362'); assert.equal(r[3].impedido, '');
});
test('decisão do VAR e registro repetido não viram gol anulado a mais', () => {
  const n = (...l) => comAnulados(D([]), l).length - 2, g = of('GOAL_DISALLOWED', '21:20:00', 67, 14);
  assert.equal(n(g, of('VAR_GOAL_AWARDED', '21:21:00', 68, 14)), 0); assert.equal(n(g, of('VAR_GOAL_AWARDED', '21:21:00', 68, 14, '362')), 1);
  const va = of('VAR_GOAL_DISALLOWED', '21:20:02', 67, 16), esp = nar('v', '2026-12-21T21:20:01Z', 'Welbeck', 'Chelsea'); assert.deepEqual(comAnulados(D([esp]), [g, va]).filter(k => k.anulado).map(k => k.id), ['v']);
  const so = comAnulados(D([]), [g, va]).filter(k => k.anulado); assert.equal(so.length, 1); assert.equal(so[0].anulado, 'var'); assert.equal(so[0].participants.length, 0);
  assert.equal(n(g, of('GOAL_DISALLOWED', '21:20:01', 67, 15)), 1); assert.equal(comAnulados(D([]), null).length, 2);
});
