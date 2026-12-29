import test from 'node:test'; import assert from 'node:assert/strict'; import { padrao } from '../app/times.js';
const arm = {}; globalThis.localStorage = { getItem: k => arm[k] ?? null, setItem: (k, v) => { arm[k] = String(v); }, removeItem: k => { delete arm[k]; } };
let n = 0; const abre = () => import(`../app/avisos.js?v=${++n}`), zera = o => { for (const k in arm) delete arm[k]; Object.assign(arm, o); };
const q = () => JSON.parse(arm['pc:quer'] || 'null');
test('quem tinha 1 time com aviso e troca de time no app segue com os avisos de antes', async () => {
  zera({ 'pc:aviso': 'todos', 'pc:time': 'che' }); await abre(); arm['pc:time'] = 'pal'; const A = await abre();
  assert.ok(A.conhece('che')); assert.ok(!A.conhece('pal')); assert.deepEqual(q().che.v, padrao('che', 'todos'));
});
test('quem disse nenhum aviso segue sem aviso, e quem nunca respondeu continua sem resposta', async () => {
  zera({ 'pc:aviso': 'nada', 'pc:time': 'pal' }); let A = await abre(); assert.ok(A.recusou());
  zera({ 'pc:time': 'pal' }); A = await abre(); assert.ok(!A.recusou()); assert.equal(q(), null);
});
test('ligar 1 time sem permissão valendo não acorda outro esquecido', async () => {
  zera({ 'pc:quer': JSON.stringify({ che: { v: padrao('che', 'todos') } }) }); const A = await abre(); assert.deepEqual(A.times(), []); A.poeNivel('pal', 'bra.1', 'time'); assert.deepEqual(A.times(), ['pal']);
  assert.ok(A.religa('che')); assert.equal(A.nivelDe('che', 'eng.1'), 'todos');
});
test('1ª abertura: nada vem marcado, o rascunho fica guardado, e ligar um time sem escolha pergunta', async () => {
  zera({}); let A = await abre(); A.rascunho(); assert.deepEqual(A.times(), []); assert.ok(!A.religa('che')); assert.deepEqual(A.times(), []); A.poeNivel('che', 'eng.1', 'todos'); A.poeNivel('pal', '*', 'time');
  A = await abre(); assert.deepEqual(A.times(), []); A.rascunho(); assert.deepEqual(A.times(), ['che', 'pal']); assert.equal(A.nivelDe('che', 'eng.1'), 'todos'); assert.equal(A.nivelDe('che', 'eng.fa'), 'nada'); // recarregou no meio
  A.desliga('che'); assert.deepEqual(A.times(), ['pal']); assert.ok(A.religa('che')); assert.equal(A.nivelDe('che', 'eng.1'), 'todos'); A.poeNivel('che', '*', 'nada'); assert.ok(!A.religa('che'));
});
test('seguir sem avisos fica guardado como recusa', async () => { zera({}); let A = await abre(); A.rascunho(); assert.ok(!A.recusou()); A.confirma(); A = await abre(); assert.ok(A.recusou()); });
test('Recopa, Supercopa e amistoso avisam junto com o time ligado, e somem com ele', async () => {
  zera({}); let A = await abre(); A.rascunho(); A.poeNivel('pal', 'bra.1', 'todos'); assert.equal(A.nivelDe('pal', 'outros'), 'time'); A.poeNivel('pal', '*', 'todos'); assert.equal(A.nivelDe('pal', 'conmebol.libertadores'), 'todos'); assert.equal(A.nivelDe('pal', 'outros'), 'time'); A.poeNivel('pal', '*', 'nada'); assert.deepEqual(A.times(), []);
  zera({ 'pc:quer': JSON.stringify({ pal: { v: { ...padrao('pal', 'nada'), outros: 'time' } }, che: { v: { ...padrao('che', 'time'), outros: 'nada' } } }), 'pc:estado': 'ligado' }); A = await abre(); assert.deepEqual(A.times(), ['che', 'pal']); assert.equal(A.nivelDe('che', 'outros'), 'time'); assert.equal(A.nivelDe('pal', 'bra.1'), 'time'); // quem só tinha Outros torneios na tela antiga não fica sem aviso
});
test('jogo silenciado pela notificação entra na lista do app 1 vez, e a cópia do sw fica com ele', async () => {
  zera({}); const cx = new Map([['/pedidos', '["9","8"]'], ['/silenciados', '["7"]']]); globalThis.caches = { open: async () => ({ match: async k => cx.has(k) ? new Response(cx.get(k)) : undefined, put: async (k, r) => { cx.set(k, await r.text()); }, delete: async k => cx.delete(k) }) };
  const A = await abre(), l = ['7']; assert.deepEqual(await A.colhe(() => l, i => l.push(i)), ['9', '8']); assert.deepEqual(l, ['7', '9', '8']); assert.ok(!cx.has('/pedidos')); assert.equal(cx.get('/silenciados'), '["7","9","8"]'); assert.deepEqual(await A.colhe(() => l, i => l.push(i)), []); delete globalThis.caches;
});
