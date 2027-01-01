# Detalhes técnicos

[Voltar pro README](../README.md)

## Por baixo
O app é HTML, CSS e JavaScript puros, e busca os dados direto na ESPN. O aviso de gol é um serviço pequeno no Cloudflare: olha o placar a cada 15 s com bola rolando e dorme até o próximo jogo.

Ele guarda só o endereço de aviso de cada aparelho, os times e campeonatos ligados e os jogos silenciados. A chave que assina os avisos nasce dentro do Cloudflare e não está neste repositório.

| Arquivo | Função |
|---|---|
| `app/app.js` | Telas, navegação e ritmo de atualização |
| `app/dados.js` | Busca, cache e contas |
| `app/avisos.js`, `app/sw.js` | Ligar o aviso e mostrar a notificação |
| `app/times.js` | Os 3 times, os campeonatos de cada um e os logos. O vigia lê o mesmo arquivo |
| `app/escolhas.js` | O que a pessoa escolheu neste celular: time, tema e "lembrar" |
| `app/perguntas.js` | As 3 perguntas da 1ª abertura e as janelas do sino e da engrenagem |
| `app/gestos.js` | Deslizar pro lado pra trocar de tela |
| `app/nomes.js` | Nomes curtos dos times |
| `app/fotos.js` | Liga cada jogador à foto dele. Refaça com `npm run fotos` quando a janela de transferências fechar |
| `icones/` | Desenhos do ícone. O app usa o 2, Costas |
| `app/campo.js` | Monta as linhas da escalação, no app e no aviso |
| `app/destaque.js` | Escolhe o jogo do topo da tela inicial |
| `app/lances.js` | Junta os gols anulados aos lances do jogo |
| `app/linha.js` | Linha única do Resumo, qual clipe é de qual lance e qual vídeo é o de melhores momentos |
| `app/narra.js` | Frase do gol por regra, e limpeza do título do clipe |
| `app/manifest-che.webmanifest`, `-pal`, `-cap` | Um por time, iguais menos na cor da barra de botões do Android (`theme_color`). O `manifest.webmanifest` vale até a pessoa escolher o time |
| `servidor/index.js`, `gols.js`, `push.js` | Vigia dos jogos e envio dos avisos |
| `app/numeros.json` | Chances perdidas, e reserva dos outros rankings. Refeito pela tarefa abaixo, ou à mão com `npm run numeros` |
| `app/numeros-paulista.json`, `app/numeros-brasileirao.json` | Desarmes, interceptações, duelos e chances perdidas dos 2 campeonatos. À mão: `node scripts/numeros-br.mjs`. Edição encerrada não é baixada de novo |
| `app/numeros-copas.json` | Rankings e times da Libertadores, e jogos com ficha da Copa do Brasil. À mão: `node scripts/numeros-copas.mjs`. Sem jogo novo, não baixa nada |
| `.github/workflows/numeros.yml` | Tarefa na nuvem do GitHub que refaz os 4 arquivos 4 vezes por dia: 0h17, 6h17, 12h17 e 18h17 |
| `functions/api/` | Liga o site ao vigia |
| `testes/` | Testes do aviso, do vigia, da escalação e do jogo do topo: `npm run teste` |
| `app/rodadas.js` | Rodada oficial dos 380 jogos da Premier League de 2026-27 |
| `app/rodadas-br.js` | Rodada dos jogos do Paulista de 2027 e do Brasileirão de 2026 e 2027. Refaça todo ano com `node scripts/rodadas-br.mjs ANO`, assim que a tabela sair |
| `app/chave.js`, `app/mata.js`, `app/chaves.js` | Conta do mata-mata, tela da chave e dos grupos, e ordem do sorteio da Libertadores |
| `app/logos/` | Escudo do Capivariano, que a ESPN não tem, e logo do Paulistão 2027. Os 2 vieram da Wikipédia |
| [`DESIGN.md`](../DESIGN.md) | Identidade visual |
| `mockups.html` | As 3 opções de visual do começo |
| `mockup-lances.html` | As 2 opções da tela do jogo. O app usa a B |

Atualiza a cada 15 s com bola rolando e a cada 60 s fora disso. Se a fonte falhar, espera 15 s, 30 s e 1 min, e fora de jogo vai até 5 min (`espera`, em `dados.js`). Isso vale com o app aberto; o aviso de gol funciona com ele fechado.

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
- **Vigia dos gols (Cloudflare Worker `camisa-12-avisos`):** sem endereço público. Só precisa publicar quando mudar algo em `servidor/`, `app/campo.js`, `app/nomes.js` ou `app/times.js`:

      npx wrangler login
      npm run publicar:avisos

