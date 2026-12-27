// Junta os números de todos os jogadores da temporada num arquivo só, pro celular não fazer centenas de pedidos.
// Só trabalha quando alguém abre a tela e o que está guardado passou de 3 h. Busca em lotes, pra caber no plano grátis.
import { DurableObject } from 'cloudflare:workers';
import { NOMES } from '../app/nomes.js';

const VALE = 3 * 3600e3, LOTE = 20;
const pega = async u => { const r = await fetch(u, { signal: AbortSignal.timeout(15000), headers: { 'user-agent': 'camisa-12/1.0' } }); if (!r.ok) throw new Error(`fonte ${r.status} ${new URL(u).hostname}`); return r.json(); };
const cod = (ref, t) => ref?.$ref?.match(new RegExp(`/${t}/(\\d+)`))?.[1];
const ano = () => { const d = new Date(); return d.getUTCMonth() >= 6 ? d.getUTCFullYear() : d.getUTCFullYear() - 1; };
const base = a => `https://sports.core.api.espn.com/v2/sports/soccer/leagues/eng.1/seasons/${a}`;

export class Numeros extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.kv = ctx.storage; }
  async le() {
    const d = await this.kv.get('pronto'), falha = Date.now() - (await this.kv.get('falha') || 0) < 600e3; // depois de uma recusa, espera 10 min
    if (falha) return d || { em: 0, js: null, falha: true };
    if ((!d || Date.now() - d.em > VALE) && (await this.kv.getAlarm()) == null) await this.kv.setAlarm(Date.now() + 50);
    return d || { em: 0, js: null };
  }
  async alarm() {
    let f = await this.kv.get('fila');
    try {
      if (!f) f = { ano: ano(), i: 0, erros: 0, js: [], xs: await this.lista(ano()) };
      else { f.js.push(...(await Promise.all(f.xs.slice(f.i, f.i + LOTE).map(x => this.ficha(x, f.ano)))).filter(Boolean)); f.i += LOTE; }
      if (f.i >= f.xs.length) { await this.kv.put('pronto', { em: Date.now(), js: f.js }); await this.kv.delete('fila'); return; }
      await this.kv.put('fila', f); await this.kv.setAlarm(Date.now() + 500);
    } catch (e) {
      console.error('numeros', e.message); if (!f) return void await this.kv.put('falha', Date.now());
      if (++f.erros > 5) { await this.kv.put('falha', Date.now()); return void await this.kv.delete('fila'); }
      await this.kv.put('fila', f); await this.kv.setAlarm(Date.now() + 20e3);
    }
  }
  // Quem jogou, com time, nome e posição.
  async lista(a) {
    const [ls, ...el] = await Promise.all([pega(`${base(a)}/types/1/leaders?limit=400`), ...Object.keys(NOMES).map(t => pega(`https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/teams/${t}/roster`))]);
    const quem = {}; for (const r of el) for (const p of r.athletes || []) quem[p.id] = { n: p.displayName, p: p.position?.abbreviation || '' };
    const xs = {}; for (const c of ls.categories) for (const l of c.leaders) { const i = cod(l.athlete, 'athletes'); if (i) xs[i] ||= { i, t: cod(l.team, 'teams'), ...quem[i] }; }
    if (!Object.keys(xs).length) throw new Error('sem jogadores'); return Object.values(xs);
  }
  async ficha(x, a) {
    const [f, q] = await Promise.all([pega(`${base(a)}/types/1/athletes/${x.i}/statistics`), x.n ? null : pega(`${base(a)}/athletes/${x.i}`)]);
    const s = {}; for (const c of f.splits.categories) for (const y of c.stats) s[y.name] = y.value || 0;
    return { i: x.i, n: x.n || q.displayName, t: x.t, p: x.p || q?.position?.abbreviation || '', min: s.minutes, j: s.appearances, g: s.totalGoals, a: s.goalAssists, cp: s.bigChanceMissed, de: s.effectiveTackles, dt: s.totalTackles, it: s.interceptions, dg: s.duelsWon, du: s.duels };
  }
}
