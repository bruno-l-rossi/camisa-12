import test from 'node:test'; import assert from 'node:assert/strict';
import { gol, titulo, chute, motivo, sobre, sob, breve } from '../app/narra.js';
const C = (k, text) => chute({ type: { type: k }, text });
const G = 'Goal! A 1, B 0. Fulano (A) ', z = (meu, dele, o = {}) => ({ meu, dele, autor: 1, ...o });
test('frase do gol: o que mudou no placar, como foi e quem deu', () => {
  assert.equal(gol(G + 'right footed shot from outside the box to the bottom left corner. Assisted by Alex Scott.', z(1, 0)), 'Abre o placar de direita, de fora da área, no passe de Alex Scott.');
  assert.equal(gol(G + 'header from the centre of the box to the high centre of the goal. Assisted by Pedro Neto with a cross following a corner.', z(1, 1)), 'Empata de cabeça, no escanteio de Pedro Neto.');
  assert.equal(gol(G + 'converts the penalty with a right footed shot to the centre of the goal.', z(2, 1, { atras: true })), 'Vira o jogo de pênalti.');
  assert.equal(gol(G + 'left footed shot from very close range to the centre of the goal following a fast break.', z(2, 1)), 'Recoloca o time na frente, de canhota, de muito perto, em contra-ataque.');
  assert.equal(gol(G + 'right footed shot from the centre of the box to the centre of the goal. Assisted by J. Pedro with a through ball.', z(4, 1, { autor: 2 })), 'Faz o quarto, de direita, lançado por J. Pedro. É o 2º dele no jogo.');
  assert.equal(gol(G + 'left footed shot from the centre of the box to the centre of the goal.', z(3, 1, { entrou: 4 })), 'Amplia de canhota. Entrou 4 min antes.'); assert.equal(gol(G + 'header from the centre of the box.', z(1, 2)), 'Diminui de cabeça.');
});
test('texto curto da Copa do Brasil e gol contra ainda dizem o que mudou', () => { assert.equal(gol("Keny Arroyo (Cruzeiro) Goal at 60'", z(1, 0)), 'Abre o placar.'); assert.equal(gol('', z(2, 0)), 'Amplia.'); assert.equal(gol('Own Goal by Fulano, A.', z(1, 1, { contra: true, autor: 0 })), 'Empata com um gol contra.'); assert.equal(gol('', z(1, 0), 'Fulano marca.'), ''); });
test('detalhe do gol completa o título curto sem repetir', () => { const t = G + 'converts the penalty with a right footed shot to the centre of the goal.', u = G + 'header from the centre of the box to the centre of the goal. Assisted by Cole Palmer with a cross.'; assert.equal(gol(t, z(1, 0), 'Fulano converte pênalti e abre o placar.'), ''); assert.equal(gol(u, z(1, 0), 'Fulano abre o placar.'), 'De cabeça, no cruzamento de Cole Palmer.'); assert.equal(gol(u, z(1, 0), 'Palmer cruza e Fulano marca.'), 'De cabeça.'); });
test('título da ESPN Brasil perde time, campeonato e chamada', () => {
  const T = ['Chelsea', 'Hull City', 'Aston Villa'];
  assert.equal(titulo('Gol do Chelsea! Fulano toca de primeira e faz 2 a 0 no Hull City na Premier League; VEJA', T), 'Fulano toca de primeira e faz 2 a 0.');
  assert.equal(titulo('GOLAÇO DO CHELSEA! Fulano parte pra cima e marca', T), 'Golaço! Fulano parte pra cima e marca.'); assert.equal(titulo('SALVA, FULANO! Goleiro evita o gol', T), 'Salva, Fulano! Goleiro evita o gol.');
  assert.equal(titulo('Gol anulado! Fulano marca, mas estava impedido', T), 'Fulano marca, mas estava impedido.'); assert.equal(titulo('SERIA UM GOLAÇO! Fulano manda por cima', T), 'Seria um golaço! Fulano manda por cima.');
});
test('sobrenome comum fica com o nome inteiro', () => assert.deepEqual(['João Pedro', 'Pedro Neto', 'João Gomes', 'Cole Palmer', 'Estêvão'].map(sob), ['João Pedro', 'Pedro Neto', 'João Gomes', 'Palmer', 'Estêvão']));
test('chute que quase entrou: defesa, trave e perto', () => {
  assert.equal(C('shot-on-target', 'Attempt saved. Cole Palmer (Chelsea) left footed shot from the centre of the box is saved in the bottom left corner by Alisson Becker (Liverpool). Assisted by Morgan Rogers.'), 'bate com a esquerda do meio da área e Alisson Becker defende no canto esquerdo baixo.');
  assert.equal(C('shot-hit-woodwork', 'Viktor Gyökeres (Arsenal) hits the right post with a header from the centre of the box. Assisted by Noni Madueke with a cross.'), 'cabeceia do meio da área e acerta a trave direita.');
  assert.equal(C('shot-off-target', 'Attempt missed. Fulano (A) right footed shot from the right side of the six yard box is close, but misses to the right.'), 'bate com a direita da pequena área, pela direita, e a bola passa perto, à direita.');
});
test('chute longe, bloqueado, defesa fácil e outros lances ficam de fora', () => {
  assert.equal(C('shot-off-target', 'Attempt missed. José López (Palmeiras) header from very close range is too high.'), ''); assert.equal(C('shot-blocked', 'Attempt blocked. A (B) left footed shot from outside the box is blocked.'), '');
  assert.equal(C('shot-on-target', 'Attempt saved. A (B) left footed shot from outside the box is saved in the centre of the goal by C (D).'), ''); assert.equal(C('foul', 'Foul by A (B).'), ''); assert.equal(chute({}), '');
});
test('motivo do cartão', () => { assert.equal(motivo('A (B) is shown the yellow card for a bad foul.'), ' por falta'); assert.equal(motivo('A (B) is shown the red card.'), ''); assert.equal(motivo(), ''); });
test('sobrenome e nome abreviado', () => {
  assert.deepEqual(['Alexis Mac Allister', 'Enzo Le Fée', 'Micky van de Ven', 'Dominic Calvert-Lewin', 'Estêvão', 'Van Dijk', ''].map(sobre), ['Mac Allister', 'Le Fée', 'van de Ven', 'Calvert-Lewin', 'Estêvão', 'Dijk', '']);
  assert.deepEqual(['Dominic Calvert-Lewin', 'Ángel Di María', 'Estêvão', 'João Pedro'].map(breve), ['D. Calvert-Lewin', 'Á. Di María', 'Estêvão', 'J. Pedro']);
});
