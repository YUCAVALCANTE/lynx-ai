# Acessibilidade · Lynx.ai

Meta: WCAG 2.2 nível AA, no jogo, na ementa, nas aulas e na 404.

- **Testes automáticos** (rodam no CI): `testes/acessibilidade.mjs` passa o axe-core (WCAG 2.0, 2.1 e 2.2 A/AA e boas práticas) em todas as telas do jogo (capa e espelho, ajustes, mundo, caderno, selos, certificado, revisão, “Já sei um pouco”, abertura da missão, cada tipo de pergunta e de laboratório, com aviso, erro e acerto) e do projeto final (dossiê fechado, abertura, aviso, cada laboratório, reviravolta, decisão revista, limitação com campo de texto, parecer e certificado emitido), no computador (1280 px), no iPhone 13 e em 320 px, **em português e em inglês**, com e sem movimento; mais a ementa, as aulas (índice, mundo e aula de missão) e a 404. Também confere rolagem lateral e alvos de pelo menos 24 px. Resultado em 26/12/2026: **395 telas auditadas, zero problemas**. `testes/ementa.mjs` faz o mesmo na ementa (PT e EN, zero problemas).
- **Idioma**: `<html lang>` muda para `pt-BR` ou `en` com o idioma do jogo; o botão do topo mostra o outro idioma (“EN”) com `aria-label` “EN, English”; nas aulas, o resumo em inglês fica numa `section lang="en"`. Nomes em inglês dentro do português (os mundos) levam `lang="en"`.
- **Projeto final**: o parecer não depende de cor (✓, ! e × antes de cada passo, as etiquetas “essencial” e “crítica” em texto, a nota em número e por dimensão); o campo da limitação tem rótulo, contador de caracteres ligado por `aria-describedby` e aviso em `role="status"`; a nota é anunciada no fim.
- **Teclado em tudo**: alternativas, carimbos de certeza, peças da mesa, marcas de revisão, carimbos da rubrica e do contrafactual são `input` nativos (rádio ou caixa) dentro de `label`, com foco visível de 3 px. O piso de botões fixo não esconde o foco (`scroll-padding`).
- **Nunca só a cor**: escolhida leva “✓ escolhida”; certo e errado levam o carimbo “✓ OK” ou “✗” e texto; incidente “Barrado” ou “Passou”; caso que falhou, borda tracejada e “✗”; marcas de revisão têm símbolo e nome; a afirmação a conferir tem rótulo escondido para leitor de tela.
- **Provas do espelho**: cada uma tem um resumo em texto (ato, mundo, tema e situação: em revisão, concluído ou retido); a arte da cena tem descrição; os bichos e a Lynx que aponta a prova da vez são decorativos (`aria-hidden`).
- **320 px**: com o botão de idioma, o topo encolhe o “‹ Code Fauna” para a seta (o nome continua no `aria-label`) e nada rola de lado.
- **Movimento**: respiração e trocas de pose dos bichos param com “reduzir movimento” do sistema ou com o ajuste “Animações”.
- **Ajustes**: texto maior, mais contraste, animações, sons e métricas.
- Testes com pessoas e tecnologias assistivas ainda são necessários antes de declarar conformidade total.
