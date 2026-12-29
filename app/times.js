// Os times que o app acompanha. O vigia dos avisos lê este mesmo arquivo.
// `ligas`: campeonatos inteiros, na ordem em que aparecem. `completo`: tem tabela e estatísticas no app.
export const TIMES = {
  che: { id: '363', n: 'Chelsea', sub: 'Premier League', camp: 'da Premier League', ligas: ['eng.1'], completo: true },
  pal: { id: '2029', n: 'Palmeiras', sub: 'Paulista, Brasileirão e copas', camp: 'do Paulista e do Brasileirão', ligas: ['bra.camp.paulista', 'bra.1'] },
  cap: { id: '17635', n: 'Capivariano', sub: 'Paulista e Copa do Brasil', camp: 'do Paulista', ligas: ['bra.camp.paulista'] },
};
export const LIGAS = { 'eng.1': 'Premier League', 'bra.camp.paulista': 'Paulista', 'bra.1': 'Brasileirão' };
const daEspn = n => `https://a.espncdn.com/combiner/i?img=/i/leaguelogos/soccer/500/${n}.png&h=240&w=240`;
// O do Paulistão muda todo ano: troque o arquivo e o nome aqui.
export const LOGOS = { 'eng.1': daEspn(23), 'bra.1': daEspn(85), 'bra.camp.paulista': 'logos/paulistao-2027.png' };
