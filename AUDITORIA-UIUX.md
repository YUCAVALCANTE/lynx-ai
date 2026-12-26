# Auditoria de UI/UX · Lynx.ai (rodada 8)

Resposta à crítica `capturas/critica-jogo-r6.md` (feita sobre as capturas r7; veredito REPROVADO pela data do certificado EN e pelo ícone espremido da caneta "Fonte desatualizada"). As capturas novas estão em `capturas/r8/`, com os mesmos nomes da r7 (110 PNG).

## Altura das telas internas no celular (px CSS, meta ≤1.266 = 1,5 × 844)

Todas as telas internas cabem na meta, nos dois idiomas (altura do PNG ÷ 3). A maior tem 1.258 px (EN 22). As 15b e 15c são capturas da tela visível, com a folha aberta.

| Tela | PT | EN |
|---|---:|---:|
| 04 lição | 1.162 | 1.139 |
| 05 retorno erro | 1.160 | 1.160 |
| 06 retorno acerto | 1.201 | 1.225 |
| 07 pedido | 1.224 | 1.212 |
| 08 pedido aprovado | 1.206 | 1.203 |
| 09 contrafactual | 1.203 | 1.225 |
| 10 contrafactual aprovado | 983 | 983 |
| 11 incidente | 1.085 | 1.047 |
| 12 incidente aprovado | 1.015 | 993 |
| 13 rubrica | 1.220 | 1.253 |
| 14 rubrica aprovada | 1.006 | 1.006 |
| 15 revisar | 1.211 | 1.214 |
| 16 revisar aprovado | 1.136 | 1.145 |
| 17 fim de mundo | 823 | 779 |
| 18 projeto abertura | 1.030 | 1.007 |
| 19 mesa de pedido | 1.223 | 1.249 |
| 20 reviravolta | 1.246 | 1.207 |
| 21 reviravolta UV | 1.246 | 1.226 |
| 22 assinatura | 1.206 | 1.258 |
| 23 parecer | 1.175 | 1.119 |
| 24 certificado | 1.257 | 1.257 |

## Os 5 itens de "O que falta" (crítica r6)

1. **Data do certificado EN (N1).** O dia fica preso ao mês: "26&nbsp;December 2026". No celular a data quebra como "26 December / 2026", nunca com o "26" sozinho. No PT, o dia fica preso ao "de" e o ano ao "de" anterior ("26&nbsp;de dezembro de&nbsp;2026"). Captura: `celular-en-24`.
2. **Caneta "Fonte desatualizada" (N2).** `.caneta .mk-s` ganhou `flex: none` e `min-width`: o ícone não encolhe mais.
   - Com o ícone inteiro, "desatualizada" passou a sair pela ponta da caneta. O rótulo ganhou um hífen opcional ("desatua-lizada", U+00AD), e no celular o ícone tem 1,25em (22 px) com folgas menores.
   - Abaixo de 360 px, as canetas ficam numa coluna: duas colunas de 95 px não cabiam nenhum rótulo.
   - Na varredura apareceu o mesmo defeito no "≈ Confere em parte / Partly matches" (ícone de 12 a 14 px), também resolvido.
   - Captura: `celular-pt-15c`.
3. **Moeda junto do valor (N3).** O `gerar_conteudo.py` compõe o `conteudo/jogo.json`: o espaço comum vira inseparável entre a moeda (`R$`, `US$`, `AU$`, `€`, `£`) e o número, entre `art.`, `arts.`, `§`, `nº`, `No.`, `p.`, `cláusula`/`clause`, `seção`/`section`, `Lei`/`Law` e o número, e entre o número e a unidade (`mil`, `milhões`, `million`, `min`, `h`, `%`). São 300 "R$" e 855 espaços no total, em PT e EN; as páginas de aula, geradas do mesmo JSON, levam a mesma composição. A regra está no `LEIAME-CONTEUDO.md`: ninguém precisa escrever `&nbsp;` à mão.
4. **Separador "·" na ficha de revisão (N4).** O `h()` de `ui.js` passou a compor todo texto da interface: " · " vira "&nbsp;· ", e o ponto fica com a palavra anterior. A linha nunca começa com "·". Também foram corrigidos os dois `textContent` com separador (contador de peças e de fontes). A varredura do teste achou o mesmo defeito no rótulo de progresso do projeto ("decisão 3/9 · Contexto e fontes"), resolvido pela mesma regra.
5. **"“O" pendurado (N5).** A regra vale no `rico` e no `h()`: a palavra de uma letra (artigo, "e", "a", "é", um algarismo), com ou sem aspas, parêntese ou travessão antes, fica presa à seguinte. Código, `pre` e campos de texto ficam de fora. Captura: `celular-pt-17` ("“O pedido do Caio”" inteiro na última linha).

