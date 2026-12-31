import test from 'node:test'; import assert from 'node:assert/strict';
import { eventos, lista, melhores } from '../app/linha.js';
const T0 = Date.parse('2026-12-05T12:30:00Z'), iso = m => new Date(T0 + m * 6e4).toISOString(), c = [{ id: '1', n: 'Chelsea' }, { id: '2', n: 'Hull City' }];
const d = (commentary = []) => ({ header: { competitions: [{ date: iso(0), competitors: [{ homeAway: 'home', team: { displayName: 'Chelsea' } }, { homeAway: 'away', team: { displayName: 'Hull City' } }] }] }, commentary });
const L = (t, m, i, n, x = {}) => ({ t, m: m + "'", w: T0 + m * 6e4, i, a: [{ id: n, n }], pl: '', sub: t, tx: '', ...x }), V = (id, headline, m, duration = 50) => ({ id, headline, originalPublishDate: iso(m), duration });
test('sai do mais recente pro mais antigo, com trocas do mesmo minuto juntas', () => {
  const E = eventos(d(), [L('gol', 10, 0, 'Cole Palmer', { pl: '1-0' }), { t: 'int', m: "45'", w: T0 + 47 * 6e4, i: 1, a: [], pl: '1-0', sub: 'halftime', tx: '' }, L('troca', 60, 0, 'João Pedro', { a: [{ id: 'a', n: 'João Pedro' }, { id: 'b', n: 'Danny Welbeck' }] }), L('troca', 60, 0, 'Estêvão', { a: [{ id: 'e', n: 'Estêvão' }, { id: 'f', n: 'Pedro Neto' }] }), L('am', 70, 1, 'Fulano')], c);
  assert.deepEqual(E.map(e => e.t), ['am', 'troca', 'int', 'gol']); assert.deepEqual([E[1].en, E[1].sa], [['João Pedro', 'Estêvão'], ['Welbeck', 'Pedro Neto']]); assert.equal(E[3].tx, 'Abre o placar.'); assert.equal(lista(['a', 'b', 'c']), 'a, b e c');
});
test('sem clipe vale a frase por regra; quando o clipe chega, o texto dele entra no lugar', () => {
  const v = [L('gol', 10, 0, 'Cole Palmer', { pl: '1-0', tx: 'Goal! x. Cole Palmer (Chelsea) header from the centre of the box.' })];
  const a = eventos(d(), v, c, [])[0], b = eventos(d(), v, c, [V('9', 'Gol do Chelsea! Palmer sobe mais que todo mundo e abre o placar', 13)])[0];
  assert.deepEqual([a.tx, a.v], ['Abre o placar de cabeça.', null]); assert.deepEqual([b.tx, b.v.id], ['Palmer sobe mais que todo mundo e abre o placar.', '9']);
});
test('clipe de outro jogador, de outro gol, de gol anulado ou com vários gols não entra', () => {
  const v = [L('gol', 10, 0, 'João Pedro', { pl: '1-0' }), L('gol', 50, 0, 'João Pedro', { pl: '2-0' })];
  for (const x of ['Gol do Chelsea! Pedro Neto marca', 'Gol anulado! João Pedro estava impedido', 'Os gols de João Pedro na vitória', 'Quase! João Pedro perde gol feito']) assert.equal(eventos(d(), v, c, [V('1', x, 12)]).filter(e => e.v).length, 0, x);
  const E = eventos(d(), v, c, [V('2', 'Gol do Chelsea! João Pedro amplia', 53), V('1', 'Gol do Chelsea! João Pedro abre a conta', 12)]); assert.deepEqual(E.map(e => e.v.id), ['2', '1']);
  assert.equal(eventos(d(), v, c, [V('3', 'O gol de João Pedro que definiu o jogo', 200)]).filter(e => e.v).length, 0); // fez 2: não dá pra saber qual
  assert.equal(eventos(d(), v.slice(0, 1), c, [V('3', 'O gol de João Pedro que definiu o jogo', 200)])[0].v.id, '3');
});
test('virada, gol contra, expulsão e pênalti perdido', () => {
  const E = eventos(d(), [L('gol', 5, 1, 'B', { pl: '0-1' }), L('contra', 20, 0, 'X', { pl: '1-1' }), L('gol', 30, 0, 'Y', { pl: '2-1' }), L('vm', 40, 1, 'Z', { seg: true, tx: 'Z is shown the red card for a bad foul.' }), L('perdido', 50, 0, 'Y')], c);
  assert.deepEqual(E.map(e => e.tx), ['', '2º amarelo por falta.', 'Vira o jogo.', 'Empata com um gol contra.', 'Abre o placar.']);
});
test('quase gol: só trave e lance com clipe, no lugar certo da linha', () => {
  const P = (id, type, m, n, text) => ({ play: { id, type: { type }, text, period: { number: 1 }, wallclock: iso(m), clock: { displayValue: m + "'" }, team: { displayName: 'Hull City' }, participants: [{ athlete: { displayName: n } }] } });
  const E = eventos(d([P('a', 'shot-hit-woodwork', 20, 'Fulano', 'Fulano (Hull City) hits the bar with a header from the centre of the box.'), P('b', 'shot-on-target', 30, 'Beltrano', 'Attempt saved. Beltrano (Hull City) left footed shot from the centre of the box is saved in the centre of the goal by Robert Sánchez (Chelsea).'), P('e', 'shot-on-target', 35, 'Sicrano', 'Attempt saved. Sicrano (Hull City) header from the centre of the box is saved in the centre of the goal by Robert Sánchez (Chelsea).')]), [L('gol', 10, 0, 'Y', { pl: '1-0' }), { t: 'int', m: "45'", w: T0 + 47 * 6e4, i: 1, a: [], pl: '1-0', sub: 'halftime', tx: '' }], c, [V('7', 'Salva, Sánchez! Goleiro evita o empate', 32)]);
  assert.deepEqual(E.map(e => [e.t, e.m]), [['int', "45'"], ['quase', "30'"], ['quase', "20'"], ['gol', "10'"]]); assert.equal(E[1].v.id, '7'); assert.equal(E[2].tx, 'Fulano cabeceia do meio da área e acerta o travessão.'); assert.equal(E[1].i, 1);
});
test('sobrenome que a ESPN escreve junto também casa', () => {
  const v = [L('gol', 62, 1, 'Alexis Mac Allister', { pl: '1-1' })];
  assert.equal(eventos(d(), v, c, [V('1', 'EMPATE DO HULL! MacAllister aproveita cruzamento e marca', 65)])[0].v.id, '1');
  assert.equal(eventos(d(), v, c, [V('2', 'EMPATE DO HULL! McAllister aproveita cruzamento e marca', 65)])[0].v, null);
});
test('título sem jogador vale pro último gol do time; se cita alguém, ou sem a lista de jogadores, não', () => {
  const j = (...n) => ({ roster: n.map(x => ({ athlete: { displayName: x } })) }), D = { ...d(), rosters: [j('Cole Palmer', 'Reece James', 'Enzo Fernández'), j('Fulano Souza')] };
  const v = [L('gol', 10, 0, 'Cole Palmer', { pl: '1-0' }), L('gol', 18, 0, 'Reece James', { pl: '2-0' }), L('gol', 19, 1, 'Fulano Souza', { pl: '2-1' })], t = 'Gol do Chelsea! Zaga dá bobeira e leva gol em jogada ensaiada; VEJA';
  const ids = (x, y = D) => eventos(y, v, c, x).map(e => e.v?.id || '');
  assert.deepEqual(ids([V('1', t, 20)]), ['', '1', '']); assert.equal(eventos(D, v, c, [V('1', t, 20)])[1].tx, 'Zaga dá bobeira e leva gol em jogada ensaiada.');
  assert.deepEqual(ids([V('1', t, 14)]), ['', '', '1']); assert.deepEqual(ids([V('1', t, 45)]), ['', '', '']); assert.deepEqual(ids([V('1', t, 20)], d()), ['', '', '']);
  for (const x of ['Gol do Chelsea! Enzo Fernández dá lindo passe', 'Gol do Arsenal! Zaga dá bobeira', 'Gol anulado do Chelsea! Impedimento na jogada', 'Quase gol do Chelsea! Bola passa perto']) assert.deepEqual(ids([V('1', x, 20)]), ['', '', ''], x);
  assert.deepEqual(ids([V('2', 'Gol do Chelsea! Reece James bate forte e amplia', 21), V('1', t, 22)]), ['', '2', '']);
});
test('melhores momentos: reconhece o vídeo certo e deixa os parecidos de fora', () => {
  const M = (id, headline, nome, duration, m = 140) => ({ id, headline, nome, duration, originalPublishDate: iso(m) }), um = (...v) => melhores(v, iso(0))?.id || null, F = 'Hu_BR_futebol_a_x_b_mm_finalgamehighlight';
  assert.equal(um(M('1', 'A goleia o B; VEJA', F, 349)), '1'); assert.equal(um(M('1', 'A bate o B; VEJA melhores momentos', 'Hu_mm_a_x_b_highlight', 262)), '1'); assert.equal(um(M('1', 'A vence', 'a_x_b_mm_final_game_ highlight', 297)), '1');
  assert.equal(um(M('1', 'Falha grotesca; VEJA', 'a_x_b_final_game_highlight', 130), M('2', 'A vence o B', F, 297)), '2');
  for (const x of [M('1', 'As reações do técnico na final', 'a_x_b_mm_REACT_final_game_highlight', 380), M('1', 'A campeão com gols de X', 'a_x_b_gols_final_game_higlight', 187), M('1', 'A eliminado nos pênaltis', 'PENALTIS_CURTO_final_game_highlight', 21), M('1', 'VEJA os golaços da rodada', 'top_golacos_rodada16_highlight', 207), M('1', 'A faz gol', 'gol_highlight', 56), M('1', 'A x B em 2020: melhores momentos', F, 300, -900), M('1', 'A vence o B', F, 300, 60)]) assert.equal(um(x), null, x.headline);
  assert.equal(um(), null);
});
