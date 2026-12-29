// Refaz app/rodadas-br.js: a rodada de cada jogo da 1ª fase do Paulista e do Brasileirão.
// A ESPN não manda o número da rodada. Ele sai da ordem dos jogos de cada time, então rode com a tabela recém-divulgada, antes de qualquer adiamento.
// À mão: node scripts/rodadas-br.mjs 2027
import { writeFileSync } from 'node:fs';
const ano = +process.argv[2]; if (!(ano > 2025)) throw new Error('Diga o ano: node scripts/rodadas-br.mjs 2027');
const LIGAS = { 'bra.camp.paulista': [1, 2, 3, 4], 'bra.1': [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] }, out = {};
for (const [l, ms] of Object.entries(LIGAS)) {
  const evs = (await Promise.all(ms.map(async m => { const r = await fetch(`https://site.api.espn.com/apis/site/v2/sports/soccer/${l}/scoreboard?dates=${ano}${String(m).padStart(2, '0')}&limit=200`); if (!r.ok) throw new Error(`fonte ${r.status}`); return (await r.json()).events || []; }))).flat();
  const js = [...new Map(evs.map(e => [e.id, e])).values()].filter(e => e.season.year === ano && !/final|round-of|play/i.test(e.season.slug)).sort((a, b) => a.date < b.date ? -1 : 1), n = {}, r = {}, por = {};
  for (const e of js) { const [h, a] = ['home', 'away'].map(x => e.competitions[0].competitors.find(c => c.homeAway === x).team.id), k = Math.max(n[h] = (n[h] || 0) + 1, n[a] = (n[a] || 0) + 1); if (n[h] !== n[a]) throw new Error(`${l}: rodada torta em ${e.name}, ${e.date}`); r[`${h}-${a}`] = k; por[k] = (por[k] || 0) + 1; }
  if (new Set(Object.values(por)).size !== 1) throw new Error(`${l}: rodada com número diferente de jogos ${JSON.stringify(por)}`);
  console.log(l, js.length, 'jogos,', Object.keys(por).length, 'rodadas'); out[l] = r;
}
writeFileSync(new URL('../app/rodadas-br.js', import.meta.url), `// Rodada de cada jogo da 1ª fase do Paulista e do Brasileirão (mandante-visitante). Refaça com: node scripts/rodadas-br.mjs ANO\nexport const ANO_BR = ${ano};\nexport const RODADAS_BR = ${JSON.stringify(out)};\n`);
