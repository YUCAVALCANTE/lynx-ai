#!/usr/bin/env python3
"""Gera as páginas estáticas das aulas do Lynx.ai (SEO e leitura sem JavaScript).

aulas/index.html lista os 12 mundos; aulas/NN/index.html traz, para cada mundo, as três missões com o caso,
o caso real, a ideia central, as palavras do caso e a regra que vai para o caderno. Mundos ainda não escritos
(emBreve) aparecem no índice sem link e não ganham página, mais o convite para praticar no jogo.
O conteúdo vem de conteudo/jogo.json (gerado por ferramentas/gerar_conteudo.py).

    python3 ferramentas/gerar_aulas.py             # grava aulas/ e imprime as URLs para o sitemap
    python3 ferramentas/gerar_aulas.py --conferir  # falha se alguma página estiver desatualizada (CI)
"""
import html
import json
import re
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
URL = "https://yucavalcante.com/lynx-ai/"
CSP = ("default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' https://*.goatcounter.com; font-src 'self'; "
       "connect-src 'self' https://*.goatcounter.com; object-src 'none'; base-uri 'self'; form-action 'none'")


def e(s):
    return html.escape(str(s), quote=True)


def rico(s):
    s = re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", e(s))
    s = re.sub(r"==([^=]+)==", r'<mark class="circulo">\1</mark>', s)
    return re.sub(r"`([^`]+)`", r'<span class="sem-quebra"><code>\1</code></span>', s)


def aparte_html(mi):
    a = mi.get("aparte")
    if not a:
        return ""
    return (f'<div class="caso-fala">\n        <img class="caso-retrato" src="../../img/retrato-{e(a["quem"])}.webp" alt="" width="88" height="88">\n'
            f'        <p class="caso"><span class="caso-quem">{QUEM.get(a["quem"], "Lynx")}</span> {rico(a["texto"])}</p>\n      </div>')


def blocos_html(s):
    """Linhas que começam com "- " viram lista; as outras, parágrafos (o mesmo do jogo)."""
    out, ul = [], []
    for ln in str(s).split("\n"):
        if ln.startswith("- "):
            ul.append(f"<li>{rico(ln[2:])}</li>"); continue
        if ul: out.append('<ul class="lista-ideia">' + "".join(ul) + "</ul>"); ul = []
        if ln.strip(): out.append(f"<p>{rico(ln)}</p>")
    if ul: out.append('<ul class="lista-ideia">' + "".join(ul) + "</ul>")
    return "\n      ".join(out)


def plano(s):
    return re.sub(r"==([^=]+)==", r"\1", re.sub(r"`([^`]+)`", r"\1", re.sub(r"\*\*([^*]+)\*\*", r"\1", str(s))))


def cabeca(titulo, descricao, url, nivel, ld):
    r = "../" * nivel
    return f'''<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="{CSP}">
<title>{e(titulo)}</title>
<meta name="description" content="{e(descricao)}">
<link rel="canonical" href="{url}">
<meta name="theme-color" content="#18204a">
<link rel="icon" href="{r}img/favicon.svg" type="image/svg+xml">
<meta property="og:type" content="article">
<meta property="og:title" content="{e(titulo)}">
<meta property="og:description" content="{e(descricao)}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{URL}img/og.jpg">
<meta property="og:locale" content="pt_BR">
<meta name="twitter:card" content="summary_large_image">
<link rel="stylesheet" href="{r}css/jogo.css?v=1">
<link rel="stylesheet" href="{r}css/aula.css?v=1">
<script type="application/ld+json">
{json.dumps(ld, ensure_ascii=False, indent=1).replace("</", "<\\/")}
</script>
<script src="/code-fauna/js/medicao.js" defer></script>
</head>
<body class="aula">
<a class="pular" href="#aula">Pular para o conteúdo</a>
<header class="topo">
  <div class="topo-in">
    <a class="voltar-cf" href="/code-fauna/" aria-label="Voltar para a Code Fauna"><span aria-hidden="true">‹</span><span class="vt" aria-hidden="true"> Code Fauna</span></a>
    <a class="marca" href="{r}">Lynx<i>.ai</i></a>
    <nav class="topo-acoes" aria-label="Atalhos"><a class="btn ouro mini" href="{r}">Jogar</a></nav>
  </div>
</header>
'''


RODAPE = '''<footer class="rodape">
  <p>Lynx.ai faz parte da <a href="/code-fauna/">Code Fauna</a>: jogos educacionais gratuitos e de código aberto. Conteúdo sob CC BY-NC-SA 4.0. A Redação Boreal e os casos dela são fictícios, feitos para ensinar; os casos reais citados trazem a data e a fonte.</p>
  <p class="links"><a href="/code-fauna/">Todos os jogos da Code Fauna</a> <a href="/lynx-ai/ementa/">Ementa</a> <a href="https://github.com/YUCAVALCANTE/code-fauna/blob/main/docs/gdd/lynx-ai.md">Documento de design (GDD)</a> <a href="https://github.com/YUCAVALCANTE/lynx-ai">Código no GitHub</a> <a href="/code-fauna/privacidade/">Privacidade</a> <a href="/code-fauna/termos/">Termos de uso</a></p>
</footer>
</body>
</html>
'''


