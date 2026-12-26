# Auditoria de UI/UX · Lynx.ai (rodada 4)

Resposta à crítica `capturas/critica-jogo-r2.md` (feita sobre as capturas r3, veredito REPROVADO por pouco). Capturas novas em `capturas/r4/`: 1280 × 900 e iPhone 13 (390 × 844), em português e em inglês, com os mesmos nomes da r3 e **uma a mais** por conjunto (`20-projeto-reviravolta` antes da luz UV e `21-projeto-reviravolta-uv` depois), 24 por conjunto, 96 no total. As capturas saem com movimento reduzido: as animações aparecem no estado final. No celular, a página inteira sai com o piso fixo no pé; o mapa do celular sai com a seção inteira, com o botão "Continuar a prova" no pé.

Altura das telas de laboratório (px CSS), r3 → r4:
- **Computador:** revisar aprovado 2.270 → 1.102; mesa do projeto 1.841 → 1.299; os demais laboratórios entre 1.002 e 1.505.
- **Celular** (meta ~1,5 tela = ~1.270 px): pedido 1.880 → 1.516 (aprovado 1.624); incidente aprovado 2.470 → 1.293; revisar aprovado 2.850 → 1.616; mesa do projeto 2.260 → 1.573; rubrica 1.370; contrafactual 1.565. Ainda acima da meta, por pouco, em pedido, contrafactual, revisar aprovado e mesa do projeto (1.516–1.634; ver pendências).

## Os 17 pontos da crítica

1. **"null" na fonte F3 (N1).** Era o `replaceChildren` recebendo `null` quando a fonte não tem referência (o dado estava certo; o bug era da tela). Agora só entram os nós que existem.
2. **Mapa no celular (N2, item 12).** O carimbo do celular diz só "Revisão" ("Review") numa linha, em 12 px, inteiro dentro do papel. O "OK" foi para dentro da borda. Os rótulos dos atos e o cabeçalho "Espelho da edição" ganharam respiro. Os nomes nas fitas têm o mesmo corpo.
3. **Balão da Lynx no celular (N3).** O balão saiu de cima do conteúdo: ele agora faz parte do piso, acima dos botões. A altura real do piso (botões + balão) é medida e vira o espaço reservado no pé da página (`--piso-real`). O balão some sozinho depois do tempo de leitura e volta ao tocar na Lynx. O fim da folha (palavras do caso, "Folha 1 de 2", contador da assinatura, fim de mundo) termina acima dele.
4. **Régua do projeto (N4, N8, item 20).** A régua tem **9 casas, as 9 decisões**. A reviravolta, as revistas e a assinatura acontecem entre elas, e o rótulo diz qual ("reviravolta · 5/9"). A abertura já mostra a régua com "abertura · decisão 0/9". No celular, a régua mostra só o rótulo e uma barra contínua, sem algarismos espremidos (vale para missões e projeto).
5. **Rolagem no celular (item 6).**
   - Na revisão, a galé vem em **folhas de três trechos** ("Trechos 1–3 / 4–6"), e no celular só abre o trecho tocado.
   - A gaveta de tipos, a pilha de cartazes e as fichas da semana viram um **leque que desliza para o lado** (com setas no computador).
   - Na ficha, a resposta vem dobrada no celular, a fonte primária da rubrica também, e a certeza só aparece na folha do Verificar.
   - O enunciado longo dos laboratórios virou título curto mais um parágrafo.
   - Computador: revisar aprovado 1.102 px, mesa do projeto 1.299 px.
6. **Mesa de pedido (item 1).** Os tipos têm **formatos diferentes**, não a mesma cara: papel timbrado, etiqueta de lupa, pasta parda gorda com a orelha e as folhas no pé, tira de régua, ficha de fichário com margem vermelha e furo, bilhete com fita e borda rasgada, etiqueta de folha prata com furo para as ferramentas. Também saiu o texto "pôr no componedor ›" de cada peça. A gaveta tem três colunas no computador (leque no celular), e o componedor fica deitado embaixo, em duas colunas, com as linhas livres numa tira só ("1 linha livre").
7. **Rubricas e ficha de revisão (item 2).** Acabaram as fileiras CUMPRE / EM PARTE / NÃO CUMPRE. A pessoa pega um **carimbo de borracha** na carimbeira de madeira (cabo, base e tinta da cor do veredito; o da mão fica levantado, com a etiqueta "na mão") e bate na **margem da ficha pautada**, ao lado do critério. A casa vazia diz "bata aqui", e o carimbo batido fica torto e com tinta falhada. Por baixo, é um rádio para o carimbo e um botão por critério, com o estado lido pelo leitor de tela.
8. **Certeza (item 16).** O carimbo escolhido continua batido depois de verificar, e as capturas de erro e acerto agora mostram a certeza escolhida ("Tenho certeza" no erro, "Acho que sim" no acerto).
9. **Reviravolta (N5).** O trecho em letra branca fica **invisível** (e fora do leitor de tela) até a luz UV. A luz escurece o envelope para violeta, revela os trechos circulados e brilhando, e põe o selo "Revelado sob UV". O botão vira "Luz UV acesa · apagar". As capturas mostram o antes e o depois.
10. **Fim de mundo (item 18).** Cerimônia de verdade na cortiça:
    - a aurora acende no alto do quadro;
    - a prova voa para a cortiça;
    - o carimbador de borracha desce e bate;
    - fica um **selo de folha holográfica** "OK · Mundo 01", com brilho e faíscas;
    - a luz corre até a próxima prova, que acende com a etiqueta "Acende: 02 · Brief";
    - o Caio comemora.

    Com movimento reduzido, tudo já aparece no estado final (selo batido, faíscas paradas, luz acesa).
