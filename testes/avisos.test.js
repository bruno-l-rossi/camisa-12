import test from 'node:test'; import assert from 'node:assert/strict';
import { TIMES, padrao, limpa, campos } from '../app/times.js'; import { filtra, times, ligas, seus, montaEscala } from '../servidor/gols.js'; import { resumo } from '../app/perguntas.js'; import { lado, troca } from '../app/gestos.js';
const J = (id, l, h, a) => ({ id, l, s: 'in', h: { id: h, n: 'T' + h, sg: 'A' }, a: { id: a, n: 'T' + a, sg: 'B' }, gh: 1, ga: 0, gols: [] });
const JS = [J('1', 'eng.1', '363', '9'), J('2', 'eng.1', '8', '9'), J('3', 'eng.fa', '363', '9'), J('4', 'eng.fa', '8', '9'), J('5', 'uefa.champions', '363', '9'), J('6', 'bra.1', '2029', '7'), J('7', 'bra.1', '6', '7'), J('8', 'bra.camp.paulista', '2029', '17635')];
const gol = JS.map(j => ({ id: j.id, tipo: 'gol' })), fim = JS.map(j => ({ id: j.id, tipo: 'fim' })), chega = (quer, n = gol) => filtra(n, JS, { quer }).map(x => x.id).join('');

test('Premier League inteira, sem a FA Cup', () => { const che = { ...padrao('che', 'todos'), 'eng.fa': 'nada' }; assert.equal(chega({ che }), '125'); assert.equal(chega({ che }, fim), '125'); });
test('Premier League inteira e só o Chelsea na FA Cup', () => assert.equal(chega({ che: padrao('che', 'todos') }), '1235'));
test('FA Cup com todos os jogos: gols e fim de todos', () => { const che = { ...padrao('che', 'nada'), 'eng.fa': 'todos' }; assert.equal(chega({ che }), '34'); assert.equal(chega({ che }, fim), '34'); });
test('fim de jogo segue a escolha: só o time recebe o dele; quem se inscreveu antes no campeonato inteiro passa a receber todos', () => {
  assert.equal(chega({ pal: padrao('pal', 'time') }, fim), '68'); assert.equal(filtra(fim, JS, { time: 'pal', modo: 'todos' }).map(x => x.id).join(''), '678'); assert.equal(filtra(fim, JS, { time: 'che', modo: 'time' }).map(x => x.id).join(''), '135');
});
test('2 times ao mesmo tempo, cada um com o seu nível', () => { assert.equal(chega({ che: padrao('che', 'todos'), pal: padrao('pal', 'time') }), '123568'); assert.equal(chega({ pal: padrao('pal', 'time'), cap: padrao('cap', 'time') }), '68'); });
test('torneio fora da lista segue o nível de Outros torneios', () => assert.equal(chega({ che: { ...padrao('che', 'time'), outros: 'nada' } }), '13'));
test('o vigia só busca o campeonato que alguém pediu', () => {
  assert.deepEqual(ligas([{ quer: { che: padrao('che', 'todos') } }]), ['eng.1']); assert.deepEqual(ligas([{ quer: { che: { ...padrao('che', 'nada'), 'eng.fa': 'todos' } } }]), ['eng.fa']);
  assert.deepEqual(ligas([{}, { time: 'pal', modo: 'time' }]), ['bra.1', 'bra.camp.paulista', 'eng.1']); assert.deepEqual(times([{ quer: { che: padrao('che', 'nada'), pal: padrao('pal', 'time') } }]).map(t => t.id), ['2029']);
});
test('quem se inscreveu na versão de 1 time recebe o mesmo de antes', () => { const v = a => filtra(gol, JS, a).map(x => x.id).join(''); assert.equal(v({}), '1235'); assert.equal(v({ time: 'che', modo: 'time' }), '135'); assert.equal(v({ time: 'pal', modo: 'todos' }), '678'); });
test('escalação dos 2 times do mesmo jogo: 1 notificação pra cada, com o nome', () => {
  const j = JS[7], e = { f: '4-3-3', t: 'x', b: '' }; assert.deepEqual(seus(j, { quer: { pal: padrao('pal', 'time'), cap: padrao('cap', 'time') } }), ['2029', '17635']);
  const [a, b] = ['2029', '17635'].map(t => montaEscala(e, j, [], t)); assert.notEqual(a.tag, b.tag); assert.match(a.titulo, /^T2029: /); assert.equal(montaEscala(e, j).tag, 'jogo-8'); assert.equal(montaEscala(e, j, ['8'], '2029'), null);
});
test('pedido estranho não passa', () => { assert.deepEqual(limpa({ che: { 'eng.1': 'todos', outros: 'todos', 'x.y': 'time' }, zz: { a: 'time' }, pal: 'oi', constructor: {} }), { che: { 'eng.1': 'todos', 'eng.fa': 'nada', 'eng.league_cup': 'nada', outros: 'nada' } }); assert.deepEqual(limpa(null), {}); });
test('resumo de cada time cabe em 1 frase e diz a verdade', () => {
  const r = (k, v) => resumo(k, (t, l) => t === k ? v[l] : 'nada'); assert.equal(r('che', padrao('che', 'todos')), 'Premier League inteira, e só o Chelsea no resto'); assert.equal(r('pal', padrao('pal', 'time')), 'Só os jogos do Palmeiras'); assert.equal(r('cap', padrao('cap', 'nada')), 'Desligado');
  assert.equal(r('che', { ...padrao('che', 'nada'), 'eng.1': 'todos' }), 'Premier League inteira'); assert.equal(r('che', { ...padrao('che', 'todos'), 'eng.fa': 'nada' }), 'Premier League inteira, e só o Chelsea na Copa da Liga');
  assert.equal(r('che', { 'eng.1': 'todos', 'eng.fa': 'todos', 'eng.league_cup': 'todos' }), 'Todos os jogos dos 3 campeonatos');
  for (const k in TIMES) assert.equal(campos(k).at(-1), 'outros');
});
test('gesto: de lado troca, na diagonal ou curto não', () => { assert.equal(lado(-40, 5), 1); assert.equal(lado(40, 5), -1); assert.equal(lado(30, 28), 0); assert.equal(lado(8, 0), 0); assert.ok(troca(-90, 500)); assert.ok(troca(40, 60)); assert.ok(!troca(40, 400)); });
