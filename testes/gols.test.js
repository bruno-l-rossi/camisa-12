import test from 'node:test'; import assert from 'node:assert/strict';
import { ler, compara, filtra, monta, montaEscala, leEscala, proxima, times } from '../servidor/gols.js';
import { cifra, de64, em64, valida, assina, novaChave, envia } from '../servidor/push.js';
const J = (id, h, a, gh, ga, gols = [], s = 'in') => ({ id, d: 0, s, h: { id: 'h' + id, n: h }, a: { id: 'a' + id, n: a }, gh, ga, gols });
const G = (t, n, m, x = '') => ({ t, n, m, x });
const E0 = { 1: { gh: 0, ga: 0, s: 'in' }, 2: { gh: 1, ga: 0, s: 'in' } };
const cov = (gh, ga, g) => J('1', 'Coventry', 'Chelsea', gh, ga, g), man = J('2', 'Man United', 'Nottingham', 1, 0, [G('h2', 'Bruno', "12'", 'pên.')]);

test('1 gol: placar no título, autor e minuto no texto, sem os outros jogos', () => {
  const js = [cov(0, 1, [G('a1', 'J. Pedro', "23'")]), man], ms = monta(compara(E0, js).novos, js);
  assert.deepEqual(ms, [{ titulo: 'Coventry 0 - [1] Chelsea', texto: "J. Pedro 23'", tag: 'jogo-1', ids: ['1'], url: '/#/jogo/1', esc: 'a1' }]);
});
test('escudo do aviso: quem marcou por último; gol contra, quem ganhou o gol; sem gol novo ou na dúvida, nenhum', () => {
  const um = (antes, j) => { const js = [j], e = compara({ 1: antes }, js); return monta((e.novos.length ? e : compara(e.estado, js)).novos, js)[0].esc; }, z = { gh: 0, ga: 0, s: 'in' }, w = G('h1', 'Wright', "20'"), p = G('a1', 'Palmer', "23'");
  assert.equal(um({ ...z, gh: 1 }, cov(1, 1, [w, p])), 'a1'); assert.equal(um(z, cov(1, 1, [w, p])), 'a1'); assert.equal(um(z, cov(1, 1, [p, w])), 'h1'); assert.equal(um(z, cov(1, 0, [G('h1', 'James', "9'", 'contra')])), 'h1'); assert.equal(um(z, cov(0, 1)), 'a1');
  assert.equal(um(z, cov(1, 1)), undefined); assert.equal(um({ ...z, ga: 1 }, cov(0, 0)), undefined); assert.equal(um({ gh: 0, ga: 1, s: 'in' }, { ...cov(0, 1, [p]), s: 'post', ok: true }), undefined);
});
test('nada mudou ou 1ª leitura: sem aviso', () => { const js = [cov(0, 0), man]; assert.equal(compara(E0, js).novos.length, 0); assert.equal(compara({}, [cov(2, 1)]).novos.length, 0); });
const dois = () => [cov(0, 1, [G('a1', 'J. Pedro', "23'")]), J('2', 'Man United', 'Nottingham', 2, 0, [G('h2', 'Bruno', "12'"), G('h2', 'Cunha', "30'")])];
test('jogo silenciado não gera aviso nem aparece no do outro', () => {
  const js = dois(), { novos } = compara(E0, js), ms = monta(novos, js, ['1']); assert.equal(ms.length, 1); assert.ok(!/Chelsea|Coventry|Pedro/.test(JSON.stringify(ms))); assert.equal(ms[0].titulo, 'Man United [2] - 0 Nottingham');
});
test('gols em 2 jogos na mesma volta: 1 aviso por jogo, cada um com sua tag', () => {
  const js = dois(), ms = monta(compara(E0, js).novos, js); assert.deepEqual(ms.map(m => m.tag), ['jogo-1', 'jogo-2']); assert.equal(ms[1].texto, "Cunha 30'");
});
test('2 gols do mesmo jogo na mesma volta: 1 aviso com os 2, o mais novo em cima', () => {
  const js = [cov(1, 1, [G('h1', 'Wright', "20'"), G('a1', 'J. Pedro', "23'")])], ms = monta(compara(E0, js).novos, js); assert.equal(ms.length, 1); assert.equal(ms[0].titulo, 'Coventry [1] - [1] Chelsea'); assert.equal(ms[0].texto, "J. Pedro 23'\nWright 20'");
});
test('sem autor ainda: espera 1 volta e depois avisa', () => {
  const js = [cov(0, 1)], a = compara(E0, js); assert.equal(a.novos.length, 0); const b = compara(a.estado, js); assert.equal(b.novos.length, 1); assert.equal(monta(b.novos, js)[0].texto, 'Gol: Chelsea'); assert.equal(compara(b.estado, js).novos.length, 0);
});
test('gol anulado só corrige o placar, sem som, e o gol seguinte avisa', () => {
  const js = [cov(0, 0)], a = compara({ 1: { gh: 0, ga: 1, s: 'in' } }, js); const [m] = monta(a.novos, js); assert.deepEqual([m.titulo, m.texto, m.mudo, m.tag], ['Coventry 0 - 0 Chelsea', 'Gol anulado: Chelsea', true, 'jogo-1']); assert.equal(monta(a.novos, js, ['1']).length, 0);
  const d = [cov(0, 1, [G('a1', 'Palmer', "40'")])]; assert.equal(monta(compara(a.estado, d).novos, d)[0].titulo, 'Coventry 0 - [1] Chelsea'); assert.ok(!('mudo' in monta(compara(a.estado, d).novos, d)[0]));
});
test('ritmo: 15 s ao vivo, na hora do jogo, ou 3 h', () => {
  const t = 1e12, p = d => ({ ...cov(0, 0), s: 'pre', d }); assert.equal(proxima([cov(0, 0)], t), t + 15e3); assert.equal(proxima([p(t + 36e5)], t), t + 36e5 - 6e4); assert.equal(proxima([], t), t + 108e5); assert.equal(proxima([p(t - 6e4)], t), t + 15e3);
});
test('gol no último lance sem autor e jogo suspenso não esperam 3 h', () => {
  const t = 1e12, js = [{ ...cov(0, 1), s: 'post', d: t - 72e5 }], a = compara(E0, js); assert.equal(proxima(js, t, a.estado), t + 15e3); assert.equal(compara(a.estado, js).novos.length, 1);
  assert.equal(proxima([{ ...cov(0, 1), s: 'pausa', d: t - 36e5 }], t), t + 6e4);
});
test('cifra bate com o exemplo oficial da RFC 8291', async () => {
  const pub = 'BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8', r = de64(pub), jwk = { kty: 'EC', crv: 'P-256', x: em64(r.slice(1, 33)), y: em64(r.slice(33)) }, A = { name: 'ECDH', namedCurve: 'P-256' };
  const par = { publicKey: await crypto.subtle.importKey('jwk', jwk, A, true, []), privateKey: await crypto.subtle.importKey('jwk', { ...jwk, d: 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw' }, A, true, ['deriveBits']) };
  const c = await cifra('When I grow up, I want to be a watermelon', 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', 'BTBZMqHH6r4Tts7J_aSIgg', { par, sal: de64('DGv6ra1nlYgDCS1FRnbzlw') });
  assert.equal(em64(c), 'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN');
});
test('assinatura confere e só aceita serviço de aviso conhecido', async () => {
  const k = await novaChave(), s = await assina('https://web.push.apple.com/x', k, 'https://a.workers.dev'), jwt = s.match(/t=([^,]+)/)[1], [a, b, c] = jwt.split('.');
  const pk = await crypto.subtle.importKey('raw', de64(k.publica), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']); assert.ok(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, pk, de64(c), new TextEncoder().encode(`${a}.${b}`)));
  const keys = { p256dh: k.publica, auth: 'BTBZMqHH6r4Tts7J_aSIgg' }; for (const [e, v] of [['https://fcm.googleapis.com/fcm/send/x', true], ['https://web.push.apple.com/x', true], ['https://evil.com/x', false], ['https://fcm.googleapis.com.evil.com/x', false], ['http://127.0.0.1/', false]]) assert.equal(valida({ endpoint: e, keys }), v, e);
});
test('2 gols seguidos no mesmo jogo: o 2º aviso traz só o último lance, e nenhum se perde sem sinal', async () => {
  const T = G('h1', 'Y. Tielemans', "47'"), R = G('h1', 'M. Rashford', "51'"), man2 = (n, g) => [J('1', 'Man United', 'Nottingham', n, 0, g)];
  const a = compara({ 1: { gh: 0, ga: 0, s: 'in' } }, man2(1, [T])), b = compara(a.estado, man2(2, [T, R])), [m1] = monta(a.novos, man2(1, [T])), [m2] = monta(b.novos, man2(2, [T, R]));
  assert.equal(m1.titulo, 'Man United [1] - 0 Nottingham'); assert.equal(m2.titulo, 'Man United [2] - 0 Nottingham'); assert.equal(m2.texto, "M. Rashford 51'"); assert.equal(m1.tag, m2.tag);
  const k = await novaChave(), sub = { endpoint: 'https://fcm.googleapis.com/fcm/send/x', keys: { p256dh: k.publica, auth: 'BTBZMqHH6r4Tts7J_aSIgg' } }, real = globalThis.fetch, vistos = [];
  globalThis.fetch = async (_, o) => { vistos.push(o.headers); return new Response(null, { status: 201 }); };
  try { await envia(sub, m2, k, 'https://a.pages.dev'); } finally { globalThis.fetch = real; }
  assert.equal(vistos.length, 1); assert.ok(!('topic' in vistos[0]));
});
const che = (s, x = {}) => ({ ...J('9', 'Coventry', 'Chelsea', 0, 2, [G('363', 'J. Pedro', "31'"), G('363', 'Palmer', "80'")], s), a: { id: '363', n: 'Chelsea' }, ok: s === 'post', pen: '', ...x });
test('fim de jogo: placar sem colchete e "Fim de jogo", na mesma notificação da escalação', () => {
  const E = { 9: { gh: 0, ga: 2, s: 'in' }, 2: { gh: 1, ga: 0, s: 'in' } }, js = [che('post'), man], a = compara(E, js), ms = monta(a.novos, js);
  assert.deepEqual(ms, [{ titulo: 'Coventry 0 - 2 Chelsea', texto: 'Fim de jogo', tag: 'jogo-9', ids: ['9'], url: '/#/jogo/9' }]); assert.equal(montaEscala({ f: '', t: 'x', b: '' }, { id: '9', h: { sg: 'COV' }, a: { sg: 'CHE' } }).tag, 'jogo-9');
  assert.equal(monta(a.novos, [che('post', { pen: '3-4' })])[0].texto, 'Fim de jogo (pênaltis 3-4)'); assert.deepEqual(monta(compara({ 9: { gh: 0, ga: 1, s: 'in' } }, js).novos, js).map(m => [m.titulo, m.texto]), [['Coventry 0 - [2] Chelsea', "Fim de jogo\nPalmer 80'"]]);
  assert.equal(compara(a.estado, js).novos.length, 0); assert.equal(monta(a.novos, js, ['9']).length, 0);
  assert.equal(compara(E, [che('post', { ok: false })]).novos.length, 0);
});
test('gol no último lance sem autor: o fim não se perde', () => {
  const js = [che('post', { gols: [] })], a = compara({ 9: { gh: 0, ga: 1, s: 'in' } }, js); assert.equal(a.novos.length, 0); assert.deepEqual(compara(a.estado, js).novos.map(x => x.tipo), ['fim', 'gol']);
});
test('escalação: espera os 11, respeita silenciado e acorda 80 min antes', () => {
  const P = (n, s, p) => ({ starter: s, position: { abbreviation: p }, athlete: { shortName: `X. ${n}`, displayName: n } }), pos = ['G', 'LB', 'CD-L', 'CD-R', 'RB', 'DM', 'DM', 'AM-L', 'AM', 'AM-R', 'F'], r = [...pos.map((p, i) => P('T' + i, true, p)), P('Palmer', false, 'SUB')];
  assert.equal(leEscala({}), null); assert.equal(leEscala({ rosters: [{ team: { id: '363' }, roster: r.slice(3) }] }), null);
  const e = leEscala({ rosters: [{ team: { id: '388' }, roster: [] }, { team: { id: '363' }, formation: '4-2-3-1', roster: r }] }), j = che('pre', { d: Date.UTC(2026, 11, 27, 14), h: { id: '388', n: 'Coventry', sg: 'COV' }, a: { id: '363', n: 'Chelsea', sg: 'CHE' } }), m = montaEscala(e, j);
  assert.equal(m.titulo, 'COV x CHE (4-2-3-1)'); assert.equal(m.texto, 'T0\nT1, T2, T3, T4\nT5, T6\nT7, T8, T9\nT10\nBanco: Palmer'); assert.equal(montaEscala(e, j, ['9']), null);
  const M = 6e4; assert.equal(proxima([j], j.d - 100 * M), j.d - 80 * M); assert.equal(proxima([j], j.d - 70 * M), j.d - 69 * M); assert.equal(proxima([j], j.d - 70 * M, {}, ['363'], ['9:363']), j.d - M);
});
// 3 times: cada aparelho com o seu, e só com o que pediu.
const L3 = { ...J('30', 'Capivariano', 'Palmeiras', 0, 1, [G('2029', 'V. Roque', "8'")]), l: 'bra.camp.paulista', h: { id: '17635', n: 'Capivariano' }, a: { id: '2029', n: 'Palmeiras' } };
const outro = { ...J('31', 'Santos', 'Guarani', 1, 0, [G('h31', 'Neymar', "5'")]), l: 'bra.camp.paulista' }, br = { ...J('32', 'Flamengo', 'Bahia', 1, 0, [G('h32', 'Pedro', "9'")]), l: 'bra.1' }, ingl = { ...man, l: 'eng.1', gh: 2, gols: [...man.gols, G('h2', 'Cunha', "30'")] };
const zero = { 30: { gh: 0, ga: 0, s: 'in' }, 31: { gh: 0, ga: 0, s: 'in' }, 32: { gh: 0, ga: 0, s: 'in' }, 2: { gh: 1, ga: 0, s: 'in' } };
const chega = a => { const js = [L3, outro, br, ingl]; return monta(filtra(compara(zero, js).novos, js, a), js, a.mudos).map(m => m.ids[0]); };
test('campeonato inteiro: só os campeonatos do time escolhido', () => {
  assert.deepEqual(chega({ time: 'pal', modo: 'todos' }), ['30', '31', '32']); assert.deepEqual(chega({ time: 'cap', modo: 'todos' }), ['30', '31']); assert.deepEqual(chega({ time: 'che', modo: 'todos' }), ['2']);
});
test('só o time: nada dos outros jogos, e silenciado continua valendo', () => {
  assert.deepEqual(chega({ time: 'pal', modo: 'time' }), ['30']); assert.deepEqual(chega({ time: 'che', modo: 'time' }), []); assert.deepEqual(chega({ time: 'pal', modo: 'time', mudos: ['30'] }), []);
});
test('aparelho inscrito antes das opções: segue no Chelsea com a Premier League inteira', () => {
  assert.deepEqual(chega({ mudos: [] }), ['2']); assert.deepEqual(times([{}, { time: 'pal' }, { time: 'pal' }]).map(t => t.id), ['363', '2029']);
});
test('fim de jogo: em toda partida do campeonato inteiro, e só do time pra quem pediu só ele', () => {
  const fim = (j, id) => { const js = [{ ...j, s: 'post', ok: true }], { novos } = compara({ [id]: { gh: j.gh, ga: j.ga, s: 'in' } }, js); return a => filtra(novos, js, a).length; };
  const v = fim(L3, 30), o = fim(ingl, 2);
  assert.deepEqual([v({ time: 'pal', modo: 'time' }), v({ time: 'pal', modo: 'todos' }), v({ time: 'cap', modo: 'todos' }), v({ time: 'che', modo: 'todos' })], [1, 1, 1, 0]);
  assert.deepEqual([o({ time: 'che', modo: 'todos' }), o({ time: 'che', modo: 'time' }), o({}), o({ time: 'pal', modo: 'todos' })], [1, 0, 1, 0]);
});
test('jogo entre 2 times seguidos: espera a escalação de cada um', () => {
  const M = 6e4, d = Date.UTC(2027, 0, 9, 23, 30), j = { ...L3, s: 'pre', d }, ids = ['2029', '17635']; assert.equal(proxima([j], d - 70 * M, {}, ids, ['30:2029']), d - 69 * M); assert.equal(proxima([j], d - 70 * M, {}, ids, ['30:2029', '30:17635']), d - M);
});
test('fim de jogo sai 1 vez só: espera a fonte confirmar e não repete se ela reabrir o jogo', () => {
  const e = (state, completed) => ler({ events: [{ id: '5', date: '2027-01-02T15:00Z', competitions: [{ status: { type: { state, name: '', completed } }, competitors: ['home', 'away'].map(homeAway => ({ homeAway, score: '0', team: { id: homeAway, shortDisplayName: homeAway } })) }] }] }, 'eng.1');
  let est = {}; const passa = js => { const r = compara(est, js); est = r.estado; return r.novos.map(x => x.tipo); };
  assert.deepEqual([passa(e('in', false)), passa(e('post', false)), passa(e('post', true)), passa(e('in', false)), passa(e('post', true))], [[], [], ['fim'], [], []]);
  assert.deepEqual(compara({ 5: { gh: 0, ga: 0, s: 'post' } }, e('post', true)).novos, []); // jogo já encerrado na versão anterior do vigia
});
