// Refaz app/rodadas-br.js: a rodada de cada jogo da 1ª fase do Paulista e do Brasileirão.
// Brasileirão: rodada oficial do site da CBF, do ano pedido e do anterior. Se a CBF ainda não publicou o ano inteiro, sai da ordem dos jogos.
// A ESPN não manda o número da rodada. Ela sai da ordem dos jogos de cada time, então rode com a tabela recém-divulgada, antes de qualquer adiamento.
// À mão: node scripts/rodadas-br.mjs 2027
import { writeFileSync } from 'node:fs';
const ano = +process.argv[2]; if (!(ano > 2025)) throw new Error('Diga o ano: node scripts/rodadas-br.mjs 2027');
const out = {}, CBF = 'https://www.cbf.com.br', mm = n => Array.from({ length: n }, (_, i) => String(i + 1).padStart(2, '0'));
const pega = async u => { const r = await fetch(u, { signal: AbortSignal.timeout(40000) }); if (!r.ok) throw new Error(`fonte ${r.status} ${u}`); return r; };
const jogos = async (l, a, ms) => { const evs = (await Promise.all(ms.map(async m => (await (await pega(`https://site.api.espn.com/apis/site/v2/sports/soccer/${l}/scoreboard?dates=${a}${m}&limit=200`)).json()).events || []))).flat();
  return [...new Map(evs.map(e => [e.id, e])).values()].filter(e => e.season.year === a && !/final|round-of|play/i.test(e.season.slug)).sort((x, y) => x.date < y.date ? -1 : 1).map(e => ({ e, t: ['home', 'away'].map(x => e.competitions[0].competitors.find(c => c.homeAway === x).team) })); };
function pelaOrdem(l, js) {
  const n = {}, r = {}, por = {};
  for (const { e, t: [{ id: h }, { id: a }] } of js) { const k = Math.max(n[h] = (n[h] || 0) + 1, n[a] = (n[a] || 0) + 1); if (n[h] !== n[a]) throw new Error(`${l}: rodada torta em ${e.name}, ${e.date}`); r[`${h}-${a}`] = k; por[k] = (por[k] || 0) + 1; }
  if (new Set(Object.values(por)).size !== 1) throw new Error(`${l}: rodada com número diferente de jogos ${JSON.stringify(por)}`);
  return r;
}
// Nome da CBF e da ESPN num formato só. Time novo que não casar para o script com o nome dele.
const APELIDO = { 'athletico paranaense': 'athletico-pr', 'atletico mineiro': 'atletico-mg', 'atletico goianiense': 'atletico-go', 'america mineiro': 'america-mg' };
const liso = s => { const x = s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\b(saf|fc|ec|red bull|da gama)\b/g, '').replace(/\s+/g, ' ').trim(); return APELIDO[x] || x; };
async function pelaCbf(a, js) {
  const id = (await (await pega(`${CBF}/futebol-brasileiro/tabelas/campeonato-brasileiro/serie-a/${a}`)).text()).match(/competitionId\\*":\\*"(\d+)/)?.[1]; if (!id) return null;
  const v = Object.values(await (await pega(`${CBF}/api/cbf/jogos/tabela-detalhada/campeonato/${id}`)).json()).flatMap(f => f.jogos); if (v.length < 380) return null;
  const ids = Object.fromEntries(js.flatMap(j => j.t).map(t => [liso(t.displayName), t.id])), de = n => ids[liso(n)] || (() => { throw new Error(`Time da CBF sem par na ESPN: ${n}`); })();
  const r = Object.fromEntries(v.map(j => [`${de(j.mandante.nome)}-${de(j.visitante.nome)}`, +j.rodada])), falta = js.filter(j => !r[`${j.t[0].id}-${j.t[1].id}`]);
  if (Object.keys(r).length !== 380 || falta.length) throw new Error(`CBF ${a}: ${falta.length} jogos sem rodada`); return r;
}
out[`bra.camp.paulista@${ano}`] = pelaOrdem('Paulista', await jogos('bra.camp.paulista', ano, mm(4)));
for (const a of [ano - 1, ano]) { const js = await jogos('bra.1', a, mm(12)), c = await pelaCbf(a, js); out[`bra.1@${a}`] = c || pelaOrdem('Brasileirão', js); console.log('Brasileirão', a, c ? 'pela CBF' : 'pela ordem dos jogos'); }
for (const [k, r] of Object.entries(out)) console.log(k, Object.keys(r).length, 'jogos,', new Set(Object.values(r)).size, 'rodadas');
writeFileSync(new URL('../app/rodadas-br.js', import.meta.url), `// Rodada de cada jogo da 1ª fase do Paulista e do Brasileirão (mandante-visitante), por campeonato e ano. Refaça com: node scripts/rodadas-br.mjs ANO\nexport const RODADAS_BR = ${JSON.stringify(out)};\n`);
