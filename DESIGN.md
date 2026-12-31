# Camisa 12: direção visual

Fechado em 27/12/2026. Escolhida a opção C (Clube) entre as 3 de `mockups.html`.

## Referências
- Chelsea Official App (App Store): azul forte no topo, título em maiúsculas com serifa, folha branca embaixo, abas em pílula.
- SofaScore, tela de escalação: campo inteiro com os 2 times, marcações coladas no jogador, toque abre os números dele.

## Cores
Chelsea no claro: azul #1230F5, folha #FFFFFF, texto #0B1550, texto de apoio #56608F, fundo claro #E9EDFF, linha #DDE2F7, ao vivo #D3122F, campo #0B1550.

Cada time troca o conjunto inteiro, e cada um tem a versão escura. Os valores ficam no começo de `app/app.css`, como variáveis; nenhuma tela usa cor solta.

| | Cor do time | Fundo claro | Folha no escuro | Topo no escuro | Link no escuro |
|---|---|---|---|---|---|
| Chelsea | #1230F5 | #E9EDFF | #0B1030 | #0F23B8 | #9DABFF |
| Palmeiras | #006437 | #E3F2E9 | #0A1711 | #00502C | #6FD19C |
| Capivariano | #C4161C | #FCE9E8 | #1A0D0D | #9A1016 | #FF9A94 |

No escuro, a cor do time segue em botão e aba marcada; em texto, ícone e traço entra a cor de link, que tem contraste. Escudo ganha fundo branco redondo.

## Fontes
Marcellus nos títulos e no placar do topo. Albert Sans no texto e em todo número de lista, porque alinha em coluna.

