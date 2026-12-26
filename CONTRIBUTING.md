# Como contribuir

1. Abra uma issue contando o que quer mudar (erro de conteúdo, acessibilidade, ideia de missão).
2. Faça um fork, crie uma branch com nome descritivo e mande um pull request para a `main`.
3. Missões ficam em `ferramentas/ato*.py` (a referência das funções está em `ferramentas/LEIAME-CONTEUDO.md`); depois de editar, rode `python3 ferramentas/gerar_conteudo.py`, `python3 ferramentas/conferir_respostas.py`, `node testes/laboratorio.mjs`, `python3 ferramentas/gerar_pagina.py`, `python3 ferramentas/gerar_aulas.py` e `python3 scripts/gerar.py`. Nunca edite `conteudo/jogo.json`, `index.html`, `aulas/` ou `ementa/` à mão.
4. Rode os testes do README com a página servida localmente. O check `conteudo` do CI precisa passar.

Regras de conteúdo: todo texto em português; casos da Redação Boreal fictícios e casos reais só com data e fonte; cada exercício com duas dicas e o porquê de cada alternativa; a alternativa certa gira de posição e não pode ser a mais longa com frequência (`conferir_respostas.py`); cor nunca como único sinal; linguagem simples, para quem nunca estudou IA. O currículo segue o GDD do Lynx.ai no hub da Code Fauna: mudanças de currículo começam lá.

Ao contribuir, você concorda em licenciar o código sob AGPL-3.0 e o conteúdo sob CC BY-NC-SA 4.0.
