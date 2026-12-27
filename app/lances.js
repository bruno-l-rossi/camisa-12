// Lances da partida em ordem, com os gols anulados. Os do VAR vêm da narração da ESPN; os do árbitro, da linha do tempo oficial da Premier League.
const MIN = 60e3, hora = x => Date.parse(x.wallclock);

// VAR: a ESPN só conta na narração, sem o código do time nem do jogador; aqui eles são achados pelo nome.
function doVar(d, times) {
  const vis = new Set(), out = [];
  for (const { play: p } of d.commentary || []) {
    if (p?.type?.type !== 'deleted-after-review' || !/goal/i.test(p.text || '') || vis.has(p.id)) continue; vis.add(p.id);
    const nome = p.participants?.[0]?.athlete?.displayName, r = (d.rosters || []).find(x => x.roster?.some(j => j.athlete.displayName === nome) && (!p.team || x.team.displayName === p.team.displayName));
    const team = times.find(t => t.displayName === p.team?.displayName) || r?.team; if (!team) continue;
    const id = r?.roster.find(j => j.athlete.displayName === nome).athlete.id;
    out.push({ ...p, anulado: 'var', team, participants: nome ? [{ athlete: { id, displayName: nome } }] : [] });
  }
  return out;
}
// Oficial: marca o time e quem causou a anulação, que nem sempre é quem chutou. Por isso o autor fica de fora.
// Sai da conta o gol que o VAR validou, o anulado pelo VAR que a ESPN já trouxe com autor e o mesmo lance registrado 2 vezes.
function daOficial(d, times, linha, ja) {
  const h = e => Date.parse(e.isoTimestampUtc), out = [], an = linha.filter(e => /^(VAR_)?GOAL_DISALLOWED$/.test(e.eventType) && e.time).sort((a, b) => h(a) - h(b));
  for (const e of an) {
    const daVar = e.eventType !== 'GOAL_DISALLOWED';
    if (daVar ? ja.some(k => k.team.id === e.time && Math.abs(hora(k) - h(e)) < 5 * MIN) : linha.some(v => /^VAR_GOAL_/.test(v.eventType) && v.time === e.time && h(v) - h(e) > -5e3 && h(v) - h(e) < 5 * MIN)) continue;
    const ult = out.findLast(x => x.team.id === e.time); if (ult && h(e) - hora(ult) < MIN) { ult.impedido = ''; continue; }
    const team = times.find(t => t.id === e.time), per = +e.periodId, s = e.minutes * 60 + e.seconds, base = { 1: 45, 2: 90 }[per]; if (!team) continue;
    const perto = (d.commentary || []).map(c => c.play).filter(p => p?.type?.type === 'offside' && p.period?.number === per && p.team?.displayName === team.displayName).map(p => [Math.abs(p.clock.value - s), p.participants?.[0]?.athlete?.displayName]).filter(x => x[0] < 75).sort((a, b) => a[0] - b[0])[0];
    out.push({ id: 'pl' + e.isoTimestampUtc, type: { type: 'anulado' }, anulado: daVar ? 'var' : 'arbitro', impedido: !daVar && perto?.[1] || '', team, participants: [], wallclock: e.isoTimestampUtc, clock: { displayValue: e.minutes >= base ? `${base}'+${e.minutes - base + 1}'` : `${e.minutes + 1}'` } });
  }
  return out;
}
export function comAnulados(d, linha = []) {
  const out = (d.keyEvents || []).filter(k => !k.shootout), times = d.header.competitions[0].competitors.map(c => c.team);
  const v = doVar(d, times);
  for (const k of [...v, ...daOficial(d, times, linha || [], v)]) { const i = out.findIndex(x => hora(x) > hora(k)); out.splice(i < 0 ? out.length : i, 0, k); }
  return out;
}