def curso():
    return {"@type": "Course", "name": "Lynx.ai · Curso grátis de uso crítico de IA no trabalho", "url": URL,
            "provider": {"@type": "Organization", "name": "Code Fauna", "url": "https://yucavalcante.com/code-fauna/"}}


QUEM = {"lynx": "Lynx, editora-chefe", "caio": "Caio, aprendiz", "marta": "Dra. Marta, diretora jurídica"}


def caso_html(mi):
    c = mi.get("caso")
    if not c:
        return ""
    fontes = mi.get("fontes") or []
    refs = "".join(f'<li>{e(f["ref"])} (consultado em {e(f["consulta"])})</li>' for f in fontes)
    return (f'<aside class="caso-real"><p class="cr-rot">Caso real · {e(c["data"])}</p><p>{rico(c["texto"])}</p>'
            + (f'<ul class="fontes-aula">{refs}</ul>' if refs else "") + "</aside>")


def pagina_mundo(C, m):
    n = m["numero"]
    url = f"{URL}aulas/{n:02d}/"
    titulo = f'{m["tema"]}: aula aberta de uso crítico de IA · Lynx.ai'
    desc = f'Mundo {n:02d} do Lynx.ai: {m["sabe"]} Três casos da Redação Boreal, com o caso real, a ideia, as palavras do caso e a regra de cada um.'
    termos = [plano(t["t"]) for mid in m["missoes"] for t in C["missoes"][mid].get("termos", [])]
    ld = [{"@context": "https://schema.org", "@type": "LearningResource", "name": plano(m["tema"]), "description": desc, "url": url,
           "inLanguage": "pt-BR", "isAccessibleForFree": True, "learningResourceType": ["Lesson", "Game"], "educationalLevel": "Iniciante",
           "teaches": termos, "image": URL + "img/og.jpg", "isPartOf": curso(), "license": "https://creativecommons.org/licenses/by-nc-sa/4.0/"},
          {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
              {"@type": "ListItem", "position": 1, "name": "Code Fauna", "item": "https://yucavalcante.com/code-fauna/"},
              {"@type": "ListItem", "position": 2, "name": "Lynx.ai", "item": URL},
              {"@type": "ListItem", "position": 3, "name": "Aulas", "item": URL + "aulas/"},
              {"@type": "ListItem", "position": 4, "name": plano(m["tema"]), "item": url}]}]
    blocos = []
    for k, mid in enumerate(m["missoes"]):
        mi = C["missoes"][mid]
        ts = "\n".join(f'          <div><dt>{e(t["t"])}</dt><dd>{rico(t["d"])}</dd></div>' for t in mi.get("termos", []))
        lab = ' <span class="tag">Laboratório</span>' if mi.get("laboratorio") else ""
        blocos.append(f'''    <section class="prova-pagina capitulo" aria-labelledby="c{k}">
      <p class="kicker">Missão {n:02d}.{k + 1}</p>
      <h2 id="c{k}">{e(mi["titulo"])}{lab}</h2>
      <div class="caso-fala">
        <img class="caso-retrato" src="../../img/retrato-{e(mi.get("quem") or "lynx")}.webp" alt="" width="88" height="88">
        <p class="caso"><span class="caso-quem">{QUEM.get(mi.get("quem"), "Lynx")}</span> {rico(mi["abertura"])}</p>
      </div>
      {caso_html(mi)}
      {aparte_html(mi)}
      <h3>A ideia</h3>
      {blocos_html(mi["ideia"])}
      {f'<h3>Palavras do caso</h3>{chr(10)}        <dl class="termos">{chr(10)}{ts}{chr(10)}        </dl>' if ts else ""}
      <p class="regra-aula"><span>Para o caderno:</span> {rico(mi["regra"])}</p>
    </section>''')
    escritos = [w["numero"] for w in C["mundos"] if w["missoes"]]
    ant = f'<a href="../{n - 1:02d}/">‹ Mundo {n - 1:02d}</a>' if n - 1 in escritos else '<span></span>'
    prox = f'<a href="../{n + 1:02d}/">Mundo {n + 1:02d} ›</a>' if n + 1 in escritos else '<a href="../">Todas as aulas ›</a>'
    return cabeca(titulo, desc, url, 2, ld) + f'''<main id="aula" class="aula-in">
  <nav class="trilha" aria-label="Você está em"><a href="../../">Lynx.ai</a> › <a href="../">Aulas</a> › Mundo {n:02d}</nav>
  <header class="aula-topo prova-pagina">
    <img class="aula-icone" src="../../img/mundo-{n:02d}.svg" alt="" width="96" height="96">
    <p class="kicker">Aula aberta · Mundo {n:02d} · <span lang="en">{e(m["nome"])}</span></p>
    <h1>{e(m["tema"])}</h1>
    <p class="sub">Ao final, você sabe {e(m["sabe"])[0].lower()}{e(m["sabe"])[1:]}</p>
    <p><a class="btn ouro" href="../../#/mundo/{n}">Praticar este mundo jogando</a></p>
  </header>
{chr(10).join(blocos)}
  <nav class="vizinhos" aria-label="Outros mundos">{ant} {prox}</nav>
</main>
''' + RODAPE


