// Depois do sorteio das oitavas da Libertadores: mostra os confrontos com os códigos, pra preencher app/chaves.js na ordem da chave.
// Uso: node scripts/chave.mjs [ano]
const ano = +process.argv[2] || new Date().getFullYear(), r = await fetch(`https://site.api.espn.com/apis/site/v2/sports/soccer/conmebol.libertadores/scoreboard?dates=${ano}&limit=300`);
const vistos = new Set(); for (const e of (await r.json()).events || []) { if (e.season.slug !== 'round-of-16') continue; const t = e.competitions[0].competitors.map(c => c.team), k = t.map(x => x.id).sort().join('-'); if (!vistos.has(k)) { vistos.add(k); console.log(`'${t.map(x => x.id).join('-')}', // ${t.map(x => x.displayName).join(' x ')}`); } }
if (!vistos.size) console.log(`A fonte ainda não tem as oitavas de ${ano}.`);
