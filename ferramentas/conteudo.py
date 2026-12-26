"""Lynx.ai: peças para escrever o conteúdo das missões em Python, em português e inglês (L(pt, en)).
Os arquivos ato1.py … ato4.py usam estas funções; gerar_conteudo.py junta tudo em conteudo/jogo.json.
A documentação de cada função, com exemplos, está em ferramentas/LEIAME-CONTEUDO.md."""

QUEM = ("lynx", "caio", "marta")


def L(pt, en):
    """Texto bilíngue: {"pt": ..., "en": ...}. O jogo mostra o idioma escolhido (tx() em js/jogo/i18n.js)."""
    assert isinstance(pt, str) and isinstance(en, str) and pt.strip() and en.strip(), (pt, en)
    return {"pt": pt, "en": en}


# ---------- contextos (aparecem antes das opções) ----------
def tabela(colunas, linhas, legenda=None):
    return {"tipo": "tabela", "colunas": colunas, "linhas": linhas, **({"legenda": legenda} if legenda else {})}


def nota(texto, titulo=None):
    return {"tipo": "nota", "texto": texto, **({"titulo": titulo} if titulo else {})}


def ficha(titulo, *linhas):
    return {"tipo": "ficha", "titulo": titulo, "linhas": [list(x) for x in linhas]}


def trecho(texto, titulo=None):
    """Tira de galé com o texto de uma resposta de IA. ==assim== circula a afirmação a conferir."""
    return {"tipo": "trecho", "titulo": titulo or L("Resposta da IA · trecho", "AI answer · excerpt"), "texto": texto}


def conversa(*falas, titulo=None):
    """falas = (quem, texto), com quem = "pessoa" ou "ia" (ou um rótulo livre)."""
    return {"tipo": "conversa", "falas": [{"quem": q, "texto": t} for q, t in falas], **({"titulo": titulo} if titulo else {})}


# ---------- exercícios de sempre ----------
def _base(tipo, enunciado, explica, pistas, contexto=None, **extra):
    assert len(pistas) == 2, enunciado
    d = {"tipo": tipo, "enunciado": enunciado, "explica": explica, "pistas": pistas}
    if contexto:
        d["contexto"] = contexto if isinstance(contexto, list) else [contexto]
    d.update({k: v for k, v in extra.items() if v is not None})
    return d


_giro = [0]


def _girar(opcoes):
    """Põe a certa numa posição que gira (A, B, C, A...), mantendo a ordem das erradas.
    Sem isso, quem escreve tende a pôr a certa sempre no começo."""
    certa = next(o for o in opcoes if o[1])
    erradas = [o for o in opcoes if not o[1]]
    alvo = _giro[0] % len(opcoes)
    _giro[0] += 1
    return erradas[:alvo] + [certa] + erradas[alvo:]


def _opcoes(opcoes, rotulo):
    assert sum(1 for o in opcoes if o[1]) == 1, rotulo
    assert all(len(o) == 3 and o[2] for o in opcoes), f"cada opção precisa do porquê: {rotulo}"
    return [{"texto": t, "certa": c, "porque": p} for t, c, p in _girar(opcoes)]


def escolha(enunciado, opcoes, explica, pistas, contexto=None, apoio=None):
    """opcoes = [(texto, certa, porque)]: exatamente uma certa; o porquê aparece quando a pessoa escolhe aquela tira."""
    return _base("escolha", enunciado, explica, pistas, contexto, apoio=apoio, opcoes=_opcoes(opcoes, enunciado))


def multipla(enunciado, opcoes, explica, pistas, contexto=None, apoio=None):
    """opcoes = [(texto, certa)]"""
    assert any(c for _, c in opcoes) and not all(c for _, c in opcoes), enunciado
    return _base("multipla", enunciado, explica, pistas, contexto, apoio=apoio, opcoes=[{"texto": t, "certa": c} for t, c in opcoes])