def pagina_indice(C):
    url = URL + "aulas/"
    titulo = "Aulas abertas de uso crítico de IA no trabalho · Lynx.ai"
    escritos = [m for m in C["mundos"] if m["missoes"]]
    desc = ("As aulas do Lynx.ai para ler sem instalar nada: o que a IA é e onde erra, briefing, prompt, contexto, pesquisa com fontes, documentos, "
            "dados e números, verificação, privacidade, ferramentas, agentes e um fluxo de trabalho revisável.")
    ld = [{"@context": "https://schema.org", "@type": "ItemList", "name": titulo, "url": url, "itemListElement": [
        {"@type": "ListItem", "position": k, "url": f'{URL}aulas/{m["numero"]:02d}/', "name": plano(m["tema"])} for k, m in enumerate(escritos, 1)]}]
    def item(m):
        corpo = (f'<img class="num" src="../img/mundo-{m["numero"]:02d}.svg" alt="" width="44" height="44"> <span><span class="ind-nome">Mundo {m["numero"]} · '
                 f'<span lang="en">{e(m["nome"])}</span></span><br><strong>{e(m["tema"])}</strong><br>{e(m["sabe"])}</span>')
        if m["missoes"]:
            return f'        <li><a href="{m["numero"]:02d}/">{corpo}</a></li>'
        return f'        <li><span class="em-breve-aula">{corpo} <span class="tag">Em breve</span></span></li>'
    atos = []
    for a, ato in enumerate(C["atos"], 1):
        itens = "\n".join(item(m) for m in C["mundos"] if m["ato"] == a)
        atos.append(f'    <section class="prova-pagina capitulo" aria-labelledby="a{a}">\n      <h2 id="a{a}">Ato {a} · {e(ato["nome"])}</h2>\n      <ol class="indice">\n{itens}\n      </ol>\n    </section>')
    return cabeca(titulo, desc, url, 1, ld) + f'''<main id="aula" class="aula-in">
  <nav class="trilha" aria-label="Você está em"><a href="../">Lynx.ai</a> › Aulas</nav>
  <header class="aula-topo prova-pagina">
    <p class="kicker">Curso aberto · 12 mundos · {len(escritos)} já publicados</p>
    <h1>Aulas de uso crítico de IA no trabalho</h1>
    <p class="sub">{e(desc)} Cada aula resume o que o jogo ensina; para praticar com casos, laboratórios, dicas e revisão, jogue. Os mundos marcados “Em breve” ainda estão sendo escritos.</p>
    <p><a class="btn ouro" href="../">Jogar o Lynx.ai</a> <a class="btn segundo" href="../ementa/">Ver a ementa</a></p>
  </header>
{chr(10).join(atos)}
</main>
''' + RODAPE


def arquivos():
    C = json.loads((RAIZ / "conteudo/jogo.json").read_text(encoding="utf-8"))
    out = {RAIZ / "aulas/index.html": pagina_indice(C)}
    for m in C["mundos"]:
        if not m["missoes"]:
            continue
        out[RAIZ / f'aulas/{m["numero"]:02d}/index.html'] = pagina_mundo(C, m)
    return out, C


def main():
    conferir = "--conferir" in sys.argv
    arqs, C = arquivos()
    ruins = []
    for p, txt in arqs.items():
        if conferir:
            if not p.exists() or p.read_text(encoding="utf-8") != txt:
                ruins.append(str(p.relative_to(RAIZ)))
        else:
            p.parent.mkdir(parents=True, exist_ok=True)
            p.write_text(txt, encoding="utf-8")
    if conferir:
        if ruins:
            print("Páginas de aula desatualizadas (rode python3 ferramentas/gerar_aulas.py):", *ruins, sep="\n  ")
            sys.exit(1)
        print("páginas de aula em dia")
    else:
        print("URLs para o sitemap:", URL, URL + "ementa/", URL + "aulas/", *[f'{URL}aulas/{m["numero"]:02d}/' for m in C["mundos"] if m["missoes"]], sep="\n  ")


if __name__ == "__main__":
    main()