### Teste: `sobreposicao.mjs`

Toda tela visitada (a mesma lista do estouro horizontal: mapa, lição, retorno, os 5 laboratórios antes e depois, cada fonte aberta, com e sem trecho tocado, fim de mundo, reviravolta, parecer e certificado, em 800, 1.280 e 1.600 px e no iPhone 13) passa também pela composição. O teste falha quando:
- uma linha começa com "·";
- uma palavra de uma letra fica no fim da linha, longe da seguinte;
- moeda, `art.`, `§` ou `nº` estão separados do número por espaço comum;
- o ícone de uma caneta (`.mk-s`) tem menos de 16 px de largura;
- o rótulo de uma caneta entra na ponta cortada.

Conferido contra o código da r7: o teste acusa "· peso 30", "· weight 20", "decisão 3/9 · …", o "R$ 1.200,00", o "Art. 2", o "≈" com 12 a 14 px e dezenas de palavras de uma letra penduradas. No código novo, 0 falhas.

## Testes

- Os geradores com `--conferir` estão em dia, e `conferir_respostas.py` dá ok.
- Resultados:
  - `testes/laboratorio.mjs`: 47 exercícios, 0 falhas;
  - `jogo.mjs`: 137 ok;
  - `conta.mjs`: 13 ok;
  - `acessibilidade.mjs`: axe sem nenhum problema em computador, iPhone 13 e 320 px, PT e EN;
  - `ementa.mjs`: ok;
  - `sobreposicao.mjs`: 518 ok, 0 falhas.

## Pendências

- Computador: o retorno (cerca de 1.320 px), a mesa do projeto e o certificado (1.411 px) passam de 1,4 tela. Não era meta.
- No computador de 1.600 px, o leitor de fonte é uma coluna de ~240 px. Nada fica cortado; a pasta pode ganhar largura acima de 1.440 px.
- O hífen opcional depende do navegador: no rótulo "Fonte desatualizada" ele é explícito (U+00AD), sem dicionário de hifenização.
- Falta conferir com leitor de tela real (NVDA e VoiceOver).

---

## Histórico: rodada 7

Resposta à crítica `capturas/critica-jogo-r5.md` (feita sobre as capturas r6; veredito REPROVADO por uma regressão no leitor de fonte do computador). As capturas novas estão em `capturas/r7/`, com os mesmos nomes da r6, mais 10 capturas:
- `celular-*-15c-laboratorio-revisar-fonte-trecho`: a folha aberta **depois** de tocar no trecho 1;
- `computador800-*` e `computador1600-*`: a 15b em 800 e 1.600 px, com a F1 (timbrado, longa) e a F3 (fita, curta).

São 110 PNG no total.

### Altura das telas internas no celular (px CSS, meta ≤1.266 = 1,5 × 844)

Todas as telas internas cabem na meta, nos dois idiomas. A maior tem 1.258 px. A folha da fonte é fixa e não aumenta a rolagem. A capa (2.850 / 2.828) é a vitrine e fica fora da meta.

| Tela | PT | EN |
|---|---:|---:|
| 04 lição | 1.162 | 1.139 |
| 05 retorno erro | 1.160 | 1.160 |
| 06 retorno acerto | 1.201 | 1.225 |
| 07 pedido | 1.224 | 1.212 |
| 08 pedido aprovado | 1.206 | 1.203 |
| 09 contrafactual | 1.203 | 1.225 |
| 10 contrafactual aprovado | 983 | 983 |
| 11 incidente | 1.085 | 1.047 |
| 12 incidente aprovado | 1.015 | 993 |
| 13 rubrica | 1.220 | 1.253 |
| 14 rubrica aprovada | 1.006 | 1.006 |
| 15 revisar | 1.211 | 1.193 |
| 15b revisar, fonte aberta | 1.211 | 1.193 |
| 16 revisar aprovado | 1.136 | 1.145 |
| 17 fim de mundo | 823 | 779 |
| 18 projeto abertura | 1.030 | 1.007 |
| 19 mesa de pedido | 1.223 | 1.249 |
| 20 reviravolta | 1.246 | 1.207 |
| 21 reviravolta UV | 1.246 | 1.226 |
| 22 assinatura | 1.206 | 1.258 |
| 23 parecer | 1.175 | 1.119 |
| 24 certificado | 1.257 | 1.237 |

