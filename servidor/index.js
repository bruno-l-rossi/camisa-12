// Vigia dos gols e envio dos avisos. O site (pasta app) chega aqui por functions/api.
import { DurableObject } from 'cloudflare:workers';
import { ler, compara, monta, montaFim, montaEscala, leEscala, esperaEscala, proxima, CHE } from './gols.js';
import { novaChave, valida, envia } from './push.js';
export { Numeros } from './numeros.js';

const FONTE = 'https://site.api.espn.com/apis/site/v2/sports/soccer', LIMITE = 30, TESTE = { titulo: 'Avisos ligados', texto: 'É assim que os avisos vão chegar aqui.', tag: 'teste', url: '/' }, H3 = 3 * 3600e3;
const pega = async (u, base = FONTE) => { const r = await fetch(base + u, { signal: AbortSignal.timeout(10000) }); if (!r.ok) throw new Error(`fonte ${r.status}`); return r.json(); };
const dia = t => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(t).replace(/-/g, ''); // a fonte separa os dias pelo horário de Nova York
const cod = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].slice(0, 16).map(b => b.toString(16).padStart(2, '0')).join('');
const json = (o, status = 200) => Response.json(o, { status, headers: { 'cache-control': 'no-store' } });

export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    const v = env.VIGIA.getByName('unico');
    try {
      if (req.method === 'GET' && u.pathname === '/api/chave') return json({ chave: await v.publica() });
      if (req.method === 'GET' && u.pathname === '/api/jogadores') return json(await env.NUMEROS.getByName('unico').le());
      if (req.method !== 'POST' || !/^application\/json/.test(req.headers.get('content-type') || '')) return json({ erro: 'nao existe' }, 404);
      const t = await req.text(); if (t.length > 8000) return json({ erro: 'grande' }, 413);
      let c; try { c = JSON.parse(t); } catch { return json({ erro: 'formato' }, 400); }
      if (u.pathname === '/api/sair') { await v.sair(String(c?.endpoint || '')); return json({ ok: true }); }
      if (u.pathname === '/api/inscrever') {
        if (!valida(c?.sub)) return json({ erro: 'inscricao' }, 400);
        const mudos = (Array.isArray(c.mudos) ? c.mudos : []).map(String).filter(x => /^\d{1,12}$/.test(x)).slice(-100);
        const e = await v.inscrever({ endpoint: c.sub.endpoint, keys: { p256dh: c.sub.keys.p256dh, auth: c.sub.keys.auth } }, mudos, c.novo === true, u.origin);
        return e ? json({ erro: e }, 409) : json({ ok: true });
      }
      return json({ erro: 'nao existe' }, 404);
    } catch (e) { console.error('api', e); return json({ erro: 'falha' }, 500); }
  },
  // Rede de segurança: se o despertador interno sumir, religa em até 1 hora.
  async scheduled(_, env) { await env.VIGIA.getByName('unico').garante(); },
};

