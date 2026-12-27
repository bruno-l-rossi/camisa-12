# Camisa 12

App de celular pra acompanhar a Premier League, com o Chelsea em destaque. Uso pessoal, sem login e sem anúncio.

## O que tem
- **Início:** jogo do Chelsea, posição na tabela, próximos jogos (liga e copas), a rodada com setas pra anterior e próxima, e os resultados do Chelsea em todas as competições. Todo jogo abre os detalhes.
- **Jogo:** lances, escalação no campo com gols, assistências, cartões e substituições, e estatísticas com mapa de chutes. Antes da partida, mostra comparação e últimos confrontos. A aba Chelsea abre o jogo ao vivo ou o último.
- **Tabela:** geral, em casa e fora, com saldo, gols, aproveitamento, clean sheets e últimos 5 jogos. A aba Gráfico mostra a posição do Chelsea rodada a rodada.
- **Estatísticas:** 11 rankings de jogadores e 11 de times.
- **Aviso de gol:** notificação a cada gol da Premier League e do Chelsea nas copas. Traz o gol em cima e, ao expandir, os outros jogos rolando com placar e autores.
- **Silenciar jogo:** no topo do Início (jogo do Chelsea do dia) ou dentro de qualquer jogo. Silencie antes de a bola rolar: depois, o placar já aparece ao abrir o app. Esconde placar, lances e avisos, e refaz a tabela sem ele até você tocar em "Já assisti".

## Como abrir no computador
Precisa do Node. Na pasta do projeto, em 2 abas do terminal:

    npm install
    npm run dev:avisos
    npm run dev

Depois abra http://localhost:8787. Só abre neste computador.

## Como publicar
São 2 partes, as duas no plano grátis do Cloudflare:

- **Site (Cloudflare Pages):** ligado a este repositório. Todo envio pra `main` publica sozinho.
- **Vigia dos gols (Cloudflare Worker `camisa-12-avisos`):** sem endereço público. Só precisa publicar quando algo em `servidor/` mudar:

      npx wrangler login
      npm run publicar:avisos

Pra montar do zero, publique o vigia primeiro. Depois, no Cloudflare: Workers & Pages, Create, Pages, Connect to Git, escolha o repositório, deixe o build vazio e escreva `app` na pasta de saída.

## Como pôr no celular
1. Abra o link.
   - iPhone (Safari): Compartilhar, Adicionar à Tela de Início. O aviso de gol só funciona pelo ícone, no iOS 16.4 ou mais novo.
   - Android (Chrome): menu de 3 pontos, Instalar e criar atalho, Instalar. Em versões antigas: Adicionar à tela inicial.
2. No Início, toque em Ligar no cartão Aviso de gol. Chega um aviso de teste.

O link é público: quem tiver o endereço abre. O serviço aceita até 30 aparelhos, e só entra quem recebe o aviso de teste.

## Por baixo
O app é HTML, CSS e JavaScript puros, e busca os dados direto na ESPN. O aviso de gol é um serviço pequeno no Cloudflare: olha o placar a cada 15 s com bola rolando e dorme até o próximo jogo.

Ele guarda só o endereço de aviso de cada aparelho e os jogos silenciados. A chave que assina os avisos nasce dentro do Cloudflare e não está neste repositório.

| Arquivo | Função |
|---|---|
| `app/app.js` | Telas, navegação e ritmo de atualização |
| `app/dados.js` | Busca, cache e contas |
| `app/avisos.js`, `app/sw.js` | Ligar o aviso e mostrar a notificação |
| `app/nomes.js` | Nomes curtos dos times |
| `servidor/` | Vigia dos gols e envio dos avisos |
| `functions/api/` | Liga o site ao vigia |
| `testes/` | Testes do aviso: `npm run teste` |
| `app/rodadas.js` | Rodada oficial dos 380 jogos de 2026-27 |
| `DESIGN.md` | Identidade visual |
| `mockups.html` | As 3 opções de visual do começo |

Atualiza a cada 15 s com bola rolando e a cada 60 s fora disso. Isso vale com o app aberto; o aviso de gol funciona com ele fechado.

Sem sinal, o app abre com a última versão e os últimos dados que baixou.

## Limites
- A ESPN não oferece essa fonte oficialmente. Ela pode mudar ou sair do ar sem aviso.
- Não tem nota de jogador: a do SofaScore é cálculo próprio deles.
- Clean sheet de goleiro vem da ficha de cada um. Quando a fonte não credita um jogo a ninguém, a soma dos goleiros fica menor que a do time.
- `rodadas.js` vale pra 2026-27. Na temporada seguinte o app numera pela ordem dos jogos, e jogo adiado pode cair na rodada errada até o arquivo ser refeito. Fonte: openfootball/football.json.
- `nomes.js` tem os nomes curtos dos 20 times desta temporada. Os que subirem aparecem com o nome da ESPN.
- No iPhone, cada gol vira um aviso novo na lista: o sistema ainda não troca o anterior. No Android, o novo substitui o antigo.
- O botão de expandir é do sistema. No Android é a setinha; no iPhone, segure o aviso.
- O aviso depende de a fonte publicar o gol, então chega alguns segundos depois do lance.
- Silenciar vale pro aparelho em que você tocou. Avisos de outros apps continuam chegando.
- Se você silenciar sem sinal, um gol daquele jogo ainda pode gerar um aviso neutro, sem placar.
