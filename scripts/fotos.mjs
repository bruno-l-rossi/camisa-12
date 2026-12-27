// Refaz app/fotos.js: liga o jogador da ESPN (id) à foto dele no site da Premier League (código).
// Rode na virada da janela de transferências: npm run fotos
import { writeFileSync } from 'node:fs';
import { NOMES } from '../app/nomes.js';
const pega = async u => { const r = await fetch(u); if (!r.ok) throw new Error(`${r.status} ${u}`); return r.json(); };
const limpa = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ø/gi, 'o').replace(/ł/gi, 'l').replace(/ß/g, 'ss').replace(/æ/gi, 'ae').replace(/đ/gi, 'd').replace(/ı/g, 'i').toLowerCase().replace(/[^a-z ]/g, ' ').trim().split(/\s+/);
const pl = await pega('https://fantasy.premierleague.com/api/bootstrap-static/');
const LIGA = { 'Man Utd': 'Man United', "Nott'm Forest": 'Nottingham', Spurs: 'Tottenham', 'Coventry City': 'Coventry', 'Ipswich Town': 'Ipswich' };
const time = Object.fromEntries(pl.teams.map(t => [LIGA[t.name] || t.name, t.code]));
const mapa = {}, falta = [];
await Promise.all(Object.entries(NOMES).map(async ([id, n]) => {
  const cod = time[n]; if (!cod) { console.log('sem time:', n); return; }
  const el = (await pega(`https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/teams/${id}/roster`)).athletes || [];
  const ps = pl.elements.filter(p => p.team_code === cod).map(p => ({ c: p.code, t: new Set(limpa(`${p.first_name} ${p.second_name} ${p.web_name}`)) }));
  for (const a of el) {
    const q = limpa(a.displayName), nota = p => q.filter(x => p.t.has(x)).length, r = ps.map(p => [nota(p), p]).filter(x => x[0]).sort((x, y) => y[0] - x[0]);
    // Aceita nome inteiro, ou 1 parte só quando ninguém mais do time tem essa parte.
    const ok = r[0] && (r[0][0] === q.length || r[0][0] >= 2 || q.at(-1).length > 3 && r[0][1].t.has(q.at(-1))) && r[0][0] > (r[1]?.[0] || 0);
    if (ok) mapa[a.id] = r[0][1].c; else falta.push(`${n}: ${a.displayName}`);
  }
}));
const dup = Object.values(mapa).filter((c, i, v) => v.indexOf(c) !== i); if (dup.length) console.log('código repetido:', dup.map(c => Object.keys(mapa).filter(k => mapa[k] === c)));
// Só entra quem tem a foto no ar.
const base = c => `https://resources.premierleague.com/premierleague25/photos/players/40x40/${c}.png`, sem = [], fila = Object.entries(mapa);
await Promise.all(Array.from({ length: 16 }, async () => { for (let x; (x = fila.pop());) { const r = await fetch(base(x[1]), { method: 'HEAD' }).catch(() => ({})); if (!r.ok) { sem.push(x[0]); delete mapa[x[0]]; } } }));
writeFileSync(new URL('../app/fotos.js', import.meta.url), `// Gerado por scripts/fotos.mjs. Jogador na ESPN: código da foto na Premier League.\nexport const FOTOS = ${JSON.stringify(mapa).replace(/"/g, '')};\n`);
console.log(`com foto: ${Object.keys(mapa).length}, sem foto no ar: ${sem.length}, sem par: ${falta.length}`); console.log(falta.slice(0, 60).join('; '));