Quando uma mudança mexe nos 2 e o app passa a mandar algo novo pro vigia (como os níveis por campeonato), publique o vigia primeiro e o site depois. Na ordem contrária, o vigia antigo ignora a escolha e a pessoa recebe avisos que não pediu até abrir o app de novo.

Pra montar do zero, publique o vigia primeiro. Depois, no Cloudflare: Workers & Pages, Create, Pages, Connect to Git, escolha o repositório, deixe o build vazio e escreva `app` na pasta de saída.

## Limites
- Clipe do gol: vem do resumo da ESPN em português e depende de ela publicar. O app casa pelo sobrenome no título e pela hora. Título que só diz o time vale pro último gol dele nos 20 minutos anteriores. Sem clipe, fica a frase por regra. Os clipes em espanhol são bloqueados no Brasil.
- Melhores momentos (`melhores`, em `linha.js`): vídeo de 2 a 10 minutos, com a etiqueta de fim de jogo ou o título certo, publicado de 90 minutos a 2 dias depois do começo. Medido em 31/12/2026: 20 de 30 jogos da Premier League em dezembro, 3 de 5 no Brasileirão, 3 de 5 na Libertadores, 2 de 5 na Copa do Brasil, 3 de 4 na Copa da Liga e 0 de 2 na FA Cup. A capa original pesa cerca de 220 KB; o app pede a mesma imagem em 360x202 ao redutor da ESPN, com cerca de 18 KB (`leve`, em `dados.js`).
- Barra de botões do Android: no app instalado, a cor vem do manifesto, gravada no aparelho. O Chrome confere no máximo 1 vez por dia, com o app aberto, e troca sem perguntar. Depois de mudar de time, a cor nova demora. O `id` dos manifestos não pode mudar: com outro, o Chrome acha que é outro app.
- Estatísticas das copas: `scripts/numeros-copas.mjs` monta `app/numeros-copas.json` 4 vezes por dia, com times, goleiros e gols + assistências. O app só lê esse arquivo. Sem ele, consulta a ESPN direto, com até 134 pedidos numa copa. Fora o G/A, os rankings de jogador da Copa do Brasil e das copas inglesas vêm da ESPN na hora.
- O GitHub atrasa tarefa agendada. Em 28 e 29/12/2026, com 2 horários na hora cheia, a espera foi de 7 a 10 horas. Se os 4 horários novos não resolverem, a saída é o Worker de avisos disparar a tarefa, porque o agendamento dele é próprio.
- Entre o fim de um jogo de copa e a próxima atualização, times, goleiros e G/A mostram os números de antes. A tela diz a hora deles.
- Libertadores: o total da ESPN esquece as oitavas e as fases prévias, então o script soma a ficha de cada jogo. xG e duelos não têm ficha por jogo e ficam com o total incompleto, com aviso na tela. Chances perdidas e passes certos não existem.
- Quem mudou de clube na Libertadores aparece no último, com tudo somado. Quando o mesmo código de jogador vai e volta entre 2 clubes, é erro da fonte e cada clube conta separado (em 2026, Matheus Pereira).
- G/A por 90: nas copas, os minutos da Libertadores saem das substituições e expulsões de cada jogo, com até 3 minutos de diferença pra ESPN em 20 jogadores conferidos. Só entra quem tem 2 ou mais somados e cerca de um quarto dos minutos de quem mais jogou (mínimo de 90).
- Estatística sem número no campeonato não aparece. A lista sai de `comDados`, em `dados.js`. Copa entra nas Estatísticas depois do 1º jogo, e o Raio-x depois do 1º jogo do time.
- Copa do Brasil: as primeiras fases não têm ficha, então a média por jogo divide só pelos jogos que têm. Interceptações ficam de fora porque a fonte parou de contar nas oitavas de 2026. Na FA Cup, desarmes e interceptações também (`FURO`, em `chave.js`).
- Times nas estatísticas de copa: quem jogou a fase de grupos (Libertadores), a 5ª fase (Copa do Brasil) ou a 3ª fase (copas inglesas). Antes dela, quem jogou a fase mais recente (`DESDE`, em `chave.js`). Confira se a Copa do Brasil mudar de formato.
- A ESPN recusa pedidos por alguns minutos quando recebe muitos. O script usa 4 por vez, para no 1º erro e mantém o arquivo anterior.
- No Paulista, a ESPN não dá xG, duelos nem chances claras. Esses números não aparecem. Posse e escanteios vêm zerados no total, então `numeros-br.mjs` soma a ficha de cada jogo, 4 vezes por dia. Os jogos sem sofrer gol dos times são contados pelos placares, porque a ESPN soma errado.
- As estatísticas do Paulista contam o mata-mata. A tabela conta só a 1ª fase.
- Rodada do Brasileirão: a de 2026 vem do site da CBF. A de 2027 saiu da ordem dos jogos, porque a CBF só publicou 2 rodadas até 29/12/2026 (os 20 jogos batem). A tarefa do GitHub confere 4 vezes por dia e troca pela oficial quando os 380 jogos saírem (`node scripts/rodadas-br.mjs cbf`). Time que não casar com a ESPN para o script sem gravar. Ano sem arquivo vai por semana no gráfico.
- Zona da Libertadores: 5 vagas pelo Brasileirão, e cresce conforme os campeões das copas. Em 2026 fechou em 7. Confira `ZONA` no fim de cada ano.
- O app abre com a versão guardada no celular e confere a nova por trás (`app/sw.js`). A nova entra quando a pessoa sai do app, ou na abertura seguinte. Cada versão fica numa pasta própria e só vale quando todos os arquivos de código chegaram inteiros. Imagem e números podem faltar. Se o site estiver no meio de uma publicação, a troca espera: página no lugar de arquivo é recusada, e cada nome importado tem que existir no outro arquivo.
- O Início abre com a agenda, a tabela e a posição da última visita, e a busca corrige em seguida. Se um jogo do time começou e ainda está sem resultado guardado, a tela espera a rede (`guardado`, em `app/dados.js`).
- Com o Início pronto, o app adianta o jogo do time e as copas (estas 1 vez a cada 12 horas). Quem liga a economia de dados fica de fora.
- Sem internet, abrem Início e Tabela (a do campeonato que a pessoa já viu). O app inteiro é guardado na 1ª visita, pela lista em `app/sw.js`.
- Empate em pontos nos brasileiros: vitórias, saldo e gols marcados. Se seguir igual, o app usa a ordem da tabela oficial.
- Regulamento mudou? As faixas da tabela (quantos classificam e quantos caem) ficam em `ZONA`, no `app/app.js`.
- Chave do mata-mata (`app/chave.js`): o vencedor sai do placar somado e, no empate, dos pênaltis. A marca de "classificado" da ESPN vem por último, porque em 2026 ela errou em Platense x Fluminense.
- Quem passa sobe sozinho quando o cruzamento é certo: sempre da semifinal pra final; no Paulista, da quarta pra semifinal quando as 4 quartas acabam (melhor contra pior campanha, somando as quartas). Onde há sorteio a cada fase (Copa do Brasil, copas inglesas), o classificado aparece numa linha embaixo até o jogo ser marcado.
- Libertadores: o sorteio das oitavas define o caminho todo e a ESPN não informa a ordem. Depois do sorteio (02/06/2027), rode `node scripts/chave.mjs 2027` e preencha `app/chaves.js`. Sem isso, a chave só liga as fases quando os jogos são marcados.
- Jogo silenciado some com tudo que entregaria o resultado: a fase seguinte na chave, na agenda e nos resultados do Início. Último jogo da 1ª fase silenciado esconde a chave toda no Paulista e os 4 times do grupo na Libertadores. Recopa e Intercontinental somem se a Libertadores estiver silenciada.
- Copa muda pra edição nova quando o time tem jogo nela ou depois do 1º jogo.
- Todo ano: trocar o logo do Paulistão em `app/times.js` e refazer `rodadas-br.js`. Sem isso, a rodada sai da ordem dos jogos, e jogo adiado pode cair na rodada errada.
- Mata-mata do Paulista aparece como Quartas, Semifinal e Final, depois da última rodada. Com um jogo dele silenciado, os confrontos seguintes daqueles 2 times ficam escondidos.
- O vigia manda até 32 avisos por volta, porque o plano grátis aceita 50 chamadas. Jogo que passa da meia-noite de Nova York pede 1 busca a mais, e o lote diminui junto. O resto da fila sai 1 segundo depois.
- Se houver jogo silenciado no campeonato, o cartão de posição do Palmeiras e do Capivariano some até ele ser reativado.
- Avisos por time e campeonato (`campos` e `padrao`, em `app/times.js`): `todos` são os gols e o fim de todos os jogos, com o placar final, mais a escalação do time; `time` é só o jogo dele; `nada` não avisa. Torneio fora da lista (Recopa, Supercopa, Champions, amistoso) segue `outros`, que não aparece na tela: vale `time` quando o time tem algum campeonato ligado (`completa`, em `app/times.js`).
- Na 1ª abertura, a lista vem vazia. O que a pessoa marca é rascunho (`rascunho` e `confirma`, em `app/avisos.js`): nada é pedido ao celular nem mandado ao servidor antes do Confirmar.
- Silenciar pela notificação: o `sw.js` não lê o localStorage, então anota o jogo em `/pedidos`, no cache `silenciados`, e manda a lista nova ao servidor sem mexer nos times. O app recolhe esses pedidos ao abrir, antes de mostrar a tela.
- Convite pra instalar: o `index.html` guarda o `beforeinstallprompt` do Chrome em `window.instala`. Sem esse aviso do navegador, o Android não mostra o cartão.
- Quem se inscreveu na versão de 1 time segue com a mesma escolha. Em "Campeonato inteiro", passa a receber também o fim de todas as partidas. O pedido vira o formato novo quando a pessoa abre o app.
- Jogo entre 2 times ligados: 1 notificação de placar e 1 de escalação pra cada time.
- Trocar de time no app não mexe nos avisos. Se o time novo nunca foi ligado, um recado leva ao sino.
- No iPhone, o app da Tela de Início guarda as escolhas separado do Safari, por isso pergunta de novo.
- A maioria dos rankings de jogadores vem direto da Premier League. Finalizações, passes certos e clean sheets vêm da ESPN, que demora mais pra somar um jogo.
- Chances perdidas só existe na ficha de cada jogador na ESPN, cerca de 450 pedidos. Por isso vem de um arquivo refeito 4 vezes por dia no GitHub. A tela mostra a data.
- A escalação é procurada 1 vez por minuto, a partir de 80 minutos antes do jogo. O aviso sai quando a ESPN publica os 11.
- Na Premier League, a linha e o lado de cada titular vêm da escalação oficial da liga. Se ela não responder em 3 segundos, e nas copas, vale o lugar na formação que a ESPN manda: em 168 jogos, os dois bateram em 323 de 336 times.
- O aviso de escalação usa só a ESPN.
- Gol anulado aparece na tela do jogo e não toca no celular. O do VAR vem da ESPN, com o autor; se ela não trouxer, vale o registro da Premier League, só com o time. O do árbitro vem da Premier League, que informa quem estava impedido e não quem chutou; por isso o cartão mostra o time. Em copa, só aparece o do VAR.
- O xG do jogo vem da ESPN. Jogo sem esse dado, como os amistosos, fica sem a linha.
- A fonte da Premier League também não é oferecida oficialmente a apps de fora.
- Escalação avisa só dos times ligados. Fim de jogo avisa em toda partida escolhida.
- O aviso aceita até 30 aparelhos, e só entra quem recebe o aviso de teste.
- A ESPN não oferece essa fonte oficialmente. Ela pode mudar ou sair do ar sem aviso.
- As fotos ficam no site da Premier League. Jogador sem foto lá, ou recém-chegado, aparece só com o número.
- Não tem nota de jogador: a do SofaScore é cálculo próprio deles.
- Clean sheet de goleiro vem da ficha de cada um. Quando a fonte não credita um jogo a ninguém, a soma dos goleiros fica menor que a do time.
- `rodadas.js` vale pra 2026-27. Na temporada seguinte o app numera pela ordem dos jogos, e jogo adiado pode cair na rodada errada até o arquivo ser refeito. Fonte: openfootball/football.json.
- `nomes.js` tem os nomes curtos dos 20 times da Premier League. Os outros aparecem com o nome da ESPN.
- Cada jogo tem 1 notificação: placar no título, com colchete em quem acabou de marcar, e só o último lance no texto. O fim de jogo entra na mesma notificação, sai 1 vez só e espera a fonte confirmar. No dos times ligados entra também a escalação. O toque abre a página do jogo. Lance novo troca o texto e toca de novo. No iPhone, cada aviso pode aparecer separado.
- Gol anulado não toca. Se a notificação do jogo estiver na tela, o placar dela se corrige em silêncio; se você já limpou, nada aparece.
- Se o serviço de avisos do Google ou da Apple falhar, o vigia tenta mais 2 vezes, 20 s e 60 s depois. Se já saiu aviso mais novo do mesmo jogo, o velho é descartado, pra o placar não voltar atrás.
- Aparelho da Apple não recebe o aviso de gol anulado: ela cancela a inscrição de quem recebe um aviso e não mostra nada. No iPhone, o placar se corrige no aviso seguinte ou no app.
- Se o celular ficar sem sinal, o aviso ainda chega em até 2 horas.
- O botão de expandir é do sistema. No Android é a setinha; no iPhone, segure o aviso.
- O aviso depende de a fonte publicar o gol, então chega alguns segundos depois do lance.
- Silenciar vale pro aparelho em que você tocou. Avisos de outros apps continuam chegando.
- Se você silenciar sem sinal, um gol daquele jogo ainda pode gerar um aviso neutro, sem placar.
