import test from 'node:test'; import assert from 'node:assert/strict';
// Tabela dos campeonatos brasileiros, vista em 15/01/2027, com um Paulista de mentira de 4 times.
const real = Date, HOJE = '2027-01-15T12:00Z'; globalThis.Date = class extends real { constructor(...a) { super(...(a.length ? a : [HOJE])); } static now() { return +new real(HOJE); } };
const nomes = { 2029: 'Palmeiras', 10: 'Dez', 11: 'Onze', 12: 'Doze' }, P = 'bra.camp.paulista', B = 'bra.1';
const jogo = (l, id, d, f, h, a, gh, ga) => ({ id, d, f, h: { id: h, n: nomes[h] }, a: { id: a, n: nomes[a] }, gh, ga, s: gh == null ? 'pre' : 'post', ok: gh != null, st: gh == null ? 'STATUS_SCHEDULED' : 'STATUS_FULL_TIME', tv: true, l });
const antes = [jogo(P, '1', '2026-01-10T21:00Z', 'league-phase', '2029', '10', 1, 0), jogo(P, '2', '2026-01-10T21:00Z', 'league-phase', '11', '12', 0, 0),
  jogo(P, '3', '2026-01-14T21:00Z', 'league-phase', '2029', '11', 0, 1), jogo(P, '4', '2026-01-14T21:00Z', 'league-phase', '10', '12', 9, 0),
  jogo(P, '5', '2026-01-18T21:00Z', 'league-phase', '2029', '12', 1, 0), jogo(P, '6', '2026-01-18T21:00Z', 'league-phase', '10', '11', 2, 2), jogo(P, '7', '2026-02-21T21:00Z', 'finals', '2029', '11', 5, 0)];
const br = [jogo(B, '20', '2026-02-01T21:00Z', 'league-phase', '2029', '10', 1, 0), jogo(B, '21', '2026-02-12T00:30Z', 'league-phase', '11', '2029', 2, 0)];
const agora = [jogo(P, '30', '2027-01-20T21:00Z', 'league-phase', '2029', '10', null, null)], guarda = js => JSON.stringify({ t: Date.now(), cheio: Date.now(), j: Object.fromEntries(js.map(j => [j.id, j])) });
const arm = { [`pc:jogos:${P}:2026`]: guarda(antes), [`pc:jogos:${B}:2026`]: guarda(br), [`pc:jogos:${P}:2027`]: guarda(agora) };
globalThis.localStorage = { getItem: k => arm[k] ?? null, setItem: (k, v) => { arm[k] = v; } };
const D = await import('../app/dados.js'); D.escolheTime('pal'); const A = `${P}@2026`;

