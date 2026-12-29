import test from 'node:test'; import assert from 'node:assert/strict'; import { padrao } from '../app/times.js';
const arm = {}; globalThis.localStorage = { getItem: k => arm[k] ?? null, setItem: (k, v) => { arm[k] = String(v); }, removeItem: k => { delete arm[k]; } };
let n = 0; const abre = () => import(`../app/avisos.js?v=${++n}`), zera = o => { for (const k in arm) delete arm[k]; Object.assign(arm, o); };
const q = () => JSON.parse(arm['pc:quer'] || 'null');
test('quem tinha 1 time com aviso e troca de time no app segue com os avisos de antes', async () => {
  zera({ 'pc:aviso': 'todos', 'pc:time': 'che' }); await abre(); arm['pc:time'] = 'pal'; const A = await abre();
  assert.ok(A.conhece('che')); assert.ok(!A.conhece('pal')); assert.deepEqual(q().che.v, padrao('che', 'todos'));
});
test('quem disse nenhum aviso segue sem aviso, e quem nunca respondeu continua sem resposta', async () => {
  zera({ 'pc:aviso': 'nada', 'pc:time': 'pal' }); let A = await abre(); assert.ok(A.recusou()); assert.equal(A.modoDe('pal'), 'nada');
  zera({ 'pc:time': 'pal' }); A = await abre(); assert.ok(!A.recusou()); assert.equal(A.modoDe('pal'), ''); assert.equal(q(), null);
});
test('ligar 1 time sem permissão valendo não acorda outro esquecido', async () => {
  zera({ 'pc:quer': JSON.stringify({ che: { v: padrao('che', 'todos') } }) }); const A = await abre(); assert.deepEqual(A.times(), []); A.poeTime('pal', true); assert.deepEqual(A.times(), ['pal']);
  A.poeTime('che', true); assert.equal(A.nivelDe('che', 'eng.1'), 'todos');
});