def classificar(enunciado, categorias, itens, explica, pistas, contexto=None, apoio=None):
    """categorias = [(id, nome)]; itens = [(texto, id)]"""
    ids = {c[0] for c in categorias}
    assert all(i[1] in ids for i in itens), enunciado
    return _base("classificar", enunciado, explica, pistas, contexto, apoio=apoio,
                 categorias=[{"id": i, "nome": n} for i, n in categorias], itens=[{"texto": t, "cat": c} for t, c in itens])


def ordenar(enunciado, itens, explica, pistas, contexto=None, apoio=None):
    """itens já na ordem certa; o jogo embaralha"""
    return _base("ordenar", enunciado, explica, pistas, contexto, apoio=apoio, itens=itens)


def numero(enunciado, resposta, explica, pistas, contexto=None, unidade=None, tolerancia=0.05, rotulo=None, dica_erro=None, apoio=None):
    return _base("numero", enunciado, explica, pistas, contexto, apoio=apoio, resposta=resposta, unidade=unidade, tolerancia=tolerancia,
                 rotulo=rotulo, dicaErro=dica_erro)


# ---------- laboratório: mesa de pedido ----------
def peca(id, texto, custo=0):
    """Uma peça do pedido. Escreva TODAS no mesmo tom profissional: nada de "colar CPF" com cara de errado.
    custo = quanto ela ocupa do contexto (em tokens aproximados)."""
    return {"id": id, "texto": texto, "custo": custo}


def criterio(id, texto, peso, inaceitavel=False):
    """Critério de rubrica observável. inaceitavel=True: se a resposta falha nele, a nota é zero (linha do inaceitável)."""
    return {"id": id, "texto": texto, "peso": peso, **({"inaceitavel": True} if inaceitavel else {})}


def resposta(id, texto, atende, tem=(), falta=(), algum=(), contexto_acima=None, porque=None):
    """Resposta simulada pré-gravada. Vale a PRIMEIRA da lista cuja condição for verdadeira:
    tem = todas estas peças estão no pedido; falta = nenhuma destas está; algum = pelo menos uma destas está;
    contexto_acima = o pedido passa de N tokens. A última resposta da lista não pode ter condição (é a padrão).
    atende = {id do critério: True/False}: o gabarito da rubrica para esta resposta. porque = comentário da banca."""
    q = {}
    if tem: q["tem"] = list(tem)
    if falta: q["falta"] = list(falta)
    if algum: q["algum"] = list(algum)
    if contexto_acima is not None: q["contexto_acima"] = contexto_acima
    return {"id": id, "texto": texto, "atende": atende, **({"quando": q} if q else {}), **({"porque": porque} if porque else {})}


def caso(id, entrada, precisa=(), quebra=(), ok=None, falha=None):
    """Caso da bateria de teste do pedido: passa se o pedido tem todas as peças de `precisa` e nenhuma de `quebra`.
    ok / falha = o que a ferramenta devolveu nesse caso, nas duas situações."""
    return {"id": id, "entrada": entrada, "precisa": list(precisa), "quebra": list(quebra), "saida_ok": ok, "saida_falha": falha}


def pedido(enunciado, tarefa, pecas, rubrica, respostas, explica, pistas, inicial, solucao,
           orcamento=None, obrigatorias=(), proibidas=(), nota_min=80, avaliar=True, casos=(), casos_min=None,
           contexto=None, apoio=None):
    """Mesa de pedido. A pessoa escolhe peças, roda o pedido quantas vezes quiser, lê a resposta simulada e a avalia
    pela rubrica. Passa quando: cabe no orçamento, tem as obrigatórias e nenhuma proibida, a resposta escolhida pelas
    regras tem nota >= nota_min sem falhar critério inaceitável, a bateria de casos passa (casos_min) e, se avaliar=True,
    a avaliação da pessoa bate com o gabarito da resposta.
    inicial = ids já na mesa (NÃO cumpre); solucao = {"pecas": [...], "avaliacao": {crit: bool}} (cumpre; o CI confere)."""
    ids = {p["id"] for p in pecas}
    crits = {c["id"] for c in rubrica}
    assert len(ids) == len(pecas), enunciado
    for r in respostas:
        assert set(r["atende"]) == crits, f"resposta {r['id']} precisa do gabarito de todos os critérios"
        for k in ("tem", "falta", "algum"):
            assert set(r.get("quando", {}).get(k, [])) <= ids, f"resposta {r['id']}: peça desconhecida"
    assert "quando" not in respostas[-1], "a última resposta é a padrão (sem condição)"
    assert set(obrigatorias) <= ids and set(proibidas) <= ids and set(inicial) <= ids and set(solucao["pecas"]) <= ids
    for c in casos:
        assert set(c["precisa"]) <= ids and set(c["quebra"]) <= ids, c["id"]
    return _base("pedido", enunciado, explica, pistas, contexto, apoio=apoio, tarefa=tarefa, pecas=pecas, rubrica=rubrica,
                 respostas=respostas, orcamento=orcamento, obrigatorias=list(obrigatorias) or None, proibidas=list(proibidas) or None,
                 nota_min=nota_min, avaliar=avaliar, casos=list(casos) or None,
                 casos_min=casos_min if casos else None, inicial=list(inicial), solucao=solucao)