## Regras
- Celular, 1 mão, olhada de 5 segundos.
- Início: 1 jogo no topo e 2 abas embaixo, o time e a rodada. 1 linha por jogo, 3 próximos e 3 resultados, o resto em "Ver os N". Nada de carrossel nem cartão por jogo.
- Jogo do topo: placar com bola rolando; resultado até 24 h antes do jogo seguinte ou por 7 dias, o que vier primeiro; depois, o próximo. O jogo do topo também aparece na lista.
- Jogo silenciado sai do topo na hora marcada pra começar.
- Topo: a linha do jogo à esquerda, sino e engrenagem à direita, na mesma altura e no tom do texto, com uma linha fina embaixo. Os 2 ficam longe do escudo e alinhados com a margem dos cartões.
- 1ª abertura: 3 perguntas, 1 por tela: time, avisos e tema. No time o toque já avança. Nos avisos e no tema o toque só marca, e o botão no pé da tela segue. A seta volta com a resposta marcada. Quem já usava o app não vê as perguntas.
- Pergunta dos avisos: a mesma lista do sino, com o time escolhido em primeiro e nada ligado. O botão do pé é Seguir sem avisos e vira Confirmar quando algum time liga. No iPhone, fora da Tela de Início, a tela mostra os 3 passos pra instalar.
- Convite pra instalar: painel que sobe do pé da tela, 1 vez, na 2ª visita (30 min ou mais depois da 1ª), com as costas da camisa na cor do time aberto (`--azul` e `--gola`), título, 1 frase e o botão (Android) ou o passo a passo (iPhone). Fechou de qualquer jeito, não volta. Quem já instalou não vê.
- Notificação de gol traz o escudo de quem marcou, sem fundo e ocupando a imagem toda; escudo de borda escura ganha um contorno branco fino (Android; no iPhone é sempre o ícone do app). Fim de jogo, gol anulado, escalação e jogo silenciado ficam com o logo do app.
- Notificação de gol e de escalação tem o botão Silenciar jogo no Android. A de fim de jogo não tem.
- Lista de avisos (no sino e na 1ª abertura): 1 linha por time, o do app em primeiro, com escudo, resumo em 1 frase e botão de ligar. O toque no nome abre a janela do time, e ligar um time sem escolha também. A janela tem 2 níveis, com a mesma escolha (Nada, Só o time e Todos). Em cima, o bloco Todos os campeonatos, com fundo e a cor cheia do time. Embaixo, 1 faixa menor pra cada campeonato, só com contorno e marca clara. Se eles divergem, o bloco de cima fica sem marca e diz isso. Nada marcado nunca usa a cor do time. No sino a troca vale na hora; na 1ª abertura, só no Confirmar.
- Destaque da 1ª vez: no 1º Início depois das perguntas, a tela escurece, o sino e a engrenagem ficam acesos e 1 cartão diz pra que servem. Aparece 1 vez.
- Deslizar pro lado troca de tela, e a vizinha entra colada na atual, sem vão. No Início e no Jogo, primeiro troca as sub abas (time e rodada, resumo, números e escalação), com o topo parado. O menu de baixo fica parado e só muda a marca. Tabela larga e filtros rolam primeiro. A borda do celular e os gráficos ficam de fora. Com menos movimento pedido no celular, troca sem animação.
- Jogo de hoje: contorno "Hoje" no topo e fundo claro na lista de próximos. Ao vivo segue com o selo cheio.
- Voltar do celular leva ao Início, e dali sai do app. Tocar na aba aberta sobe a tela.
- Engrenagem: time, tema e, por último, "Lembrar minha escolha". Com ele desligado, o app pergunta só o time a cada abertura.
- Quem ainda não respondeu sobre avisos vê também o cartão com o botão Escolher. Quem seguiu sem avisos não vê.
- O time escolhido sempre marcado em fundo claro nas listas.
- Texto a partir de 12 px (11 px só nas marcações do campo). Botões de navegação a partir de 44 px.
- Cor do time na esquerda da tabela: 4 primeiros (Premier League), zona da Libertadores (Brasileirão: 7 em 2026, 5 em 2027) ou os 8 do mata-mata (Paulista). Vermelho: rebaixamento. No Capivariano, que já é vermelho, a faixa de cima é da cor do texto.
- Troca de campeonato no topo, embaixo do título, em texto com linha embaixo do escolhido. Tabela e Estatísticas usam o mesmo topo, com as copas e o ano numa linha só, em cima dos nomes. Trocar numa vale na outra.
- Mata-mata em chave numa tela, com escudo, sigla e placar somado. Quem perdeu fica apagado, e o caminho do time vai em linha grossa. Embaixo do confronto, 1 informação: "pên. 4-3", "ao vivo" ou a data do próximo jogo. Linha entre 2 fases só quando o cruzamento é certo.
- 1ª fase ou Grupos e Mata-mata: 2 botões colados numa faixa só, pra não confundir com os filtros soltos de baixo.
- Número que a fonte não tem naquele campeonato some da tela, em vez de aparecer zerado.
- Pênaltis nas listas de jogos entre parênteses, antes do placar.
- Fundo da foto e número usam a cor do uniforme daquele jogo.
- Ícone: as costas da camisa, gola em cima e o 12 grande em branco.
- Rankings: os 3 primeiros em destaque, com escudo, nome e número maiores. O 1º é o maior.
- Raio-x: barra cheia é o 1º lugar, em 1 cor só. Posição sempre escrita ao lado.
- Tela do jogo, Resumo: 1 linha só, do lance mais recente pro mais antigo, com Intervalo e Fim de jogo como divisórias. Gol em cartão com foto, placar e frase; expulsão e gol anulado em vermelho; cartão e troca em linha fina cinza, com as trocas do mesmo minuto juntas. Quase gol só entra se bateu na trave ou ganhou clipe. A frase do gol é o título do clipe da ESPN Brasil; sem clipe, sai por regra (`app/narra.js`) e é trocada quando o clipe chega. Ver o gol abre o player da ESPN numa janela, sem sair do app. A lista é montada em `app/linha.js`. Números ficam só na sub aba Números. Autor que quebraria a linha do placar é abreviado (D. Calvert-Lewin).
- Melhores momentos: cartão com a capa do vídeo no topo do Resumo, em cima de Fim de jogo, com a duração. Só com o jogo encerrado e o vídeo publicado pela ESPN Brasil; sem ele, nada no lugar. Se a capa falhar, fica o fundo escuro com o play. Abre a mesma janela do Ver o gol.
- Placar no topo: autor de gol que não cabe em 1 linha perde o 1º nome (D. Calvert-Lewin). Quem cabe fica inteiro.
- Evitar: gradiente, emoji como ícone.
- Foto de jogador: pedido do Bruno em 27/12/2026. Vem direto do site da Premier League, nada é copiado pra cá. Sem foto, fica o número na cor do uniforme.
- Gráfico de posição: Chelsea em azul e linha grossa, até 5 outros times nas cores #FC6B33, #3BB5A1, #1B6A00, #8B2D72 e #DA62F5. No escuro, Chelsea em #C3CCFF e os outros em #EE6416, #10BBA4, #B1DD74, #CD2E64 e #8555D6. As 2 paletas foram testadas pra daltonismo. No claro, a linha do Palmeiras é #006437 e a do Capivariano #C4161C, e o verde #1B6A00 vira #1230F5 pra não confundir (no Capivariano, #8B2D72 também vira #7A2A9A). No escuro, a linha do time é #DDF3E6 (Palmeiras) ou #FFD9D6 (Capivariano). A cor é da vaga: tirar um time não muda os outros. O eixo vai da melhor à pior posição dos times na tela.
- Todo gráfico tem versão em lista.
- Números vêm antes dos visuais.
- Todo botão reage ao toque. Carregando mostra linhas cinza do tamanho real, pra tela não pular.
- Silenciar tem Desfazer. Erro de rede tem Tentar agora.
- Contraste mínimo de 4,5 no texto e 3 em contorno e gráfico. Quem pede menos movimento no celular não vê animação.

Regras de toque, carregamento e contraste revisadas com o guia ui-ux-pro-max (github.com/nextlevelbuilder/ui-ux-pro-max-skill, licença MIT). Nada dele foi copiado pra cá.
