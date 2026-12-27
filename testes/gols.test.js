import test from 'node:test'; import assert from 'node:assert/strict';
import { ler, compara, monta, proxima } from '../servidor/gols.js';
import { cifra, de64, em64, valida, assina, novaChave } from '../servidor/push.js';
const J = (id, h, a, gh, ga, gols = [], s = 'in') => ({ id, d: 0, s, h: { id: 'h' + id, n: h }, a: { id: 'a' + id, n: a }, gh, ga, gols });
const G = (t, n, m, x = '') => ({ t, n, m, x });
const E0 = { 1: { gh: 0, ga: 0, s: 'in' }, 2: { gh: 1, ga: 0, s: 'in' } };
const cov = (gh, ga, g) => J('1', 'Coventry', 'Chelsea', gh, ga, g), man = J('2', 'Man United', 'Nottingham', 1, 0, [G('h2', 'Bruno', "12'", 'pên.')]);

test('1 gol: 1 aviso, com os outros jogos embaixo', () => {
  const js = [cov(0, 1, [G('a1', 'J. Pedro', "23'")]), man], { novos } = compara(E0, js), m = monta(novos, js);
  assert.equal(m.titulo, 'Gol: Chelsea. Coventry 0-1 Chelsea');
  assert.equal(m.texto, "J. Pedro 23'\nOutros jogos agora:\nMan United 1-0 Nottingham: Bruno 12' (pên.)"); assert.equal(m.url, '/#/jogo/1');
});
test('nada mudou ou 1ª leitura: sem aviso', () => { const js = [cov(0, 0), man]; assert.equal(compara(E0, js).novos.length, 0); assert.equal(compara({}, [cov(2, 1)]).novos.length, 0); });
test('jogo silenciado não aparece nem como gol nem na lista', () => {
  const js = [cov(0, 1, [G('a1', 'J. Pedro', "23'")]), J('2', 'Man United', 'Nottingham', 2, 0, [G('h2', 'Bruno', "12'"), G('h2', 'Cunha', "30'")])], { novos } = compara(E0, js);
  assert.equal(monta([novos[0]], js, ['1']), null); const m = monta(novos, js, ['1']); assert.ok(!/Chelsea|Coventry|Pedro/.test(m.titulo + m.texto)); assert.match(m.titulo, /Man United 2-0/);
});
test('2 gols na mesma volta viram 1 aviso', () => {
  const js = [cov(0, 1, [G('a1', 'J. Pedro', "23'")]), J('2', 'Man United', 'Nottingham', 2, 0, [G('h2', 'Bruno', "12'"), G('h2', 'Cunha', "30'")])], m = monta(compara(E0, js).novos, js);
  assert.equal(m.titulo, 'Gol: Chelsea. Gol: Man United'); assert.equal(m.texto.split('\n').length, 2);
});
test('sem autor ainda: espera 1 volta e depois avisa', () => {
  const js = [cov(0, 1)], a = compara(E0, js); assert.equal(a.novos.length, 0); const b = compara(a.estado, js); assert.equal(b.novos.length, 1); assert.equal(monta(b.novos, js).texto, ''); assert.equal(compara(b.estado, js).novos.length, 0);
});
test('gol anulado', () => { const js = [cov(0, 0)]; assert.equal(monta(compara({ 1: { gh: 0, ga: 1, s: 'in' } }, js).novos, js).titulo, 'Gol anulado, Chelsea. Coventry 0-0 Chelsea'); });
test('ritmo: 15 s ao vivo, na hora do jogo, ou 3 h', () => {
  const t = 1e12, p = d => ({ ...cov(0, 0), s: 'pre', d }); assert.equal(proxima([cov(0, 0)], t), t + 15e3); assert.equal(proxima([p(t + 36e5)], t), t + 36e5 - 6e4); assert.equal(proxima([], t), t + 108e5); assert.equal(proxima([p(t - 6e4)], t), t + 15e3);
});
test('gol no último lance sem autor e jogo suspenso não esperam 3 h', () => {
  const t = 1e12, js = [{ ...cov(0, 1), s: 'post', d: t - 72e5 }], a = compara(E0, js); assert.equal(proxima(js, t, a.estado), t + 15e3); assert.equal(compara(a.estado, js).novos.length, 1);
  assert.equal(proxima([{ ...cov(0, 1), s: 'pausa', d: t - 36e5 }], t), t + 6e4);
});
test('aviso leva os jogos citados, pro celular conferir', () => { const js = [cov(0, 1, [G('a1', 'J. Pedro', "23'")]), man]; assert.deepEqual(monta(compara(E0, js).novos, js).ids, ['1', '2']); });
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
