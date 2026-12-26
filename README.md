# Lynx.ai

**Pense com a IA. Decida por você.**

Na Redação Boreal, nada vai para a página sem passar pela prova, e a IA ajuda, mas também inventa com toda a confiança. Com a lince Lynx, editora-chefe, o pica-pau Caio (aprendiz) e a alce Dra. Marta (diretora jurídica), você aprende a pedir à IA com objetivo e critérios, dar o contexto certo, conferir números e fontes, proteger dados e decidir o que publicar.

- Jogo: https://yucavalcante.com/lynx-ai/
- Ementa: https://yucavalcante.com/lynx-ai/ementa/
- Aulas abertas (leitura sem JavaScript): https://yucavalcante.com/lynx-ai/aulas/
- Documento de design: [GDD do Lynx.ai](https://github.com/YUCAVALCANTE/code-fauna/blob/main/docs/gdd/lynx-ai.md), no repositório da [Code Fauna](https://yucavalcante.com/code-fauna/).

O jogo tem 12 mundos (as provas do **espelho da edição**) em 4 atos (Descobrir, Fundamentar, Investigar, Entregar), com 3 missões cada: 36 missões, todas com laboratório. Depois delas vem o **projeto final**, “Um fluxo de trabalho com IA que se defende”, e o **certificado** verificável. Carga estimada: cerca de 16 horas.

- **Português e inglês** em tudo (interface, conteúdo, laboratórios, projeto, certificado). O idioma vem de `?lang=pt|en`, depois da escolha feita em qualquer jogo da Code Fauna (chave `code-fauna-idioma` no navegador), depois do idioma do navegador; o botão PT/EN no topo e os Ajustes trocam e guardam.
- **Projeto final** (`ferramentas/projeto_final.py`, `js/jogo/projeto.js`): um caso inédito da Redação Boreal, o Boletim da Água de um consórcio (fictício) que abastece uma cidade no Brasil e outra em Portugal. Nove decisões sem dicas (tarefa e critério, ferramenta, contexto, a mesa de pedido com bateria de casos, dados, a revisão contra a fonte, aprovação, transparência e avaliação contínua), uma **reviravolta** depois da decisão 5 (um anexo com instrução escondida, testado no laboratório de incidente) que faz rever as decisões 3 e 5 e, no fim, a assinatura: uma limitação do fluxo, escolhida e explicada com as próprias palavras. A Dra. Marta dá a nota de 0 a 100 nas dimensões **Reconhecer, Aplicar, Transferir e Avaliar**; aprova com **80**, sem escolha crítica e com a bateria, a revisão, a reviravolta e a limitação cumpridas. Dá para refazer; vale a melhor nota.
- **Certificado**: com as 36 missões e o projeto aprovado. Com a conta Code Fauna, o banco confere o progresso (`emitir_certificado('ai', nome)`, sigla **LNX**, mínimo 37 itens em `progresso_ai.dados.missoes`) e devolve um código `CF-LNX-…` com QR, validável por qualquer pessoa. Sem conta, o certificado aparece sem código.

## Como o jogo é feito

- Sem build: HTML, CSS e módulos JavaScript (`js/jogo/`), servidos como estão. CSP sem script nem estilo inline.
- Conteúdo bilíngue escrito em Python (`ferramentas/ato*.py` e `ferramentas/projeto_final.py`, com as funções de `ferramentas/conteudo.py`; cada texto é `L(pt, en)`) e gerado em `conteudo/jogo.json`. A referência das funções está em [`ferramentas/LEIAME-CONTEUDO.md`](ferramentas/LEIAME-CONTEUDO.md).
- Laboratórios (mesa de pedido, prova de revisão, rubrica, incidente e contrafactual): a interface em `js/jogo/laboratorio.js` e as regras, puras e testadas, em `js/jogo/lab-regras.js`.
- Arte (prensa tipográfica com hot-stamping, rodada r8 aprovada): `img/` (a cena sem a Lynx, com a `lynx-aponta` posta pelo jogo junto da prova da vez; bichos, retratos, papel em ladrilho, ícones dos mundos e as provas limpas) e `fontes/` (Newsreader, IBM Plex Mono e Atkinson Hyperlegible, licença em `fontes/LICENCA-FONTES.txt`). As provas do espelho usam o papel da arte (`img/prova-*-limpa.webp`) com número, ato, ícone, nome e carimbos em HTML (`js/jogo/provas.js`).
- Progresso no navegador (`lynx-ai:v1`) e, com a conta Code Fauna opcional, na tabela `progresso_ai` do Supabase (`supabase/esquema.sql`: RLS, grant a `authenticated`, as travas de `certificado_cursos` e `eventos` refeitas sem derrubar outro jogo, e o curso `ai`/LNX com mínimo 37). Rode o arquivo no SQL Editor do projeto; pode rodar de novo.
- Páginas para busca e leitura sem JavaScript: `index.html` (texto real, JSON-LD `Course` bilíngue, `hreflang`, canonical e og:image próprias), `aulas/` (índice, uma página por mundo e **uma aula por missão** em `aulas/<missão>/`, com “Jogar esta aula” e resumo em inglês), `ementa/` e `404.html`, todas com CSP e o contador comum `/code-fauna/js/medicao.js`.

## Gerar e testar

```sh
python3 ferramentas/gerar_conteudo.py      # conteudo/jogo.json
python3 ferramentas/conferir_respostas.py  # posição e tamanho da alternativa certa (PT e EN)
python3 ferramentas/gerar_pagina.py        # index.html do jogo
python3 ferramentas/gerar_aulas.py         # aulas/
python3 scripts/gerar.py                   # ementa/
python3 ferramentas/gerar_selos.py         # img/selos/
node testes/laboratorio.mjs                # regras dos laboratórios
```

Cada gerador aceita `--conferir` (falha se o arquivo estiver desatualizado). Para os testes no navegador (precisam de `playwright` e `axe-core`):

```sh
mkdir -p code-fauna/js && printf '' > code-fauna/js/medicao.js
python3 -m http.server 8765 &
node testes/jogo.mjs http://localhost:8765/            # as 36 missões, o projeto final (reprovado e aprovado), o certificado e o inglês
node testes/conta.mjs http://localhost:8765/
node testes/acessibilidade.mjs http://localhost:8765/
node testes/sobreposicao.mjs http://localhost:8765/    # texto sobre figuras e carimbos (computador e celular, PT e EN)
node testes/ementa.mjs http://localhost:8765/ementa/
```

O CI (`.github/workflows/testes.yml`) roda tudo isso em todo PR e em todo envio para a `main`. Também vale rodar `python3 ferramentas/seguranca.py` do repositório da Code Fauna na pasta do jogo.

## Licenças

Código sob AGPL-3.0 (`LICENSE`); conteúdo educacional e arte sob CC BY-NC-SA 4.0 (`LICENSE-CONTEUDO`). Nome e logo seguem a política de marca da Code Fauna.