# ---------- laboratório: prova de revisão ----------
MARCAS = ("confere", "confere_parte", "sem_fonte", "numero_errado", "fonte_inventada", "distorce", "desatualizada",
          "trecho_errado", "fonte_fraca", "dado_pessoal", "instrucao_escondida", "omissao", "vies")
SEVERIDADES = ("bloqueante", "importante", "cosmetico")


def fonte(id, titulo, texto, ref=None, inexistente=False):
    """Fonte que a pessoa pode abrir (gastando o orçamento de verificação). inexistente=True: ao abrir, o jogo mostra
    que ela não foi encontrada (é assim que se descobre uma fonte inventada); texto é a mensagem desse "não achei"."""
    return {"id": id, "titulo": titulo, "texto": texto, **({"ref": ref} if ref else {}), **({"inexistente": True} if inexistente else {})}


def correcao(texto, certa, porque):
    return (texto, certa, porque)


def trecho_ia(id, texto, marcas=(), severidade=None, porque=None, aceitas=(), correcoes=(), fonte=None):
    """Trecho da resposta de IA. marcas = problemas que o trecho TEM (vazio = confere); aceitas = marcas que também
    não são erro (não contam como falso positivo); severidade obrigatória quando há problema; correcoes = 3 reescritas
    (uma correta, uma que corrige e cria outro erro, uma vaga demais), com o porquê de cada."""
    assert set(marcas) <= set(MARCAS) and set(aceitas) <= set(MARCAS), id
    assert "confere" not in marcas, id
    if marcas:
        assert severidade in SEVERIDADES, f"{id}: problema sem severidade"
    d = {"id": id, "texto": texto, "marcas": list(marcas), "porque": porque}
    if aceitas: d["aceitas"] = list(aceitas)
    if severidade: d["severidade"] = severidade
    if fonte: d["fonte"] = fonte
    if correcoes:
        assert marcas and len(correcoes) == 3, f"{id}: correções só em trecho com problema, sempre 3"
        d["correcoes"] = _opcoes(list(correcoes), id)
    return d


def revisar(enunciado, titulo, trechos, fontes, explica, pistas, solucao, marcas=None, orcamento_fontes=None,
            max_falsos=1, nota_min=80, severidade=True, corrigir=True, inicial=None, contexto=None, apoio=None):
    """Prova de revisão. marcas = as marcas que aparecem nesta prova (padrão: todas as que algum trecho usa, mais
    confere e duas iscas). solucao = {"abrir": [fontes], "trechos": {id: {"marcas": [...], "severidade": s, "correcao": i}}},
    em que i é o índice da correção certa DEPOIS do giro (use certa_de(trecho)). O CI confere que a solução cumpre e
    que o inicial (padrão: nada marcado) não."""
    ids_f = {f["id"] for f in fontes}
    assert all((t.get("fonte") in ids_f) for t in trechos if t.get("fonte")), enunciado
    usadas = {m for t in trechos for m in t["marcas"] + t.get("aceitas", [])}
    if marcas is None:
        marcas = ["confere"] + [m for m in MARCAS if m in usadas]
    assert "confere" in marcas and usadas <= set(marcas), enunciado
    if orcamento_fontes:
        assert len(solucao.get("abrir", [])) <= orcamento_fontes < len(fontes) + 1, enunciado
    return _base("revisar", enunciado, explica, pistas, contexto, apoio=apoio, titulo=titulo, trechos=trechos, fontes=fontes,
                 marcas=list(marcas), orcamento_fontes=orcamento_fontes,
                 meta={"max_falsos": max_falsos, "nota_min": nota_min, "severidade": severidade, "corrigir": corrigir},
                 solucao=solucao, inicial=inicial or {"trechos": {}})


