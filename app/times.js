// Os times que o app acompanha. O vigia dos avisos lê este mesmo arquivo.
// `ligas`: campeonatos inteiros, na ordem em que aparecem. `copas`: também na Tabela e nas Estatísticas. `completo`: tem tabela e estatísticas no app.
export const TIMES = {
  che: { id: '363', n: 'Chelsea', sub: 'Premier League, FA Cup e Copa da Liga', ligas: ['eng.1'], copas: ['eng.fa', 'eng.league_cup'], completo: true },
  pal: { id: '2029', n: 'Palmeiras', sub: 'Paulista, Brasileirão e copas', ligas: ['bra.camp.paulista', 'bra.1'], copas: ['conmebol.libertadores', 'bra.copa_do_brazil'] },
  cap: { id: '17635', n: 'Capivariano', sub: 'Paulista e Copa do Brasil', ligas: ['bra.camp.paulista'], copas: ['bra.copa_do_brazil'] },
};
export const LIGAS = { 'eng.1': 'Premier League', 'bra.camp.paulista': 'Paulista', 'bra.1': 'Brasileirão', 'conmebol.libertadores': 'Libertadores', 'bra.copa_do_brazil': 'Copa do Brasil', 'eng.fa': 'FA Cup', 'eng.league_cup': 'Copa da Liga' };
// Avisos: cada time tem 1 nível por campeonato. 'todos' são os gols e o fim de todos os jogos, mais a escalação do time; 'time' é só o jogo dele; 'nada' é nenhum.
// 'outros' vale pro torneio fora da lista, como Recopa, Supercopa e amistoso, e só aceita 'time' ou 'nada'. Não aparece na tela: `completa` liga junto com o time.
export const torneios = k => [...TIMES[k].ligas, ...TIMES[k].copas];
export const campos = k => [...torneios(k), 'outros'];
export const completa = (k, v) => ({ ...v, outros: torneios(k).some(l => (v?.[l] || 'nada') !== 'nada') ? 'time' : 'nada' });
export const padrao = (k, modo) => Object.fromEntries(campos(k).map(l => [l, modo === 'todos' && !TIMES[k].ligas.includes(l) ? 'time' : modo]));
export const nivel = (v, l) => v?.[l] || v?.outros || 'nada';
export const ligado = v => !!v && Object.values(v).some(x => x !== 'nada');
// Só o que é conhecido passa, e só os times com algum aviso.
export const limpa = q => Object.fromEntries(Object.keys(TIMES).filter(k => q && Object.hasOwn(q, k) && q[k] && typeof q[k] === 'object').map(k => [k, Object.fromEntries(campos(k).map(l => [l, (l === 'outros' ? ['time'] : ['time', 'todos']).includes(q[k][l]) ? q[k][l] : 'nada']))]).filter(([, v]) => ligado(v)));
