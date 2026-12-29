// Jogo que fica no topo da tela inicial. Recebe os jogos do time em ordem de data.
// Bola rolando: o placar. Depois: o resultado, até 24 h antes do jogo seguinte ou por 7 dias, o que vier primeiro. Aí entra o próximo.
// Jogo silenciado sai do topo na hora marcada pra começar, sem dar pista de como está ou se acabou.
const H = 36e5;
export function destaque(jogos, mudo, agora = Date.now()) {
  const t = j => Date.parse(j.d), aberto = j => !mudo(j.id);
  const vivo = jogos.find(j => j.s === 'in' && aberto(j)); if (vivo) return vivo;
  // Fonte atrasada: o jogo ainda sem bola rolando segue como próximo por até 3 h.
  const prox = jogos.find(j => j.s === 'pre' && t(j) > agora - (aberto(j) ? 3 * H : 0));
  const ult = jogos.findLast(j => j.ok || (!aberto(j) && t(j) <= agora));
  if (prox && (!ult || !aberto(ult) || t(prox) - agora <= 24 * H || agora - t(ult) > 168 * H)) return prox;
  return jogos.findLast(j => j.ok && aberto(j)) || ult;
}