### Os 7 itens de "O que falta" (crítica r5)

1. **Leitor de fonte no computador (N1).** O cabeçalho do leitor deixou de ser flex lado a lado. No computador ele vira coluna:
   - o título ocupa a largura toda do leitor (82–86%; o resto é o recuo do papel);
   - "Fechar a fonte / Close the source" vem logo abaixo do título, inteiro e dentro do leitor.

   O "Closethe source" vinha do espaço inicial de " the source", que some dentro de um botão flex; agora esse espaço é preservado (`white-space: pre`). Medido em 800, 1.280 e 1.600 px, PT e EN, nas fontes F1, F2 e F3. Capturas: `computador-*-15b`, `computador800-*`, `computador1600-*`.
2. **Teste `sobreposicao.mjs`.** O teste ganhou duas verificações.
   - **Genérica, de estouro horizontal**, em toda tela que o teste visita: mapa, lição, retorno, os 5 laboratórios antes e depois de aprovar, leitor de fonte, fim de mundo, reviravolta, parecer e certificado. Falha quando:
     - uma linha de texto sai da tela ou de um ancestral que recorta (`overflow` diferente de `visible`);
     - um botão tem texto maior que a própria caixa.

     Ficam de fora os trilhos de rolagem lateral feitos de propósito (`scroll-snap`) e o texto visualmente oculto.
   - **Do leitor de fonte**, em cada fonte aberta: o botão dentro da largura do leitor, o título com pelo menos 60% dessa largura e o rótulo do botão sem palavras grudadas. Roda em 800, 1.280 e 1.600 px, PT e EN.

   Conferido contra o código da r6: o teste novo acusa a regressão ("título espremido 81 de 220 px", "the source sai de rev-fontes", "Close" grudado) e os itens 3 a 5 abaixo.
3. **Altura da folha no celular (N3).** A folha passou a ter `height: auto; max-height: 55dvh`.
   - A F2 tem 216 px e a F3 tem 156 px, sem papel vazio.
   - Só a F1, que é longa, chega ao teto (365 px) e rola por dentro.

   Enquanto a folha está aberta, o piso (balão e botões) fica escondido, para não aparecer atrás do topo de uma folha curta. Ele volta ao fechar a fonte. O teste confere a folha de baixo com no máximo 55% e no máximo 40 px de papel no pé quando ela não rola.
4. **Canetas com a folha aberta (N2).** Tocar num trecho com a folha aberta faz duas coisas:
   - a folha baixa para no máximo 38%;
   - a página rola até o pé das canetas ficar 8 px acima da folha, mostrando também o começo do trecho quando cabe.

   Resultado: **8 de 8 canetas visíveis** nas F1, F2 e F3, PT e EN. Isso vale no teste e nas capturas `celular-*-15c`.
