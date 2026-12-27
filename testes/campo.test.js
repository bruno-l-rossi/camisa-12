import test from 'node:test'; import assert from 'node:assert/strict';
import { linhas, oficiais, entrou } from '../app/campo.js';
import { leEscala } from '../servidor/gols.js';
// Chelsea em Coventry x Chelsea, 27/12/2026, na ordem em que a fonte manda.
const CHE = [['Martínez', 1, 'G'], ['Lacroix', 6, 'CD-L'], ['Acheampong', 5, 'CD-R'], ['Chavarría', 3, 'LB'], ['Gusto', 2, 'RB'], ['Rogers', 10, 'AM'], ['Caicedo', 4, 'LM'], ['Henderson', 8, 'RM'], ['J. Pedro', 9, 'F'], ['Neto', 11, 'AM-L'], ['Palmer', 7, 'AM-R']];
const G = { Martínez: 'G', Lacroix: 'D', Acheampong: 'D', Chavarría: 'D', Gusto: 'D', 'J. Pedro': 'F', Neto: 'F' };
const time = (pos, lugar = true) => CHE.map(([n, l, p]) => ({ starter: true, formationPlace: lugar ? String(l) : '0', position: pos ? { abbreviation: pos === 'sub' ? 'SUB' : pos === 'gen' ? G[n] || 'M' : p } : undefined, athlete: { shortName: n, displayName: n, position: { abbreviation: G[n] || 'M' } } }));
const nomes = f => f.map(l => l.map(p => p.athlete.displayName).join(' ')), certo = ['Martínez', 'Chavarría Lacroix Acheampong Gusto', 'Caicedo Henderson', 'Neto Rogers Palmer', 'J. Pedro'];

test('escalação certa com posição detalhada, genérica, vazia ou de reserva', () => { for (const p of ['det', 'gen', null, 'sub']) assert.deepEqual(nomes(linhas('4-2-3-1', time(p))), certo, String(p)); });
test('lugar sem valor: usa a posição detalhada', () => assert.deepEqual(nomes(linhas('4-2-3-1', time('det', false))), certo));
test('só posição genérica: defensor nunca sai da defesa', () => {
  for (const f of ['4-2-3-1', '', undefined, '9-9']) { const l = linhas(f, time('gen', false)); assert.equal(l[0][0].athlete.displayName, 'Martínez'); assert.deepEqual(nomes(l)[1].split(' ').sort(), ['Acheampong', 'Chavarría', 'Gusto', 'Lacroix'], f); assert.equal(l.flat().length, 11); }
});
test('numeração que não bate com o goleiro é ignorada', () => { const t = time('det').map((p, i) => ({ ...p, formationPlace: String(11 - i) })); assert.deepEqual(nomes(linhas('4-2-3-1', t)), certo); });
test('2º atacante fica atrás do centroavante', () => {
  const t = ['G', 'RB', 'LB', 'CM-R', 'CD-R', 'CD-L', 'RM', 'CM-L', 'F', 'RCF', 'LM'].map((p, i) => ({ formationPlace: String(i + 1), position: { abbreviation: p }, athlete: { displayName: p } })); assert.deepEqual(nomes(linhas('4-4-1-1', t)), ['G', 'LB CD-L CD-R RB', 'LM CM-L CM-R RM', 'RCF', 'F']);
});
test('banco antes do jogo: { didSub: false } não é "entrou"', () => { for (const [v, e] of [[{ didSub: false }, false], [{ didSub: true }, true], [false, false], [true, true], [undefined, false]]) assert.equal(entrou({ subbedIn: v }), e); });
test('aviso de escalação sai na ordem certa mesmo com posição genérica', () => assert.equal(leEscala({ rosters: [{ team: { id: '363' }, formation: '4-2-3-1', roster: time('gen') }] }).t, 'Martínez\nChavarría, Lacroix, Acheampong, Gusto\nCaicedo, Henderson\nNeto, Rogers, Palmer\nPedro'));
test('escalação oficial: linha e lado vêm dela, e só com os mesmos 11', () => {
  const tit = Array.from({ length: 11 }, (_, i) => ({ jersey: String(i + 1) })), of = { players: tit.map(p => ({ id: 'x' + p.jersey, shirtNum: p.jersey })), formation: { lineup: [['x1'], ['x2', 'x5', 'x6', 'x3'], ['x8', 'x4'], ['x7', 'x10', 'x11'], ['x9']] } };
  assert.deepEqual(oficiais(of, tit).map(l => l.map(p => p.jersey).join(' ')), ['1', '3 6 5 2', '4 8', '11 10 7', '9']);
  assert.equal(oficiais(of, [...tit.slice(1), { jersey: '99' }]), null); assert.equal(oficiais(null, tit), null); assert.equal(oficiais({ players: [] }, tit), null);
});
