// Nome curto dos times da temporada 2026-27. Usado no app e no aviso de gol.
export const NOMES = { 359:'Arsenal',382:'Man City',331:'Brighton',364:'Liverpool',362:'Aston Villa',357:'Leeds',337:'Brentford',306:'Hull City',361:'Newcastle',363:'Chelsea',367:'Tottenham',349:'Bournemouth',393:'Nottingham',368:'Everton',366:'Sunderland',388:'Coventry',370:'Fulham',373:'Ipswich',384:'Crystal Palace',360:'Man United' };
export const nome = t => NOMES[t.id] || t.shortDisplayName || t.displayName || '';