5. **"Fechar ×" na folha fita (N4).** A fita adesiva passou a ter posição absoluta (antes era `float`), e o botão ganhou `margin-left: auto`. O botão fica em x 298–380 nas três folhas. O teste confere que ele encosta à direita.
6. **Filete do timbrado (N5).** No celular, o filete lilás desceu para o pé do cabeçalho da folha, abaixo do título, e não passa mais pelo selo "F1". O teste confere que o selo termina acima do filete.
7. **Palavras e números sozinhos (N6).**
   - "peso&nbsp;30 / weight&nbsp;30", "90&nbsp;de&nbsp;100 / 90&nbsp;out&nbsp;of&nbsp;100", "a&nbsp;partir&nbsp;de&nbsp;80 / pass&nbsp;from&nbsp;80" e "caso&nbsp;novo / new&nbsp;case" ficam juntos (`&nbsp;` no texto da interface). O mesmo vale para os outros "N de 100", "precisa de N" e "Fontes abertas: N de K", e para o ano da data do certificado.
   - O selo do ato II no EN virou "Foundations": no computador os seis rótulos ficam numa linha, com mais espaço entre eles. O nome do ato no mapa continua "Lay foundations".
   - Varredura no resto do jogo:
     - `text-wrap: pretty` nos parágrafos, itens, legendas e rótulos;
     - `balance` nas linhas centralizadas (nota do parecer, marca da missão, resumo);
     - todo texto de conteúdo (`rico`) prende a última palavra curta (até 6 letras) à anterior.

     Isso resolveu também "não prova / nada", "custa / ponto." e "cons of / each.".
   - O script de capturas agora lista as palavras sozinhas que sobram. As restantes são:
     - linhas de cartões com estrutura própria (como "Literacy / OK");
     - o número do decreto na aba da fonte;
     - uma URL entre parênteses;
     - a legenda da certeza recolhida, que fica visualmente oculta.

### Testes

- Os geradores com `--conferir` estão em dia, e `conferir_respostas.py` dá ok.
- Resultados:
  - `testes/laboratorio.mjs`: 47 exercícios, 0 falhas;
  - `jogo.mjs`: 137 ok;
  - `conta.mjs`: 13 ok;
  - `acessibilidade.mjs`: axe sem nenhum problema em computador, iPhone 13 e 320 px, PT e EN;
  - `ementa.mjs`: ok;
  - `sobreposicao.mjs`: 416 ok.

### Pendências

- Computador: o retorno (cerca de 1.320 px), a mesa do projeto e o certificado (1.411 px) passam de 1,4 tela. Não era meta.
- No computador, a F1 é longa e rola dentro da pasta, que é fixa na tela. O botão de fechar fica no alto e o Esc também fecha.
- Enunciados cortados em 3 linhas dependem do "Ler tudo". Falta conferir com leitor de tela real (NVDA e VoiceOver).

---

## Histórico: rodada 6

Resposta à crítica `capturas/critica-jogo-r4.md` (feita sobre as capturas r5; veredito REPROVADO, a um passo da aprovação). As capturas novas estão em `capturas/r6/`, com o mesmo padrão e os mesmos nomes da r5: 25 por conjunto, 100 no total. Uma mudança: no celular, a `15b` agora mostra a tela como a pessoa a vê (844 px de altura, com a folha da fonte fixa embaixo), e não mais a página inteira a partir do topo.

### Altura das telas internas no celular (px CSS, meta ≤1.266 = 1,5 × 844)

Todas as telas internas cabem na meta, nos dois idiomas. A maior tem 1.258 px. A 15b não muda a altura da página: a folha da fonte é fixa e não acrescenta rolagem.

| Tela | PT | EN |
|---|---:|---:|
| 04 lição | 1.162 | 1.139 |
| 05 retorno erro | 1.160 | 1.160 |
| 06 retorno acerto | 1.201 | 1.225 |
| 07 pedido | 1.224 | 1.212 |
| 08 pedido aprovado | 1.206 | 1.203 |
| 09 contrafactual | 1.203 | 1.225 |
| 10 contrafactual aprovado | 983 | 983 |
| 11 incidente | 1.085 | 1.047 |
| 12 incidente aprovado | 1.015 | 993 |
| 13 rubrica | 1.220 | 1.253 |
| 14 rubrica aprovada | 1.006 | 1.006 |
| 15 revisar | 1.211 | 1.193 |
| 15b revisar, fonte aberta | 1.211 | 1.193 |
| 16 revisar aprovado | 1.136 | 1.145 |
| 17 fim de mundo | 823 | 779 |
| 18 projeto abertura | 1.030 | 1.007 |
| 19 mesa de pedido | 1.223 | 1.249 |
| 20 reviravolta | 1.246 | 1.207 |
| 21 reviravolta UV | 1.246 | 1.226 |
| 22 assinatura | 1.206 | 1.258 |
| 23 parecer | 1.175 | 1.119 |
| 24 certificado | 1.257 | 1.252 |

### Os 8 itens de "O que falta" (crítica r4)

