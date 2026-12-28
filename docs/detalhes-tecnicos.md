# Detalhes técnicos

[Voltar pro README](../README.md)

## Por baixo
O app é HTML, CSS e JavaScript puros, e busca os dados direto na ESPN. O aviso de gol é um serviço pequeno no Cloudflare: olha o placar a cada 15 s com bola rolando e dorme até o próximo jogo.

Ele guarda só o endereço de aviso de cada aparelho e os jogos silenciados. A chave que assina os avisos nasce dentro do Cloudflare e não está neste repositório.

| Arquivo | Função |
|---|---|
| `app/app.js` | Telas, navegação e ritmo de atualização |
| `app/dados.js` | Busca, cache e contas |
| `app/avisos.js`, `app/sw.js` | Ligar o aviso e mostrar a notificação |
| `app/nomes.js` | Nomes curtos dos times |
| `app/fotos.js` | Liga cada jogador à foto dele. Refaça com `npm run fotos` quando a janela de transferências fechar |
| `icones/` | Desenhos do ícone. O app usa o 2, Costas |
| `app/campo.js` | Monta as linhas da escalação, no app e no aviso |
| `app/destaque.js` | Escolhe o jogo do topo da tela inicial |
| `app/lances.js` | Junta os gols anulados aos lances do jogo |
| `servidor/index.js`, `gols.js`, `push.js` | Vigia dos jogos e envio dos avisos |
| `app/numeros.json` | Chances perdidas, e reserva dos outros rankings. Refeito pela tarefa abaixo, ou à mão com `npm run numeros` |
| `.github/workflows/numeros.yml` | Tarefa na nuvem do GitHub que refaz esse arquivo às 9h e às 23h |
| `functions/api/` | Liga o site ao vigia |
| `testes/` | Testes do aviso, da escalação e do jogo do topo: `npm run teste` |
| `app/rodadas.js` | Rodada oficial dos 380 jogos de 2026-27 |
| [`DESIGN.md`](../DESIGN.md) | Identidade visual |
| `mockups.html` | As 3 opções de visual do começo |
| `mockup-lances.html` | As 2 opções da tela do jogo. O app usa a B |

Atualiza a cada 15 s com bola rolando e a cada 60 s fora disso. Isso vale com o app aberto; o aviso de gol funciona com ele fechado.

Sem sinal, o app abre com a última versão e os últimos dados que baixou.

## Como abrir no computador
Precisa do Node. Na pasta do projeto, em 2 abas do terminal:

    npm install
    npm run dev:avisos
    npm run dev

Depois abra http://localhost:8787. Só abre neste computador.

## Como publicar
São 2 partes, as duas no plano grátis do Cloudflare:

- **Site (Cloudflare Pages):** ligado a este repositório. Todo envio pra `main` publica sozinho.
- **Vigia dos gols (Cloudflare Worker `camisa-12-avisos`):** sem endereço público. Só precisa publicar quando mudar algo em `servidor/`, `app/campo.js` ou `app/nomes.js`:

      npx wrangler login
      npm run publicar:avisos

Pra montar do zero, publique o vigia primeiro. Depois, no Cloudflare: Workers & Pages, Create, Pages, Connect to Git, escolha o repositório, deixe o build vazio e escreva `app` na pasta de saída.

## Limites
- A maioria dos rankings de jogadores vem direto da Premier League. Finalizações, passes certos e clean sheets vêm da ESPN, que demora mais pra somar um jogo.
- Chances perdidas só existe na ficha de cada jogador na ESPN, cerca de 450 pedidos. Por isso vem de um arquivo refeito 2 vezes por dia no GitHub. A tela mostra a data.
- A escalação é procurada 1 vez por minuto, a partir de 80 minutos antes do jogo. O aviso sai quando a ESPN publica os 11.
- Na Premier League, a linha e o lado de cada titular vêm da escalação oficial da liga. Se ela não responder em 3 segundos, e nas copas, vale o lugar na formação que a ESPN manda: em 168 jogos, os dois bateram em 323 de 336 times.
- O aviso de escalação usa só a ESPN.
- Gol anulado aparece na tela do jogo e não toca no celular. O do VAR vem da ESPN, com o autor; se ela não trouxer, vale o registro da Premier League, só com o time. O do árbitro vem da Premier League, que informa quem estava impedido e não quem chutou; por isso o cartão mostra o time. Em copa, só aparece o do VAR.
- O xG do jogo vem da ESPN. Jogo sem esse dado, como os amistosos, fica sem a linha.
- A fonte da Premier League também não é oferecida oficialmente a apps de fora.
- Escalação e fim de jogo avisam só do Chelsea.
- O aviso aceita até 30 aparelhos, e só entra quem recebe o aviso de teste.
- A ESPN não oferece essa fonte oficialmente. Ela pode mudar ou sair do ar sem aviso.
- As fotos ficam no site da Premier League. Jogador sem foto lá, ou recém-chegado, aparece só com o número.
- Não tem nota de jogador: a do SofaScore é cálculo próprio deles.
- Clean sheet de goleiro vem da ficha de cada um. Quando a fonte não credita um jogo a ninguém, a soma dos goleiros fica menor que a do time.
- `rodadas.js` vale pra 2026-27. Na temporada seguinte o app numera pela ordem dos jogos, e jogo adiado pode cair na rodada errada até o arquivo ser refeito. Fonte: openfootball/football.json.
- `nomes.js` tem os nomes curtos dos 20 times desta temporada. Os que subirem aparecem com o nome da ESPN.
- Cada jogo tem 1 notificação: placar no título, com colchete em quem acabou de marcar, e só o último lance no texto. No do Chelsea entram também a escalação e o fim de jogo. O toque abre a página do jogo. Lance novo troca o texto e toca de novo. No iPhone, cada aviso pode aparecer separado.
- Gol anulado não toca. Se a notificação do jogo estiver na tela, o placar dela se corrige em silêncio; se você já limpou, nada aparece.
- Se o celular ficar sem sinal, o aviso ainda chega em até 2 horas.
- O botão de expandir é do sistema. No Android é a setinha; no iPhone, segure o aviso.
- O aviso depende de a fonte publicar o gol, então chega alguns segundos depois do lance.
- Silenciar vale pro aparelho em que você tocou. Avisos de outros apps continuam chegando.
- Se você silenciar sem sinal, um gol daquele jogo ainda pode gerar um aviso neutro, sem placar.
