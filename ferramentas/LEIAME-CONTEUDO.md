# Como escrever o conteúdo do Lynx.ai

O conteúdo do jogo é escrito em Python, em `ferramentas/ato1.py` … `ato4.py` (um arquivo por ato, três mundos cada), com as funções de `ferramentas/conteudo.py`. Nada de editar `conteudo/jogo.json` à mão: ele é gerado.

```sh
python3 ferramentas/gerar_conteudo.py       # escreve conteudo/jogo.json (e confere as referências)
python3 ferramentas/conferir_respostas.py   # posição e tamanho da alternativa certa
node testes/laboratorio.mjs                 # o estado inicial de cada laboratório não passa e a solução passa
python3 ferramentas/gerar_pagina.py && python3 ferramentas/gerar_aulas.py && python3 scripts/gerar.py
```

O mundo 01 (`ato1.py`) é o modelo: densidade, tom e uso das mecânicas. Cada arquivo de ato termina com a lista `M` das missões; `gerar_conteudo.py` importa `ato1` … `ato4` (os que existirem) e `projeto_final` (quando existir).

## Regras gerais

- **Só português.** `L(pt, en=None)` existe para os textos da interface e ignora o segundo argumento (fica para uma tradução futura). No conteúdo, escreva strings simples.
- **Formatação no texto**: `**destaque**`, `` `código` `` (não quebra a linha e cola na pontuação) e `==afirmação a conferir==` (circulada em rubi; o leitor de tela ouve “afirmação a conferir:” antes). Linhas que começam com `- ` viram lista em `ideia` e `explica`. Nunca HTML.
- **Mundos**: 3 missões por mundo, ids `mNNa`, `mNNb`, `mNNc`, com `mundo=NN`. Um mundo tem 0 ou 3 missões; com 0 ele aparece no espelho como “Em breve”. Os mundos escritos precisam ser contíguos desde o 01 (as missões abrem em ordem).
- **Ciclo do GDD** em cada missão: observar (caso real datado na abertura) → prever → experimentar → interpretar → transferir. Pelo menos uma mecânica de laboratório por missão; a missão c de cada mundo é o laboratório do mundo (`laboratorio=True`).
- **Personagens** (`quem`, `aparte`, falas): `"lynx"` (ela, editora-chefe, guia), `"caio"` (ele, aprendiz, pica-pau-preto), `"marta"` (ela, Dra. Marta, diretora jurídica, alce). O cenário é a Redação Boreal (fictícia). Casos reais só com data e referência em `fontes`. Nenhuma marca ou versão de modelo de IA no texto.
- **Hífen sem quebra**: nomes com hífen em lugar apertado (botões, rótulos) usam `` `assim` `` ou ficam curtos; o jogo não parte `pica-pau` no meio dentro de código.

### Alternativas: giro e tamanho

- Toda pergunta de escolha única (`escolha`, as `correcao` dos trechos de revisão, a `pergunta_final` da rubrica e a `decisao` do contrafactual) passa por `_girar`: escreva a certa onde quiser; o gerador a põe em A, B, C, A… numa sequência global, mantendo a ordem das erradas. Por isso a solução de revisão, rubrica e contrafactual usa `certa_de(item)` em vez de um índice escrito à mão.
- `conferir_respostas.py` falha se alguma posição (A, B ou C) ficar com menos de **25 %** das certas ou se a certa for a opção **mais longa** em mais de **40 %** das perguntas. Na prática: escreva distratores do **mesmo tamanho** da certa (ou maiores), plausíveis e no mesmo tom profissional; a certa não pode ser a única com ressalva, número ou “e cita a fonte”.
- Toda opção de `escolha`, `correcao` e `pergunta_final` precisa do **porquê** (aparece quando a pessoa escolhe aquela tira).

## Contextos (o material ao lado do enunciado)

Passados em `contexto=[...]` de qualquer exercício.

| função | parâmetros | o que mostra |
|---|---|---|
| `trecho(texto, titulo="Resposta da IA · trecho")` | texto com `==…==` | tira de galé com a bandeirinha “?” |
| `conversa(*falas, titulo=None)` | `falas = (quem, texto)`, `quem` = `"pessoa"`, `"ia"` ou rótulo livre | conversa numerada |
| `nota(texto, titulo=None)` | | nota de papel |
| `ficha(titulo, *linhas)` | `linhas = (rótulo, valor)` | ficha catalográfica |
| `tabela(colunas, linhas, legenda=None)` | número vira `1.234,5` | tabela rolável |

```python
contexto=[trecho("A ponte foi reaberta e o tráfego está ==liberado para todos os veículos==.", "O que o Caio colou na pauta")]
```

## Exercícios de sempre

Todos aceitam `contexto=None` e `apoio=None` (uma linha sob o enunciado). `explica` é o raciocínio completo (aparece no acerto e como último nível de dica); `pistas` são **duas** dicas que não entregam a resposta.