11. **Marta maior que a Lynx (N7, item 19).** A Marta (um alce) tem 330 px de largura no projeto do computador, e a Lynx 112 px, sentada no pé dela, cerca de metade da altura. No piso do celular, a Marta tem 112 px e a Lynx 46 px.
12. **Alce e pica-pau reagem; botão fixo no celular (itens 13, 14).** Ao voltar ao espelho depois de carimbar uma prova:
    - a Marta passa à pose feliz e o Caio comemora, com halo, por 9 s;
    - a prova recém-carimbada ganha raios de folha girando;
    - a Marta fala "Prova 05 carimbada!" num balão;
    - o leitor de tela ouve o mesmo.

    A captura `03-mapa-meio` mostra esse momento, e a `02` mostra as poses neutras. No celular, o botão "Continuar a prova NN · nome · f/n" fica fixo no pé do espelho, em duas linhas.
13. **Nomes das fontes (N6).** A aba da pasta mostra um nome curto sem reticências: tira o parêntese e, se ainda for longo, corta no ":" ou no " · ". Por exemplo, "Decreto Municipal 4.512/2026" e "Portal Notícias do Comércio". O nome quebra em duas linhas, o título inteiro vai para o leitor de tela e para a fonte aberta, e nenhum nome sai repetido.
14. **Corpo ≥ 16 px no computador (item 27).** Peças, cartazes, critérios da ficha, instruções das folhas, palavras do caso, entradas e saídas, galé e corpo das fontes em 16–17 px. Os rótulos mono continuam em ≥ 14 px.
15. **Sem vazio à direita (item 31).** Revisar e mesa do projeto encolheram para perto de uma tela, então a coluna fixa (palavras do caso, balão e mascote) acompanha a folha. As capturas saem do topo, e as colunas fixas ficam onde a pessoa as vê ao chegar.
16. **EN celular 15 (item 33).** O enunciado virou título curto ("Caio merged the three answers into a six-passage piece.") mais um parágrafo em corpo de leitura. A pasta das fontes e as abas dos trechos cabem na primeira tela.
17. **Desejáveis.**
    - **Folha metálica nos carimbos de estado do mapa:** EM REVISÃO e RETIDO em faixas de folha prata/lilás.
    - **Fitas do mapa com o mesmo corpo (N9).**
    - **"OK" das mini-provas do certificado inteiro**, num carimbo de folha dentro do papel, e Lynx menor no cabeçalho, sem o vazio no topo (N10).
    - **Abas no idioma do papel (N11):** marcadores de pasta em trapézio, presos na borda da pasta, com o número e o nome em itálico de título, e "✓" nas etapas feitas.
    - **"Cartazes na pilha" fora da caixa azul:** pilha de papéis sobre a mesa (item 4).

## Os 11 problemas novos

| # | O que foi feito |
|---|---|
| N1 | "null" corrigido (ponto 1). |
| N2 | Carimbo do celular numa linha, dentro do papel; cabeçalho e atos com respiro (ponto 2). |
| N3 | Balão dentro do piso, piso medido e reservado no pé da página (ponto 3). |
| N4 | Régua do celular sem algarismos, com rótulo e barra contínua (ponto 4). |
| N5 | Texto oculto invisível até a UV (ponto 9). |
| N6 | Nomes curtos sem reticências (ponto 13). |
| N7 | Marta ~3× a largura da Lynx (ponto 11). |
| N8 | Régua de 9 casas = "decisão N/9" (ponto 4). |
| N9 | Fitas com o mesmo corpo (ponto 17). |
| N10 | OK das mini-provas inteiro; a textarea da assinatura cresce com o texto e nunca corta a primeira linha (ponto 17). |
| N11 | Abas como marcadores de pasta (ponto 17). |

## Testes

- Geradores com `--conferir` em dia e `conferir_respostas.py` ok.
- Passaram: `testes/laboratorio.mjs` (47 exercícios, 0 falhas), `jogo.mjs`, `conta.mjs`, `acessibilidade.mjs` e `ementa.mjs`.
- O ajudante dos testes agora pega o carimbo na carimbeira e bate na margem, e vira a folha da galé antes de tocar num trecho. As mesmas respostas continuam sendo conferidas, e o estado inicial de cada laboratório continua tendo que falhar.

## Pendências

- Celular: pedido (1.516–1.624 px), contrafactual (1.565), revisar aprovado (1.616) e mesa do projeto (1.573) ainda passam um pouco de 1,5 tela. O bilhete aprovado com a prova impressa e o par com as duas saídas inteiras são o que sobra. A próxima rodada pode dobrar a prova impressa depois de aprovada e pôr A e B do par como folhas viradas.
- Arrastar peças e cartazes (hoje é tocar, que é acessível); o leque desliza com o dedo.
- Revisão com leitor de tela real (NVDA e VoiceOver), em especial da ficha carimbada, e teste com quem usa IA no trabalho, nos dois idiomas.
