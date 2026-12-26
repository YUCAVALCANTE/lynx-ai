# Lynx.ai

**Pense com a IA. Decida por você.**

Na Redação Boreal, nada vai para a página sem passar pela prova, e a IA ajuda, mas também inventa com toda a confiança. Com a lince Lynx, editora-chefe, o pica-pau Caio (aprendiz) e a alce Dra. Marta (diretora jurídica), você aprende a pedir à IA com objetivo e critérios, dar o contexto certo, conferir números e fontes, proteger dados e decidir o que publicar.

- Jogo: https://yucavalcante.com/lynx-ai/
- Ementa: https://yucavalcante.com/lynx-ai/ementa/
- Aulas abertas (leitura sem JavaScript): https://yucavalcante.com/lynx-ai/aulas/
- Documento de design: [GDD do Lynx.ai](https://github.com/YUCAVALCANTE/code-fauna/blob/main/docs/gdd/lynx-ai.md), no repositório da [Code Fauna](https://yucavalcante.com/code-fauna/).

O jogo tem 12 mundos (as provas do **espelho da edição**) em 4 atos (Descobrir, Fundamentar, Investigar, Entregar), com 3 missões cada. O primeiro mundo está escrito; os outros aparecem no espelho como “Em breve” e entram aos poucos, junto com o projeto final e o certificado.

## Como o jogo é feito

- Sem build: HTML, CSS e módulos JavaScript (`js/jogo/`), servidos como estão. CSP sem script nem estilo inline.
- Conteúdo escrito em Python (`ferramentas/ato*.py`, com as funções de `ferramentas/conteudo.py`) e gerado em `conteudo/jogo.json`. A referência das funções está em [`ferramentas/LEIAME-CONTEUDO.md`](ferramentas/LEIAME-CONTEUDO.md).
- Laboratórios (mesa de pedido, prova de revisão, rubrica, incidente e contrafactual): a interface em `js/jogo/laboratorio.js` e as regras, puras e testadas, em `js/jogo/lab-regras.js`.
- Arte: `img/` (cena, bichos, retratos, papel, ícones dos mundos) e `fontes/` (Newsreader, IBM Plex Mono e Atkinson Hyperlegible, licença em `fontes/LICENCA-FONTES.txt`). As provas do espelho são HTML e CSS (`js/jogo/provas.js`).
- Progresso no navegador (`lynx-ai:v1`) e, com a conta Code Fauna opcional, na tabela `progresso_ai` do Supabase (`supabase/esquema.sql`).

## Gerar e testar

```sh
python3 ferramentas/gerar_conteudo.py      # conteudo/jogo.json
python3 ferramentas/conferir_respostas.py  # posição e tamanho da alternativa certa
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
node testes/jogo.mjs http://localhost:8765/
node testes/conta.mjs http://localhost:8765/
node testes/acessibilidade.mjs http://localhost:8765/
node testes/ementa.mjs http://localhost:8765/ementa/
```

O CI (`.github/workflows/testes.yml`) roda tudo isso em todo PR e em todo envio para a `main`.

## Licenças

Código sob AGPL-3.0 (`LICENSE`); conteúdo educacional e arte sob CC BY-NC-SA 4.0 (`LICENSE-CONTEUDO`). Nome e logo seguem a política de marca da Code Fauna.
