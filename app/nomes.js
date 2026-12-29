// Nome curto dos 20 times da Premier League de 2026-27. Usado no app e no aviso de gol.
export const NOMES = { 359:'Arsenal',382:'Man City',331:'Brighton',364:'Liverpool',362:'Aston Villa',357:'Leeds',337:'Brentford',306:'Hull City',361:'Newcastle',363:'Chelsea',367:'Tottenham',349:'Bournemouth',393:'Nottingham',368:'Everton',366:'Sunderland',388:'Coventry',370:'Fulham',373:'Ipswich',384:'Crystal Palace',360:'Man United' };
// Os outros times vêm com o nome da fonte, que às vezes manda tudo em maiúsculas. Sigla (LDU, CRB) fica como está.
const calmo = n => n.length > 4 && n === n.toUpperCase() ? n.replace(/\p{L}{3,}/gu, p => p[0] + p.slice(1).toLowerCase()) : n;
export const nome = t => NOMES[t.id] || calmo(t.shortDisplayName || t.displayName || '');
