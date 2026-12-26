# Acessibilidade · Lynx.ai

Meta: WCAG 2.2 nível AA, no jogo, na ementa, nas aulas e na 404.

- **Testes automáticos** (rodam no CI): `testes/acessibilidade.mjs` passa o axe-core (WCAG 2.0, 2.1 e 2.2 A/AA e boas práticas) em todas as telas do jogo (capa e espelho, mundo, caderno, selos, certificado, revisão, “Já sei um pouco”, projeto, abertura da missão, cada tipo de pergunta e de laboratório, com aviso, erro e acerto), no computador (1280 px), no iPhone 13 e em 320 px, com e sem movimento. Também confere rolagem lateral e alvos de pelo menos 24 px. `testes/ementa.mjs` faz o mesmo na ementa.
- **Teclado em tudo**: alternativas, carimbos de certeza, peças da mesa, marcas de revisão, carimbos da rubrica e do contrafactual são `input` nativos (rádio ou caixa) dentro de `label`, com foco visível de 3 px. O piso de botões fixo não esconde o foco (`scroll-padding`).
- **Nunca só a cor**: escolhida leva “✓ escolhida”; certo e errado levam o carimbo “✓ OK” ou “✗” e texto; incidente “Barrado” ou “Passou”; caso que falhou, borda tracejada e “✗”; marcas de revisão têm símbolo e nome; a afirmação a conferir tem rótulo escondido para leitor de tela.
- **Provas do espelho**: cada uma tem um resumo em texto (ato, mundo, tema e situação: em revisão, concluído, retido ou em breve); a arte da cena tem descrição; os bichos são decorativos (`aria-hidden`).
- **Movimento**: respiração e trocas de pose dos bichos param com “reduzir movimento” do sistema ou com o ajuste “Animações”.
- **Ajustes**: texto maior, mais contraste, animações, sons e métricas.
- Testes com pessoas e tecnologias assistivas ainda são necessários antes de declarar conformidade total.
