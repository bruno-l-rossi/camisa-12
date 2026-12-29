import test from 'node:test'; import assert from 'node:assert/strict';
const arm = {}; globalThis.localStorage = { getItem: k => arm[k] ?? null, setItem: (k, v) => { arm[k] = v; } }; const D = await import('../app/dados.js');
const H = 36e5, j = (id, h, o = {}) => ({ id, d: new Date(Date.now() + h * H).toISOString(), h: { id: '2029', n: 'Palmeiras' }, a: { id: '6', n: 'Santos' }, gh: 1, ga: 0, s: 'post', ok: true, st: '', ...o }), pre = { s: 'pre', ok: false };
const poe = js => { arm['pc:agenda:2029'] = JSON.stringify(js); arm['pc:em:2029'] = String(Date.now() - H); };
test('abre com a agenda guardada quando nenhum jogo do time está pela metade', () => { D.escolheTime('pal'); assert.equal(D.guardado(), null); poe([j('1', -48), j('2', 48, pre)]); assert.deepEqual(D.guardado().agenda.map(x => x.id), ['1', '2']); assert.ok(Date.now() - D.atualizado >= H); });
test('jogo do time rolando, ou que já passou sem resultado guardado: espera a rede', () => { poe([j('1', -1, { s: 'in', ok: false })]); assert.equal(D.guardado(), null); poe([j('1', -30, pre)]); assert.equal(D.guardado(), null); poe([j('1', -30, { ...pre, st: 'STATUS_POSTPONED' })]); assert.ok(D.guardado()); });
