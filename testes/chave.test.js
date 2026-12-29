import test from 'node:test'; import assert from 'node:assert/strict';
import { confrontos, desenho, esconde, colunas } from '../app/chave.js';
// Mata-mata de mentira. `x`: placar do mandante e do visitante; sem ele, o jogo ainda não aconteceu.
let n = 0; const T = id => ({ id, n: 'Time ' + id }), jg = (f, d, h, a, x, o = {}) => ({ id: String(++n), d: `2027-0${d}T20:00Z`, f, h: T(h), a: T(a), gh: x ? x[0] : null, ga: x ? x[1] : null, s: x ? 'post' : 'pre', ok: !!x, st: x ? 'STATUS_FULL_TIME' : 'STATUS_SCHEDULED', pen: '', ...o });
const Q = 'quarterfinals', S = 'semifinals', C = colunas('bra.camp.paulista'), monta = (js, ordem, mudo = () => false) => desenho(esconde(confrontos(js, mudo)), C, ordem);

test('ida e volta: soma os 2 jogos do lado certo e só dá vencedor com os 2 encerrados', () => {
  const ida = jg(Q, '3-01', 'A', 'B', [2, 0], { nj: 2 }), volta = jg(Q, '3-08', 'B', 'A', [1, 0], { nj: 2 });
  assert.equal(confrontos([ida])[0].v, null); const t = confrontos([volta, ida])[0]; assert.deepEqual([t.t, t.s, t.v], [['A', 'B'], [2, 1], 0]);
});
test('empate no total: os pênaltis decidem, na ordem dos times do confronto', () => {
  const t = confrontos([jg(Q, '3-01', 'A', 'B', [1, 1], { nj: 2 }), jg(Q, '3-08', 'B', 'A', [0, 0], { nj: 2, pen: '6-7' })])[0]; assert.deepEqual([t.s, t.pen, t.v], [[1, 1], [7, 6], 0]);
});
test('a marca da fonte não vence o placar', () => assert.equal(confrontos([jg(Q, '3-01', 'A', 'B', [2, 0], { nj: 2 }), jg(Q, '3-08', 'B', 'A', [2, 1], { nj: 2, pas: 'B' })])[0].v, 0));
test('1 semifinal encerrada: o vencedor já está na final e o outro lado fica a definir', () => {
  const d = monta([jg(S, '3-01', 'A', 'B', [1, 0]), jg(S, '3-02', 'C', 'D')]), f = d.vagas[2][0]; assert.deepEqual(f.t, ['A', null]); assert.equal(f.js.length, 0); assert.deepEqual(d.liga[1], [true, true]);
  assert.equal(monta([jg(S, '3-01', 'A', 'B'), jg(S, '3-02', 'C', 'D')]).vagas[2][0], null);
});
test('bola rolando não põe ninguém na fase seguinte', () => assert.equal(monta([jg(S, '3-01', 'A', 'B', [1, 0], { ok: false, s: 'in' }), jg(S, '3-02', 'C', 'D')]).vagas[2][0], null));
test('com o sorteio feito, o vencedor das quartas sobe na hora; sem ele, espera o adversário', () => {
  const js = [jg(Q, '3-01', 'A', 'B', [1, 0]), jg(Q, '3-01', 'C', 'D'), jg(Q, '3-02', 'E', 'F', [0, 3]), jg(Q, '3-02', 'G', 'H')];
  const c = monta(js, ['E-F', 'G-H', 'C-D', 'A-B']); assert.deepEqual(c.vagas[1].map(t => t.t), [['F', null], [null, 'A']]); assert.deepEqual(c.espera, [[], []]);
  const s = monta(js); assert.deepEqual(s.vagas[1], [null, null]); assert.deepEqual(s.espera, [['A', 'F'], []]); assert.ok(s.liga[0].every(x => !x));
});
test('jogo da fase seguinte marcado: vale o da fonte, com cada quarta ligada à semifinal certa', () => {
  const d = monta([jg(Q, '3-01', 'A', 'B', [1, 0]), jg(Q, '3-01', 'C', 'D', [1, 0]), jg(Q, '3-02', 'E', 'F', [0, 3]), jg(Q, '3-02', 'G', 'H', [1, 0]), jg(S, '3-09', 'A', 'F')]);
  const s = d.vagas[1].findIndex(t => t?.t.includes('A')); assert.deepEqual([0, 1].map(i => d.vagas[0][2 * s + i].t.join('')), ['AB', 'EF']); assert.deepEqual([...d.espera[0]].sort(), ['C', 'G']);
});
test('time que a fonte ainda não sabe fica a definir, sem juntar confrontos diferentes', () => {
  const v = h => ({ h: { id: '99', n: 'TBD Home' }, ...h }), ts = confrontos([{ ...jg(Q, '3-01', 'x', 'A'), ...v() }, { ...jg(Q, '3-01', 'x', 'B'), ...v() }]); assert.deepEqual(ts.map(t => t.t), [[null, 'A'], [null, 'B']]);
});
test('jogo silenciado: sem placar nem vencedor, e a fase seguinte não entrega quem passou', () => {
  const m = jg(S, '3-01', 'A', 'B', [1, 0]), js = [m, jg(S, '3-02', 'C', 'D', [2, 0]), jg('final', '3-09', 'A', 'C', [0, 1])], d = monta(js, null, j => j === m);
  assert.equal(d.vagas[2][0].v, null); assert.deepEqual(d.vagas[2][0].t, [null, 'C']); assert.equal(d.vagas[2][0].s, null); const t = d.vagas[1].find(t => t.t.includes('A')); assert.deepEqual([t.oc, t.s, t.v], [true, null, null]);
});
