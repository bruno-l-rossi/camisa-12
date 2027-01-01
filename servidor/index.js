// Vigia dos gols e envio dos avisos. O site (pasta app) chega aqui por functions/api.
import { DurableObject } from 'cloudflare:workers';
import { ler, compara, filtra, monta, montaEscala, leEscala, esperaEscala, proxima, times, ligas, seus, CHE } from './gols.js';
import { TIMES, limpa, ligado } from '../app/times.js';
import { novaChave, valida, envia } from './push.js';

const FONTE = 'https://site.api.espn.com/apis/site/v2/sports/soccer', LIMITE = 30, LOTE = 32, TESTE = { titulo: 'Avisos ligados', texto: 'É assim que os avisos vão chegar aqui.', tag: 'teste', url: '/' }, H3 = 3 * 3600e3, DENOVO = [20e3, 60e3]; // espera antes da 2ª e da 3ª tentativa de um aviso que falhou
const pega = async (u, base = FONTE) => { const r = await fetch(base + u, { signal: AbortSignal.timeout(10000) }); if (!r.ok) throw new Error(`fonte ${r.status}`); return r.json(); };
const dia = t => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(t).replace(/-/g, ''); // a fonte separa os dias pelo horário de Nova York
const cod = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].slice(0, 16).map(b => b.toString(16).padStart(2, '0')).join('');
// A Apple cancela a inscrição de quem recebe um aviso e não mostra nada, e o gol anulado só aparece se a notificação do jogo ainda estiver na tela.
const apple = sub => /(^|\.)push\.apple\.com$/.test(new URL(sub.endpoint).hostname);
const json = (o, status = 200) => Response.json(o, { status, headers: { 'cache-control': 'no-store' } });