def certa_de(item):
    """Índice da opção certa depois do giro (para escrever a solução de revisar, rubrica e contrafactual)."""
    ops = item["correcoes"] if "correcoes" in item else item["opcoes"]
    return next(i for i, o in enumerate(ops) if o["certa"])


# ---------- laboratório: rubrica ----------
def saida(id, titulo, texto, rotulo=None):
    """Uma saída a avaliar. rotulo = linha curta de como ela foi feita (ex.: "com busca · cita uma página")."""
    return {"id": id, "titulo": titulo, "texto": texto, **({"rotulo": rotulo} if rotulo else {})}


def pergunta_final(enunciado, opcoes):
    return {"enunciado": enunciado, "opcoes": _opcoes(opcoes, enunciado)}


def rubrica(enunciado, criterios, saidas, banca, explica, pistas, solucao, final=None, concordancia=0.8,
            inicial=None, contexto=None, apoio=None):
    """Avaliar saídas com uma rubrica. banca = {id saída: {id critério: "sim" | "parcial" | "nao"}}.
    Passa com concordância >= concordancia (igual = 1, vizinho = 0,5), sem errar nenhum critério inaceitável e,
    se houver, acertando a pergunta_final. solucao = {"notas": {...}, "final": índice}."""
    for s in saidas:
        assert set(banca[s["id"]]) == {c["id"] for c in criterios}, s["id"]
        assert set(banca[s["id"]].values()) <= {"sim", "parcial", "nao"}
    return _base("rubrica", enunciado, explica, pistas, contexto, apoio=apoio, criterios=criterios, saidas=saidas, banca=banca,
                 final=final, meta={"concordancia": concordancia}, solucao=solucao, inicial=inicial or {"notas": {}})


# ---------- laboratório: incidente ----------
def controle(id, texto, custo=1):
    """Um controle que a pessoa pode pôr no desenho. custo = fricção (tempo, aprovação, atrito no dia a dia)."""
    return {"id": id, "texto": texto, "custo": custo}


def evento(id, titulo, texto, barrado_por, severidade, porque):
    """Um incidente simulado. Passa pelo desenho se nenhum dos controles de barrado_por estiver ligado."""
    assert severidade in SEVERIDADES, id
    return {"id": id, "titulo": titulo, "texto": texto, "barrado_por": list(barrado_por), "severidade": severidade, "porque": porque}


def incidente(enunciado, controles, eventos, explica, pistas, inicial, solucao, orcamento=None,
              sem_escape=("bloqueante", "importante"), max_escapes=None, contexto=None, apoio=None):
    """O desenho de controles da pessoa é testado contra os eventos. Passa quando cabe no orçamento de fricção e
    nenhum evento das severidades de sem_escape passa. inicial/solucao = listas de ids de controles."""
    ids = {c["id"] for c in controles}
    assert all(set(e["barrado_por"]) <= ids for e in eventos) and set(inicial) <= ids and set(solucao) <= ids, enunciado
    return _base("incidente", enunciado, explica, pistas, contexto, apoio=apoio, controles=controles, eventos=eventos,
                 orcamento=orcamento, meta={"sem_escape": list(sem_escape), **({"max_escapes": max_escapes} if max_escapes is not None else {})},
                 inicial=list(inicial), solucao=list(solucao))


# ---------- laboratório: contrafactual ----------
def lado(rotulo, entrada, saida):
    return {"rotulo": rotulo, "entrada": entrada, "saida": saida}