1. **Retorno de acerto no celular (N1).** O carimbo de certeza fica numa linha só: corpo menor, `nowrap` e inclinação menor depois de batido. O link encurtou para "Outras opções" / "Other options" e tem 14 px fixos de distância do carimbo. Se faltar largura, o link desce para a linha de baixo e não passa por cima do carimbo.
2. **Painel de fonte no celular (N2).** A fonte abre como uma folha de baixo, fixa, com 55% da altura da tela, por cima do piso. Ao abrir, a página rola até a galé, e os trechos da folha atual (ou o trecho que está aberto) ficam visíveis acima da folha. Assim dá para comparar o trecho com a fonte sem decorar. A folha não é modal, então os trechos continuam tocáveis. A folha herda o papel da fonte:
   - **timbrado:** faixa lilás e filete no alto;
   - **recorte:** borda de cima rasgada;
   - **fita:** tarja escura e fita adesiva;
   - **ata:** pauta e margem vermelha.

   "Fechar ✕" fica no cabeçalho da folha, que acompanha a rolagem, e não sobra vazio no pé. O nome acessível continua "Fechar a fonte". No computador o leitor ganhou o mesmo papel e o mesmo cabeçalho.
3. **Fim de mundo no celular (N3).** A fita da próxima prova encurtou para "Acende: 02" / "Lit: 02". O nome do mundo só aparece no computador, e a fita não chega à pata do pica-pau nem ao selo OK.
4. **Mapa no computador (N4).** Os rótulos dos atos II e IV andaram 48 px (em 1600) para a direita, e o bico do Caio não toca mais em "ATO IV" / "ACT IV". O teste confere isso também com o Caio comemorando.
5. **Certificado no celular (N5).** O cabeçalho "Code Fauna · Lynx.ai · Redação Boreal" quebra em duas linhas antes da orelha da Lynx. A assinatura ficou 12 px mais longe dos rótulos dos selos.
6. **Parecer no celular (N6).** "15/15 ✓" e "25/25 ✓" ficam numa linha (`nowrap`). O nome do critério também cabe numa linha, sem partir a palavra.
7. **Reviravolta EN (N7).** O botão diz "Shine UV light" e, aceso, "UV on · turn off", numa linha (`nowrap`).
8. **Incidente no computador EN (N8).** O carimbo PASSOU/BARRADO (THROUGH/STOPPED) virou uma linha própria, no canto de cima do cartão. O título usa a largura toda: "The comma in the headline" ocupa 2 linhas.

### Teste novo: `testes/sobreposicao.mjs`

Detecta texto sobreposto a figuras e carimbos nas telas da crítica, em computador e iPhone 13, PT e EN. São 164 verificações.

**Como mede:**
- **Texto:** usa as caixas das linhas reais (Range), não a caixa do elemento.
- **Figuras (img):** conta só os pixels opacos da arte dentro da interseção. O retângulo transparente em volta da figura não conta.
- **Fitas e etiquetas:** usa a caixa inteira.

**O que confere:**
- **Retorno:** o carimbo de certeza numa linha e sem cruzar com o link.
- **Fim de mundo:** a fita longe do pica-pau e do selo.
- **Mapa:** os rótulos dos atos longe dos bichos.
- **Certificado:** o cabeçalho longe da Lynx, e a assinatura a pelo menos 8 px dos selos.
- **Parecer:** placar e nome numa linha, sem rolagem lateral.
- **Reviravolta:** o botão UV numa linha.
- **Incidente:** o carimbo fora do título, e o título sem ficar espremido.
- **Fonte no celular:** folha embaixo com cerca de 55% da tela, trecho 1 visível acima dela, "Fechar" no cabeçalho, papel da fonte, sem null.

Rodado contra o código da rodada 5, o teste falha em 27 verificações e pega os 8 itens. Com a rodada 6, passa sem falhas.

### Testes

- Os geradores com `--conferir` estão em dia, e `conferir_respostas.py` dá ok.
- Resultados:
  - `testes/laboratorio.mjs`: 47 exercícios, 0 falhas;
  - `jogo.mjs`: 137 ok;
  - `conta.mjs`: 13 ok;
  - `acessibilidade.mjs`: axe sem nenhum problema em computador, iPhone 13 e 320 px, PT e EN;
  - `ementa.mjs`: ok;
  - `sobreposicao.mjs`: 164 ok.