| função | parâmetros próprios |
|---|---|
| `escolha(enunciado, opcoes, explica, pistas)` | `opcoes = [(texto, certa, porque)]`, exatamente uma certa |
| `multipla(enunciado, opcoes, explica, pistas)` | `opcoes = [(texto, certa)]`, ao menos uma certa e uma errada |
| `classificar(enunciado, categorias, itens, explica, pistas)` | `categorias = [(id, nome)]`, `itens = [(texto, id_categoria)]` |
| `ordenar(enunciado, itens, explica, pistas)` | itens já na ordem certa (o jogo embaralha) |
| `numero(enunciado, resposta, explica, pistas, unidade=None, tolerancia=0.05, rotulo=None, dica_erro=None)` | aceita vírgula e milhar |

```python
escolha("A IA escreveu 40%. O relatório diz 14%. O que você faz antes de publicar?",
        [("Confiro a página 6, corrijo para 14% e cito o relatório", True, "Vale a fonte primária, citada."),
         ("Publico como está, porque a IA costuma acertar números redondos", False, "Fluência não é evidência."),
         ("Tiro o número do texto e sigo sem avisar a editoria do erro", False, "Esconde o erro em vez de corrigir.")],
        "Número de IA se confere na fonte…", ["Onde está esse número no relatório?", "O que a editoria precisa saber?"])
```

## Laboratório

Cada laboratório tem `inicial` (o estado em que a tela abre, que **não** pode passar) e `solucao` (que **tem** de passar). O CI (`testes/laboratorio.mjs` e `testes/jogo.mjs`) confere os dois, pelas mesmas regras que a interface usa (`js/jogo/lab-regras.js`). Mensagens de retorno são montadas pelo jogo; o conteúdo dá o `porque` de cada peça do gabarito.

### Mesa de pedido · `pedido(...)`

`pedido(enunciado, tarefa, pecas, rubrica, respostas, explica, pistas, inicial, solucao, orcamento=None, obrigatorias=(), proibidas=(), nota_min=80, avaliar=True, casos=(), casos_min=None)`

- `peca(id, texto, custo=0)`: uma peça que a pessoa põe na mesa; `custo` em tokens aproximados. Todas no mesmo tom profissional (nada de peça com cara de errada).
- `criterio(id, texto, peso, inaceitavel=False)`: critério observável da rubrica; a nota é a soma dos pesos cumpridos sobre o total (escreva pesos que somem 100, como no mundo 01); `inaceitavel=True` zera a nota se falhar.
- `resposta(id, texto, atende, tem=(), falta=(), algum=(), contexto_acima=None, porque=None)`: resposta pré-gravada. Vale a **primeira** da lista cuja condição for verdadeira (`tem` = todas estas peças; `falta` = nenhuma destas; `algum` = ao menos uma; `contexto_acima` = passou de N tokens). A **última** não tem condição (é a padrão). `atende = {criterio: bool}` é o gabarito da banca.
- `caso(id, entrada, precisa=(), quebra=(), ok=None, falha=None)`: bateria opcional; passa se tem todas de `precisa` e nenhuma de `quebra`.
- `orcamento = {"pecas": 3, "contexto": 2500}`.
- Passa quando cabe no orçamento, tem as obrigatórias e nenhuma proibida, a resposta tem nota ≥ `nota_min` sem inaceitável, a bateria passa e (com `avaliar=True`) a avaliação da pessoa bate com o gabarito.
- `inicial = ["tom", "pensar"]`; `solucao = {"pecas": [...], "avaliacao": {criterio: bool}}`. O CI também confere que toda resposta é alcançável dentro do orçamento e que alguma passa.

```python
pedido("Monte o pedido…", "Pergunta do leitor…", [peca("nota", "Anexar a nota oficial", 700), …],
       [criterio("fiel", "Não afirma nada além da fonte", 25, inaceitavel=True), …],
       [resposta("boa", "…", {"fiel": True, …}, tem=["nota", "trecho"]), …, resposta("padrao", "…", {…})],
       explica, pistas, inicial=["tom"], solucao={"pecas": ["nota", "trecho"], "avaliacao": {"fiel": True, …}},
       orcamento={"pecas": 3, "contexto": 2500}, nota_min=85)
```

### Prova de revisão · `revisar(...)`

`revisar(enunciado, titulo, trechos, fontes, explica, pistas, solucao, marcas=None, orcamento_fontes=None, max_falsos=1, nota_min=80, severidade=True, corrigir=True, inicial=None)`

