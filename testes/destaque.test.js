import test from 'node:test'; import assert from 'node:assert/strict';
import { destaque } from '../app/destaque.js';
// Agenda real do Chelsea na virada de 2026. Horas em UTC: 20:15Z é 17:15 em Brasília.
const jogo = (id, d, s) => ({ id, d, s, ok: s === 'post' });
const agenda = (cov, ips, new_ = 'pre') => [jogo('avl', '2026-12-21T20:00Z', 'post'), jogo('cov', '2026-12-27T14:00Z', cov), jogo('ips', '2026-12-30T20:15Z', ips), jogo('new', '2027-01-03T14:00Z', new_)];
const topo = (v, quando, ...mudos) => destaque(v, id => mudos.includes(id), Date.parse(quando))?.id;

test('resultado fica até 24 h antes do próximo jogo', () => {
  assert.equal(topo(agenda('post', 'pre'), '2026-12-28T15:00Z'), 'cov');
  assert.equal(topo(agenda('post', 'pre'), '2026-12-29T20:14Z'), 'cov');
  assert.equal(topo(agenda('post', 'pre'), '2026-12-29T20:15Z'), 'ips');
});
test('placar ao vivo, resultado depois do apito e próximo no sábado às 11:00', () => {
  assert.equal(topo(agenda('post', 'in'), '2026-12-30T21:00Z'), 'ips');
  assert.equal(topo(agenda('post', 'post'), '2026-12-30T22:10Z'), 'ips');
  assert.equal(topo(agenda('post', 'post'), '2027-01-02T13:59Z'), 'ips');
  assert.equal(topo(agenda('post', 'post'), '2027-01-02T14:00Z'), 'new');
});
test('último jogo silenciado: pula pro próximo, sem voltar pro resultado anterior', () => {
  assert.equal(topo(agenda('post', 'pre'), '2026-12-28T15:00Z', 'cov'), 'ips');
});
test('silenciado antes de começar fica no topo; na hora do jogo sai, com a bola rolando ou não', () => {
  assert.equal(topo(agenda('post', 'pre'), '2026-12-30T20:14Z', 'ips'), 'ips');
  for (const s of ['pre', 'in', 'post']) assert.equal(topo(agenda('post', s), '2026-12-30T20:30Z', 'ips'), 'new', s);
});
test('fonte atrasada: o jogo que já devia ter começado continua no topo', () => {
  assert.equal(topo(agenda('post', 'pre'), '2026-12-30T20:40Z'), 'ips');
});
test('fim de temporada e agenda vazia', () => {
  const fim = agenda('post', 'post', 'post');
  assert.equal(topo(fim, '2027-06-01T12:00Z'), 'new');
  assert.equal(topo(fim, '2027-06-01T12:00Z', 'new'), 'ips');
  assert.equal(topo([], '2027-06-01T12:00Z'), undefined);
});
test('resultado com mais de 7 dias dá lugar ao próximo, mesmo longe', () => {
  const v = [jogo('final', '2026-12-12T17:00Z', 'post'), jogo('estreia', '2027-01-09T23:30Z', 'pre')];
  assert.equal(topo(v, '2026-12-19T16:59Z'), 'final'); assert.equal(topo(v, '2026-12-19T17:01Z'), 'estreia');
});