### Pendências

- Computador: o retorno (cerca de 1.320 px), a mesa do projeto e o certificado (cerca de 1.430 px) passam de 1,4 tela. Não era meta.
- A folha da fonte tem altura fixa (55%). Com uma fonte curta, sobra papel embaixo, mas a altura não muda de uma fonte para outra.
- Enunciados cortados em 3 linhas dependem do "Ler tudo". Falta conferir com leitor de tela real (NVDA e VoiceOver).

---

## Histórico: rodada 5

Resposta à crítica `capturas/critica-jogo-r3.md` (feita sobre as capturas r4, veredito REPROVADO, perto da aprovação). Capturas novas em `capturas/r5/`: 1280 × 900 e iPhone 13 (390 × 844), PT e EN, mesmos nomes da r4 e **uma a mais** por conjunto: `15b-laboratorio-revisar-fonte-aberta` (painel de fonte aberto). 25 por conjunto, 100 no total. Movimento reduzido; no celular a página inteira sai com o piso fixo no pé.

### Altura das telas internas no celular (px CSS, meta ≤1.266 = 1,5 × 844)

Todas as 22 telas internas (mais a 15b) cabem na meta, nos dois idiomas. A maior é 1.258 px. A capa (2.850 / 2.828) é a vitrine, fora da meta. Os mapas saem só com a seção.

| Tela | PT | EN |
|---|---:|---:|
| 04 lição | 1.162 | 1.139 |
| 05 retorno erro | 1.160 | 1.160 |
| 06 retorno acerto | 1.196 | 1.217 |
| 07 pedido | 1.224 | 1.212 |
| 08 pedido aprovado | 1.206 | 1.203 |
| 09 contrafactual | 1.203 | 1.225 |
| 10 contrafactual aprovado | 983 | 983 |
| 11 incidente | 1.085 | 1.047 |
| 12 incidente aprovado | 1.008 | 984 |
| 13 rubrica | 1.220 | 1.253 |
| 14 rubrica aprovada | 1.006 | 1.006 |
| 15 revisar | 1.211 | 1.193 |
| 15b revisar, fonte aberta | 1.211 | 1.193 |
| 16 revisar aprovado | 1.136 | 1.145 |
| 17 fim de mundo | 823 | 779 |
| 18 projeto abertura | 1.030 | 1.007 |
| 19 mesa de pedido | 1.223 | 1.249 |
| 20 reviravolta | 1.246 | 1.223 |
| 21 reviravolta UV | 1.246 | 1.226 |
| 22 assinatura | 1.206 | 1.258 |
| 23 parecer | 1.213 | 1.157 |
| 24 certificado | 1.244 | 1.239 |

### Os 14 itens da crítica r3