export class Vigia extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.kv = ctx.storage; }
  // A chave nasce aqui dentro na 1ª vez e nunca sai do Cloudflare.
  async chave() { let c = await this.kv.get('chave'); if (!c) await this.ctx.blockConcurrencyWhile(async () => { c = await this.kv.get('chave'); if (!c) { c = await novaChave(); await this.kv.put('chave', c); } }); return c; }
  async publica() { return (await this.chave()).publica; }
  async aparelhos() { return this.kv.list({ prefix: 'ap:' }); }

  async inscrever(sub, mudos, novo, origem) {
    const k = 'ap:' + await cod(sub.endpoint), tem = await this.kv.get(k);
    if (!tem && (await this.aparelhos()).size >= LIMITE) return 'cheio';
    await this.kv.put('origem', origem);
    // Aparelho novo só entra se o aviso de teste for aceito. Assim, endereço falso não ocupa vaga.
    // O serviço de avisos pode levar alguns segundos pra reconhecer um registro novo, por isso insiste.
    if (!tem) { let s; for (const ms of [0, 1500, 3000, 5000]) { await new Promise(r => setTimeout(r, ms)); s = await this.manda(k, sub, TESTE); if (s !== 404 && s !== 410) break; } if (!(s >= 200 && s < 300)) return 'recusado'; await this.kv.put(k, { sub, mudos, teste: Date.now() }); await this.garante(); return ''; }
    await this.kv.put(k, { ...tem, sub, mudos });
    if (novo && !(Date.now() - (tem.teste || 0) < 60e3)) { await this.kv.put(k, { sub, mudos, teste: Date.now() }); await this.manda(k, sub, TESTE); }
    await this.garante(); return '';
  }
  async sair(endpoint) { await this.kv.delete('ap:' + await cod(endpoint)); if (!(await this.aparelhos()).size) await this.kv.deleteAlarm(); }
  async garante() { const a = await this.kv.getAlarm(); if ((a == null || a < Date.now() - 60e3) && (await this.aparelhos()).size) await this.kv.setAlarm(Date.now() + 1000); }

  async manda(k, sub, aviso) {
    try {
      const s = await envia(sub, aviso, await this.chave(), await this.kv.get('origem'));
      if (s === 404 || s === 410) { console.log('aviso', s); await this.kv.delete(k); } // aparelho desligou o aviso
      else if (s >= 300) console.error('aviso recusado', new URL(sub.endpoint).hostname, s);
      return s;
    } catch (e) { console.error('aviso falhou', e.message); }
  }
  // Jogos do dia na liga e, se houver, o do Chelsea em copa.
  async jogos(agora) {
    let copa = await this.kv.get('copa');
    const rolando = copa?.liga && agora > copa.d - 36e5 && agora < copa.d + 5 * 3600e3; // não troca de jogo no meio: a agenda da fonte só lista os que não começaram
    if (!rolando && (!copa || agora - copa.em > H3)) {
      try {
        const p = await pega(`/all/teams/${CHE}/schedule?fixture=true`, this.env.FONTE), x = (p.events || []).find(e => e.league?.slug !== 'eng.1' && Math.abs(Date.parse(e.date) - agora) < 12 * 3600e3);
        copa = { em: agora, liga: x && /^[a-z0-9._-]+$/.test(x.league.slug) ? x.league.slug : null, d: x ? Date.parse(x.date) : 0 }; await this.kv.put('copa', copa);
      } catch (e) { console.error('agenda', e.message); }
    }
    const r = ler(await pega(`/eng.1/scoreboard?dates=${dia(agora)}`, this.env.FONTE));
    if (copa?.liga) try { r.push(...ler(await pega(`/${copa.liga}/scoreboard?dates=${dia(copa.d)}`, this.env.FONTE), CHE)); } catch (e) { console.error('copa', e.message); }
    return r;
  }
  // Olha a ficha do jogo do Chelsea 1 vez por minuto até os 11 saírem. Falha aqui não atrapalha o aviso de gol.
  async escala(jogos, agora) {
    const j = esperaEscala(jogos, agora), v = await this.kv.get('escala'); if (!j || (v?.id === j.id && (v.feito || agora - v.em < 50e3))) return null;
    try { const e = leEscala(await pega(`/all/summary?event=${j.id}`, this.env.FONTE)); await this.kv.put('escala', { id: j.id, em: agora, feito: !!e }); return e && { e, j }; }
    catch (x) { console.error('escala', x.message); return null; }
  }
  async alarm() {
    const agora = Date.now(); let volta = agora + 15e3;
    try {
      const aps = await this.aparelhos(); if (!aps.size) { volta = null; return; }
      const jogos = await this.jogos(agora), v = await this.kv.get('visto');
      const { novos, estado } = compara(v && agora - v.em < 4 * H3 / 3 && !(v.vivo && agora - v.em > 1800e3) ? v.jogos : {}, jogos);
      const esc = await this.escala(jogos, agora), ve = await this.kv.get('escala');
      volta = proxima(jogos, agora, estado, ve?.feito ? ve.id : ''); await this.kv.put('visto', { em: agora, vivo: jogos.some(j => j.s === 'in'), jogos: estado }); // guarda antes de enviar, pra não repetir aviso
      if (novos.length || esc) await Promise.all([...aps].map(async ([k, a]) => { for (const m of [monta(novos, jogos, a.mudos), montaFim(novos, jogos, a.mudos), esc && montaEscala(esc.e, esc.j, a.mudos)]) if (m) await this.manda(k, a.sub, m); }));
    } catch (e) { console.error('vigia', e.message); const v = await this.kv.get('visto'); volta = agora + (v?.vivo ? 15e3 : 60e3); }
    finally { if (volta) await this.kv.setAlarm(Math.max(volta, Date.now() + 1000)); }
  }
}