test('antes do 1º jogo do ano, a tabela é a do ano passado', () => { assert.deepEqual(D.tabelas(), [A, `${B}@2026`]); assert.equal(D.temporada(A), 2026); assert.equal(D.temporada(P), 2027); });
test('empate em pontos no Brasil: mais vitórias vem antes do saldo, e o mata-mata não conta', () => {
  const v = D.parcial('h', A); assert.equal(v.find(t => t.id === '2029').j, 3);
  const g = D.posicoes(A).at(-1); assert.equal(g.r, 3); assert.deepEqual(g.t['2029'], { pos: 1, pt: 6 }); assert.equal(g.t['11'].pt, 5); assert.equal(g.t['10'].pt, 4);
});
test('vitórias desempatam antes do saldo', () => {
  const v = D.parcial('h', A), dez = v.find(t => t.id === '10'), onze = v.find(t => t.id === '11'); assert.equal(dez.pt, 4); assert.equal(onze.pt, 1);
  assert.deepEqual(D.doTime('2029', null, A).map(x => x.r), ['V', 'D', 'V']);
});
test('mata-mata aparece por fase', () => assert.deepEqual(D.mataMata(A).map(([n, js]) => [n, js.map(j => j.id)]), [['Final', ['7']]]));
test('jogo silenciado sai da tabela somada e do gráfico', () => {
  D.silencia('3', true); assert.equal(D.escondidos(A).length, 1); assert.deepEqual(D.doTime('2029', null, A).map(x => x.r), ['V', 'V']); D.silencia('3', false); assert.equal(D.escondidos(A).length, 0);
});
test('Brasileirão do ano passado vai por semana, porque a fonte não diz a rodada', () => { assert.equal(D.porRodada(`${B}@2026`), false); assert.equal(D.porRodada(A), true); const v = D.posicoes(`${B}@2026`); assert.equal(v.length, 2); assert.equal(v[0].r, undefined); });
test('com os mesmos pontos, 1 vitória passa na frente de 3 empates com saldo melhor', () => {
  arm['pc:jogos:bra.1:2025'] = guarda([jogo(B, '40', '2025-02-01T21:00Z', 'x', '10', '11', 1, 0), jogo(B, '41', '2025-02-08T21:00Z', 'x', '10', '12', 0, 4), jogo(B, '42', '2025-02-15T21:00Z', 'x', '11', '2029', 1, 1), jogo(B, '43', '2025-02-22T21:00Z', 'x', '11', '2029', 1, 1), jogo(B, '44', '2025-03-01T21:00Z', 'x', '11', '2029', 1, 1)]);
  const t = D.posicoes(`${B}@2025`).at(-1).t; assert.equal(t['10'].pt, 3); assert.equal(t['11'].pt, 3); assert.equal(t['2029'].pt, 3); assert.ok(t['10'].pos < t['2029'].pos && t['2029'].pos < t['11'].pos);
});
test('última rodada silenciada esconde o mata-mata, e rodada antiga não', () => {
  D.silencia('5', true); assert.deepEqual(D.mataMata(A), []); assert.equal(D.mataOculto(A), true); D.silencia('5', false); assert.equal(D.mataOculto(A), false);
  D.silencia('1', true); assert.equal(D.mataMata(A).length, 1); D.silencia('1', false);
});
test('cópia parada no meio do campeonato é baixada de novo depois que ele acaba', async () => {
  const meio = JSON.parse(guarda([br[0], { ...br[1], ok: false, gh: null, ga: null, s: 'pre' }])); meio.t = Date.parse('2024-02-05T12:00Z'); arm['pc:jogos:bra.1:2024'] = JSON.stringify(meio);
  const ev = { id: '21', date: '2024-02-12T00:30Z', season: { slug: 'league-phase' }, competitions: [{ status: { type: { state: 'post', completed: true, name: 'STATUS_FULL_TIME' } }, competitors: [{ homeAway: 'home', score: '2', team: { id: '11', shortDisplayName: 'Onze' } }, { homeAway: 'away', score: '0', team: { id: '2029', shortDisplayName: 'Palmeiras' } }] }] };
  let pedidos = 0; globalThis.fetch = async u => { if (/standings/.test(u)) return Response.json({ children: [] }); pedidos++; return Response.json({ events: /202402/.test(u) ? [ev] : [] }); };
  await D.classificacao(`${B}@2024`); assert.equal(pedidos, 12); assert.equal(D.todos(`${B}@2024`).find(j => j.id === '21').ok, true); await D.classificacao(`${B}@2024`); assert.equal(pedidos, 12);
});
test('fonte sem os números do ano novo avisa "ainda não tem", e queda de rede continua erro', async () => {
  globalThis.fetch = async u => /standings/.test(u) ? Response.json({ children: [{ standings: { entries: [{ team: { id: '2029', shortDisplayName: 'Palmeiras' }, stats: [{ name: 'rank', value: 1 }] }] } }] }) : new Response('', { status: 404 });
  await assert.rejects(D.ranking('goalsLeaders', P), D.semAinda); await assert.rejects(D.numerosTimes(P), D.semAinda);
  globalThis.fetch = async () => { throw new Error('rede'); }; await assert.rejects(D.ranking('goalsLeaders', P), e => !D.semAinda(e));
});