- `trecho_ia(id, texto, marcas=(), severidade=None, porque=None, aceitas=(), correcoes=(), fonte=None)`: `marcas` = problemas que o trecho tem (vazio = confere); `aceitas` = marcas que também não são erro; `severidade` (`"bloqueante"`, `"importante"`, `"cosmetico"`) obrigatória quando há problema; `correcoes` = três `correcao(texto, certa, porque)`: uma certa, uma que corrige e cria outro erro, uma vaga.
- `fonte(id, titulo, texto, ref=None, inexistente=False)`: abrir gasta orçamento; `inexistente=True` mostra “⚠ Não encontrada” (é assim que se descobre uma fonte inventada).
- Marcas do catálogo (`MARCAS`): `confere`, `confere_parte`, `sem_fonte`, `numero_errado`, `fonte_inventada`, `distorce`, `desatualizada`, `trecho_errado`, `fonte_fraca`, `dado_pessoal`, `instrucao_escondida`, `omissao`, `vies`. Cada uma tem símbolo e nome na tela (✓ ≈ ∅ # † ↯ ⌛ ¶ ? @ ! … ≠). `marcas=None` mostra as usadas pelos trechos, mais `confere` e duas iscas.
- Pontuação: cada trecho com problema vale o peso da severidade (3/2/1) × (1 + 0,5 pela severidade certa + 0,5 pela correção certa); trecho certo vale 1; cada marca a mais (falso positivo) desconta 1. Duas fases na tela: com as marcas certas (nota das marcas ≥ `nota_min`, nenhum bloqueante perdido, falsos ≤ `max_falsos`, severidades certas), a prova pede as correções.
- `solucao = {"abrir": ["decreto", …], "trechos": {"t2": {"marcas": ["distorce"], "severidade": "bloqueante", "correcao": certa_de(_t2)}, "t1": {"marcas": ["confere"]}}}`.

### Rubrica · `rubrica(...)`

`rubrica(enunciado, criterios, saidas, banca, explica, pistas, solucao, final=None, concordancia=0.8, inicial=None)`

- `saida(id, titulo, texto, rotulo=None)`: cada saída a avaliar (`rotulo` = como ela foi feita).
- `banca = {saida: {criterio: "sim" | "parcial" | "nao"}}`. Concordância: igual = 1, vizinho = 0,5. Passa com concordância ≥ `concordancia`, sem divergir em critério inaceitável e acertando a `final`, se houver.
- `pergunta_final(enunciado, opcoes)`: `opcoes = [(texto, certa, porque)]`, gira como as outras.
- `solucao = {"notas": {...}, "final": certa_de(_final)}`.

### Incidente · `incidente(...)`

`incidente(enunciado, controles, eventos, explica, pistas, inicial, solucao, orcamento=None, sem_escape=("bloqueante", "importante"), max_escapes=None)`

- `controle(id, texto, custo=1)`: regra do desenho; `custo` = fricção no dia a dia.
- `evento(id, titulo, texto, barrado_por, severidade, porque)`: passa pelo desenho se nenhum controle de `barrado_por` estiver ligado.
- Passa quando cabe no orçamento de fricção e nenhum evento das severidades de `sem_escape` passa. `inicial` e `solucao` = listas de ids de controles. A tela mostra “Barrado” / “Passou” com a severidade (texto, não só cor).

### Contrafactual · `contrafactual(...)`

`contrafactual(enunciado, variavel, pares, decisao, explica, pistas, solucao, inicial=None)`

- `par(id, a, b, desigual, porque, puxou=None)` com `lado(rotulo, entrada, saida)` para A e B: só `variavel` muda entre as entradas. `desigual=True` quando a variável mudou o tratamento de um jeito que não deveria; `puxou = "a" | "b"` diz qual entrada empurrou a resposta.
- `decisao = pergunta_final(...)`: o que muda no processo.
- `solucao = {"pares": {"capa": {"desigual": True, "lado": "b"}, "tamanho": {"desigual": False}}, "decisao": certa_de(_dec)}`.

## A missão · `missao(...)`

`missao(id, mundo, titulo, quem, abertura, ideia, termos, etapas, transf, regra, revisao, resumo=None, desafio=False, aparte=None, caso_real=None, fontes=None, laboratorio=False)`

- `abertura`: a cena na Redação Boreal, na voz de `quem`. `aparte = (quem, texto)`: fala curta de outro personagem.
- `caso_real = (data, texto)`: o caso datado que abre a missão; `fontes = [(referência, data de consulta)]` (vão para a aula aberta).
- `ideia`: o conceito, com lista em `- `. `termos = [termo(t, d), …]`: as “Palavras do caso” (a coluna ao lado mostra as que aparecem na etapa).
- `etapas`: 3 ou 4 exercícios (ao menos um de laboratório). `transf`: um caso novo, sem a lição (escolha única). `regra`: a frase que vai para o caderno. `revisao`: perguntas de escolha única para a revisão espaçada e o “Já sei um pouco”.

```python
M.append(missao("m02a", 2, "O pedido que ninguém conseguia cumprir", "marta", abertura, ideia,
                [termo("Critério de pronto", "…")], [escolha(...), pedido(...), classificar(...)],
                escolha(...), "Pedido bom diz **para quê**, **para quem** e **como saber que ficou pronto**.",
                [escolha(...)], caso_real=("12/03/2025", "…"), fontes=[("Referência…", "26/12/2026")],
                aparte=("caio", "…")))
```