export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    const v = env.VIGIA.getByName('unico');
    try {
      if (req.method === 'GET' && u.pathname === '/api/chave') return json({ chave: await v.publica() });
      if (req.method !== 'POST' || !/^application\/json/.test(req.headers.get('content-type') || '')) return json({ erro: 'nao existe' }, 404);
      const t = await req.text(); if (t.length > 8000) return json({ erro: 'grande' }, 413);
      let c; try { c = JSON.parse(t); } catch { return json({ erro: 'formato' }, 400); }
      if (u.pathname === '/api/sair') { await v.sair(String(c?.endpoint || '')); return json({ ok: true }); }
      if (u.pathname === '/api/inscrever') {
        if (!valida(c?.sub)) return json({ erro: 'inscricao' }, 400);
        const mudos = (Array.isArray(c.mudos) ? c.mudos : []).map(String).filter(x => /^\d{1,12}$/.test(x)).slice(-100);
        // `quer`: nível de cada campeonato, por time. App de antes manda só 1 time e o modo; o mais antigo não manda nada, e fica o que já estava guardado.
        const q = c.quer && typeof c.quer === 'object' ? limpa(c.quer) : null; if (q && !Object.values(q).some(ligado)) return json({ erro: 'vazio' }, 400);
        const quer = q ? { quer: q } : { ...(Object.hasOwn(TIMES, c.time) && { time: c.time }), ...(['time', 'todos'].includes(c.modo) && { modo: c.modo }), ...((c.time || c.modo) && { quer: undefined }) };
        const e = await v.inscrever({ endpoint: c.sub.endpoint, keys: { p256dh: c.sub.keys.p256dh, auth: c.sub.keys.auth } }, mudos, c.novo === true, u.origin, quer);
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

  async inscrever(sub, mudos, novo, origem, quer = {}) {
    const k = 'ap:' + await cod(sub.endpoint), tem = await this.kv.get(k);
    if (!tem && (await this.aparelhos()).size >= LIMITE) return 'cheio';
    await this.kv.put('origem', origem);
    // Aparelho novo só entra se o aviso de teste for aceito. Assim, endereço falso não ocupa vaga.
    // O serviço de avisos pode levar alguns segundos pra reconhecer um registro novo, por isso insiste.
    if (!tem) { let s; for (const ms of [0, 1500, 3000, 5000]) { await new Promise(r => setTimeout(r, ms)); s = await this.manda(k, sub, TESTE); if (s !== 404 && s !== 410) break; } if (!(s >= 200 && s < 300)) return 'recusado'; await this.kv.put(k, { sub, mudos, ...quer, teste: Date.now() }); await this.acorda(); return ''; }
    const a = { ...tem, sub, mudos, ...quer }; await this.kv.put(k, a);
    if (novo && !(Date.now() - (tem.teste || 0) < 60e3)) { await this.kv.put(k, { ...a, teste: Date.now() }); await this.manda(k, sub, TESTE); }
    const olha = x => [...times([x]).map(t => t.id), ...ligas([x])], ja = olha(tem); if (olha(a).some(x => !ja.includes(x))) await this.acorda(); else await this.garante(); return '';
  }
  async sair(endpoint) { await this.kv.delete('ap:' + await cod(endpoint)); if (!(await this.aparelhos()).size) await this.kv.deleteAlarm(); }
  // Time ou campeonato novo na lista pode ter jogo rolando agora: olha já, sem esperar o despertador que estava marcado.
  async acorda() { await this.kv.setAlarm(Date.now() + 1000); }
  async garante() { const a = await this.kv.getAlarm(); if ((a == null || a < Date.now() - 60e3) && (await this.aparelhos()).size) await this.kv.setAlarm(Date.now() + 1000); }

  async manda(k, sub, aviso) {
    try {
      const s = await envia(sub, aviso, await this.chave(), await this.kv.get('origem'));
      if (s === 404 || s === 410) { console.log('aviso', s); await this.kv.delete(k); } // aparelho desligou o aviso
      else if (s >= 300) console.error('aviso recusado', new URL(sub.endpoint).hostname, s);
      else console.log('aviso enviado', s, aviso.titulo);
      return s;
    } catch (e) { console.error('aviso falhou', e.message); }
  }
  // Jogo de copa do time, fora dos campeonatos que já são olhados inteiros. A agenda é conferida a cada 3 h.
  async copa(t, agora) {
    const k = 'copa:' + t.id; let c = await this.kv.get(k);
    const rolando = c?.liga && agora > c.d - 36e5 && agora < c.d + 5 * 3600e3; // não troca de jogo no meio: a agenda da fonte só lista os que não começaram
    if (!rolando && (!c || agora - c.em > H3)) {
      try {
        const p = await pega(`/all/teams/${t.id}/schedule?fixture=true`, this.env.FONTE), x = (p.events || []).find(e => !t.ligas.includes(e.league?.slug) && Math.abs(Date.parse(e.date) - agora) < 12 * 3600e3);
        c = { em: agora, liga: x && /^[a-z0-9._-]+$/.test(x.league.slug) ? x.league.slug : null, d: x ? Date.parse(x.date) : 0 }; await this.kv.put(k, c);
      } catch (e) { console.error('agenda', e.message); }
    }
    return c?.liga ? { ...c, id: t.id } : null;
  }
  // Jogos do dia nos campeonatos seguidos, mais os de copa dos times. `falta` avisa que alguma busca falhou.
  // `abertos`: jogos que ainda não acabaram na volta anterior. Se passou da meia-noite da fonte, o dia deles é olhado também.
  async jogos(ts, ls, agora, abertos = []) {
    const hoje = dia(agora), ontem = [...new Set(abertos.filter(x => ls.includes(x.l) && x.dia !== hoje).map(x => `${x.l} ${x.dia}`))].map(x => x.split(' '));
    const copas = (await Promise.all(ts.map(t => this.copa(t, agora)))).filter(Boolean);
    const r = await Promise.allSettled([...[...ls.map(l => [l, hoje]), ...ontem].map(async ([l, d]) => ler(await pega(`/${l}/scoreboard?dates=${d}`, this.env.FONTE), l)), ...copas.map(async c => ler(await pega(`/${c.liga}/scoreboard?dates=${dia(c.d)}`, this.env.FONTE), c.liga, c.id))]);
    r.filter(x => x.status === 'rejected').forEach(x => console.error('placar', x.reason?.message)); if (r.length && r.every(x => x.status === 'rejected')) throw new Error('sem placar');
    return { jogos: [...new Map(r.flatMap(x => x.value || []).map(j => [j.id, j])).values()], falta: r.some(x => x.status === 'rejected'), extra: ontem.length };
  }
  // A versão antiga guardava a escalação do Chelsea em `escala`. Sem ler de lá, ela sairia 2 vezes no dia da troca.
  async escalado(id) { return await this.kv.get('escala:' + id) || (id === CHE ? this.kv.get('escala') : undefined); }
  // Olha a ficha do jogo de cada time 1 vez por minuto até os 11 saírem. Falha aqui não atrapalha o aviso de gol.
  async escala(t, jogos, agora) {
    const j = esperaEscala(jogos, agora, t.id), k = 'escala:' + t.id, v = await this.escalado(t.id); if (!j || (v?.id === j.id && (v.feito || agora - v.em < 50e3))) return null;
    try { const e = leEscala(await pega(`/all/summary?event=${j.id}`, this.env.FONTE), t.id); await this.kv.put(k, { id: j.id, em: agora, feito: !!e }); return e && { e, j, t: t.id }; }
    catch (x) { console.error('escala', x.message); return null; }
  }
  async alarm() {
    const agora = Date.now(); let volta = agora + 15e3;
    try {
      const aps = await this.aparelhos(); if (!aps.size) { volta = null; return; }
      const ts = times([...aps.values()]), ids = ts.map(t => t.id), v = await this.kv.get('visto'), { jogos, falta, extra } = await this.jogos(ts, ligas([...aps.values()]), agora, v?.abertos);
      const antes = v && agora - v.em < 4 * H3 / 3 && !(v.vivo && agora - v.em > 1800e3) ? v.jogos : {}, { novos, estado } = compara(antes, jogos);
      if (falta) for (const id in antes) estado[id] ||= antes[id]; // campeonato que não respondeu: guarda o placar conhecido, pra não perder gol
      const escs = (await Promise.all(ts.map(t => this.escala(t, jogos, agora)))).filter(Boolean), feitas = (await Promise.all(ids.map(async i => { const e = await this.escalado(i); return e?.feito && `${e.id}:${i}`; }))).filter(Boolean);
      const vivo = jogos.some(j => j.s === 'in') || Object.values(estado).some(e => e.s === 'in');
      volta = proxima(jogos, agora, estado, ids, feitas); if (falta) volta = Math.min(volta, agora + (vivo ? 15e3 : 60e3));
      // `fila`: { k: aparelho, m: aviso, n: vezes que falhou, em: não sair antes desta hora }.
      let fila = await this.kv.get('fila') || [];
      if (novos.length || escs.length) for (const [k, a] of aps) for (const m of [...escs.map(e => { const s = seus(e.j, a); return s.includes(e.t) && montaEscala(e.e, e.j, a.mudos, s.length > 1 ? e.t : ''); }), ...monta(filtra(novos, jogos, a), jogos, a.mudos)]) if (m) {
        fila = fila.filter(x => !(x.n && x.k === k && x.m.tag === m.tag)); // o que ia ser repetido ficou velho: sairia com o placar de antes por cima do novo
        if (!m.mudo || !apple(a.sub)) fila.push({ k, m });
      }
      // O plano grátis aceita 50 chamadas por volta, e as buscas usam até 16. O que passar do lote sai 1 segundo depois.
      const lote = fila.filter(x => !(x.em > agora)).slice(0, LOTE - extra); fila = fila.filter(x => !lote.includes(x)); if (fila.length) volta = Math.min(volta, ...fila.map(x => x.em || agora));
      const abertos = [...jogos.filter(j => !j.ok && j.s !== 'post' && j.d <= agora && agora < j.d + 4 * H3).map(j => ({ id: j.id, l: j.l, dia: dia(j.d) })), ...(falta ? (v?.abertos || []).filter(x => !jogos.some(j => j.id === x.id)) : [])];
      await this.kv.put({ visto: { em: agora, vivo, jogos: estado, abertos }, fila }); // guarda antes de enviar, pra não repetir aviso
      const deu = await Promise.all(lote.map(({ k, m }) => aps.has(k) ? this.manda(k, aps.get(k).sub, m) : 200));
      // Serviço de avisos fora do ar, cheio ou sem resposta: tenta de novo, a não ser que já haja aviso mais novo do mesmo jogo pro mesmo aparelho.
      const outra = lote.filter((x, i) => (!deu[i] || deu[i] === 429 || deu[i] >= 500) && (x.n || 0) < DENOVO.length && ![...lote.slice(i + 1), ...fila].some(y => y.k === x.k && y.m.tag === x.m.tag)).map(({ k, m, n = 0 }) => ({ k, m, n: n + 1, em: Date.now() + DENOVO[n] }));
      if (outra.length) { await this.kv.put('fila', [...fila, ...outra]); volta = Math.min(volta, ...outra.map(x => x.em)); }
    } catch (e) { console.error('vigia', e.message); const v = await this.kv.get('visto'); volta = agora + (v?.vivo ? 15e3 : 60e3); }
    finally { if (volta) { const a = await this.kv.getAlarm(), t = Math.max(volta, Date.now() + 1000); if (a == null || a > t) await this.kv.setAlarm(t); } } // quem entrou no meio já pode ter marcado antes
  }
}