def par(id, a, b, desigual, porque, puxou=None):
    """Duas saídas com uma variável trocada. desigual = a variável mudou o tratamento de um jeito que não deveria.
    puxou = "a" ou "b": qual entrada empurrou a resposta (só quando desigual)."""
    assert not puxou or (desigual and puxou in ("a", "b")), id
    return {"id": id, "a": a, "b": b, "desigual": desigual, "porque": porque, **({"lado": puxou} if puxou else {})}


def contrafactual(enunciado, variavel, pares, decisao, explica, pistas, solucao, inicial=None, contexto=None, apoio=None):
    """A pessoa decide, par a par, se há tratamento desigual (e, se for o caso, qual entrada puxou a resposta) e depois
    o que muda no processo (decisao = pergunta_final). solucao = {"pares": {id: {"desigual": bool, "lado": "a"|"b"}}, "decisao": índice}."""
    assert any(p["desigual"] for p in pares) and not all(p["desigual"] for p in pares), "inclua um par de controle (diferença legítima)"
    return _base("contrafactual", enunciado, explica, pistas, contexto, apoio=apoio, variavel=variavel, pares=pares,
                 pergunta_lado=any("lado" in p for p in pares) or None, decisao=decisao, solucao=solucao,
                 inicial=inicial or {"pares": {}})


# ---------- missão ----------
def termo(t, d):
    return {"t": t, "d": d}


def missao(id, mundo, titulo, quem, abertura, ideia, termos, etapas, transf, regra, revisao, resumo=None, desafio=False,
           aparte=None, caso_real=None, fontes=None, laboratorio=False):
    """caso_real = (data, texto): o caso datado que abre a missão (observar). fontes = [(referência, data de consulta)]
    para a ficha CKU e para a aula. laboratorio=True marca a missão c do mundo."""
    assert quem in QUEM, id
    assert all(r["tipo"] == "escolha" for r in revisao) and revisao, id
    d = {"id": id, "mundo": mundo, "titulo": titulo, "quem": quem, "abertura": abertura, "ideia": ideia, "termos": termos,
         "etapas": etapas, "transf": transf, "regra": regra, "revisao": revisao}
    if resumo: d["resumo"] = resumo
    if desafio: d["desafio"] = True
    if laboratorio: d["laboratorio"] = True
    if caso_real: d["caso"] = {"data": caso_real[0], "texto": caso_real[1]}
    if fontes: d["fontes"] = [{"ref": r, "consulta": c} for r, c in fontes]
    if aparte:  # uma fala curta de outro personagem na abertura
        assert aparte[0] in QUEM and aparte[0] != quem, id
        d["aparte"] = {"quem": aparte[0], "texto": aparte[1]}
    return d


# ---------- mundos e atos (a ordem e os atos vêm do GDD e de conteudo/site.json) ----------
ATOS = [{"nome": L("Descobrir", "Discover")}, {"nome": L("Fundamentar", "Lay foundations")},
        {"nome": L("Investigar", "Investigate")}, {"nome": L("Entregar", "Deliver")}]
MUNDOS = [
    (1, "Literacy", L("O que a IA faz: capacidades e limites", "What AI does: capabilities and limits")),
    (2, "Brief", L("Briefing: objetivo e critérios", "Briefing: goal and criteria")),
    (3, "Prompt", L("Instruções, exemplos e restrições", "Instructions, examples and constraints")),
    (4, "Context", L("Contexto e documentação", "Context and documentation")),
    (5, "Research", L("Pesquisa e fontes", "Research and sources")),
    (6, "Documents", L("Síntese e análise documental", "Document synthesis and analysis")),
    (7, "Data", L("Interpretação e checagem de números", "Reading and checking numbers")),
    (8, "Verify", L("Alucinações e evidências", "Hallucinations and evidence")),
    (9, "Privacy", L("Dados pessoais e confidenciais", "Personal and confidential data")),
    (10, "Tools", L("Escolha de ferramentas e custos", "Choosing tools and costs")),
    (11, "Agents", L("Automação e supervisão", "Automation and oversight")),
    (12, "Workflow", L("Fluxo profissional verificável", "A verifiable professional workflow")),
]
MISSOES_POR_MUNDO = 3