1. **Título do anexo (R1).** A borda serrilhada agora é feita em px, não em %, e o título tem margem própria; a fita "URGENTE/?" fica fora do texto.
2. **Fim de mundo PT (R2).** A contagem virou "MUNDO 01 · ✓ 6/6", numa linha. Botões "‹ Espelho" e "Prova 02 ›".
3. **Reviravolta antes da UV (R3).** O anexo virou um documento com linhas; o que só aparece com a luz é uma faixa em branco desenhada, sem vírgulas e espaços soltos.
4. **Palavras do caso no computador (R4).** Viraram etiquetas sanfonadas (a primeira aberta), sem degradê; o Lynx encolhe quando elas aparecem. O cartão vazio em EN era o 3º escondido sob o balão; agora todos aparecem.
5. **Mapa do celular (R5).** Rótulos dos atos com fundo e acima do fio da aurora; o "·" órfão do botão saiu.
6. **Rolagem ≤1,5 tela.** Ver a tabela. Feito com: título e cabeçalho mais curtos no celular, opções recolhidas depois da resposta (botão "Trocar a resposta"), enunciado e caso com 3 linhas e "Ler tudo", painel de fonte como folha por cima, mesa em 2 colunas, certificado compacto.
7. **Contrafactual (R6).** No celular, o veredito vem depois das duas provas.
8. **Botões em uma linha (R7).** Rótulos curtos e "prova" unificado: "Resposta 2/3 ›", "Par 1/2 ›", "Decisão ›", "Avaliar ›", "Ler a prova ›", "Assinar", "Registrar". No celular, "Pedir dica" vira "Dica". As capturas conferem que nenhum botão quebra linha nem sai da tela.
9. **Painel de fonte aberto (N1).** Capturas `15b`: fonte sem referência aberta, sem "null" nem "undefined" (conferido também pelo texto da página).
10. **Abas de trechos (N11).** "Trechos 1–3 / 4–6" viraram abas de pasta. No celular, as abas da bancada têm nome curto: "Prova", "Resp. 2", "Quadro", "Semana".
11. **Marta (R8) e "ao lado" (R9).** "Dra. Marta · diretora jurídica, Redação Boreal" em 18, 23 e 24 (EN "Dr. Marta · head of legal, Boreal Newsroom"). "Ao lado" virou "na nota da fonte" (PT e EN) em ato1, ato4 e m02_03.
12. **Peça sem papel (R10).** A peça-chave do componedor ganhou papel próprio.
13. **Rubrica no computador (R11).** Ficha mais larga (0,85 / 1,15); "peso" em #3b3f63 (contraste > 7:1); corpo de 17 px nos cartões e critérios.
14. **Desejáveis.** Fontes com forma própria (timbrado, recorte, fita, ata) e notas como abas de fichário (R13); faixa da ficha de balcão como selo de certificado, com textos mais curtos e o botão de imprimir dentro dela (R12); incidente com o Caio no canto e 3 cartões por vez (R14); piso do computador com balão ao lado do Lynx (R15).

### Testes

- Geradores com `--conferir` em dia e `conferir_respostas.py` ok.
- `testes/laboratorio.mjs` (47 exercícios, 0 falhas), `jogo.mjs` (137 ok), `conta.mjs` (13 ok), `acessibilidade.mjs` (axe: nenhum problema, inclusive 320 px) e `ementa.mjs`.
- O ajudante dos testes toca em "Trocar a resposta" quando as opções estão recolhidas e fecha o painel de fonte depois de ler.

### Pendências

- Computador: retorno (1.314–1.340 px), mesa do projeto (1.272–1.297) e certificado (1.429) passam de 1,4 tela de 900; não era meta, mas dá para enxugar.
- No celular, a galé do revisar vem antes da pasta de fontes, e a fonte abre por cima; vale um teste com quem usa o jogo de fato.
- Enunciados e casos cortados em 3 linhas no celular dependem do "Ler tudo"; conferir com leitor de tela real (NVDA e VoiceOver).
- Arrastar peças e cartazes (hoje é tocar, que é acessível).

## Pendências de acabamento (crítica r7, para depois do lançamento)

O jogo foi publicado com aprovação do dono antes desta rodada. Ficam anotados, para telas de 320 a 360 px:

1. Pasta das fontes em 320 px: títulos das abas quebram letra a letra ("Entrevist/a", "Newsroo/m"). Coluna única abaixo de 360 px ou `hyphens: auto`.
2. Mapa em 320 px PT: "ESPELHO DA EDIÇÃO · Nº 12" invade "FECHAMENTO 04:12". Deixar o cabeçalho quebrar em duas linhas.
3. Rótulo de progresso do projeto cortado sem reticências em 320/360 ("ABERTURA · DECI"); "Code Fauna" não some no cabeçalho de foco abaixo de 359 px.
4. A regra que prende a última palavra juntou "Newsroom” column" e parte "colum/n" em 320 EN. Não aplicar em cartões, abas e canetas.
5. Com a folha de fonte aberta em 320×568, só 6 ou 7 das 8 canetas ficam visíveis.
6. "Fonte desatua-/lizada" hifeniza sem necessidade em 1280 px.
7. Selo de custo "≈ 1,500 / tokens" em duas linhas em 320: `nowrap`.
8. URL partida no meio ("feriad/o-8-dezembro") na tela 13: `<wbr>` depois de "/".
9. `sobreposicao.mjs` passar a rodar também em 320×568 e 360.

Crítica completa: `/mnt/project-files/lynx-ai/capturas/critica-jogo-r7.md` (arquivos do projeto).
