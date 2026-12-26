# Auditoria de UI/UX · Lynx.ai (rodada 6)

Resposta à crítica `capturas/critica-jogo-r4.md` (feita sobre as capturas r5; veredito REPROVADO, a um passo da aprovação). As capturas novas estão em `capturas/r6/`, com o mesmo padrão e os mesmos nomes da r5: 25 por conjunto, 100 no total. Uma mudança: no celular, a `15b` agora mostra a tela como a pessoa a vê (844 px de altura, com a folha da fonte fixa embaixo), e não mais a página inteira a partir do topo.

## Altura das telas internas no celular (px CSS, meta ≤1.266 = 1,5 × 844)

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

## Os 8 itens de "O que falta" (crítica r4)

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

## Teste novo: `testes/sobreposicao.mjs`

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

## Testes

- Os geradores com `--conferir` estão em dia, e `conferir_respostas.py` dá ok.
- Resultados:
  - `testes/laboratorio.mjs`: 47 exercícios, 0 falhas;
  - `jogo.mjs`: 137 ok;
  - `conta.mjs`: 13 ok;
  - `acessibilidade.mjs`: axe sem nenhum problema em computador, iPhone 13 e 320 px, PT e EN;
  - `ementa.mjs`: ok;
  - `sobreposicao.mjs`: 164 ok.

## Pendências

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
