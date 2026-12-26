"""Gera o index.html do jogo: a casca que o JavaScript preenche, com texto estático para busca (a lista dos 12 mundos
e das missões já escritas), JSON-LD de curso e CSP sem script inline. Uso: python3 ferramentas/gerar_pagina.py [--conferir]"""
import html, json, sys
from pathlib import Path
RAIZ = Path(__file__).resolve().parent.parent
C = json.loads((RAIZ / "conteudo" / "jogo.json").read_text(encoding="utf-8"))
e = lambda s: html.escape(str(s), quote=False)
URL = "https://yucavalcante.com/lynx-ai/"
TOTAL = C.get("total_previsto") or len(C["ordem"])
DESC = ("Jogue o Lynx.ai: um curso grátis de uso crítico de IA no trabalho. Aprenda a pedir com objetivo e critérios, dar o contexto certo, "
        "pesquisar com fontes, conferir números e afirmações, proteger dados, usar ferramentas e agentes com controle e montar um fluxo que se defende. "
        "Sem instalar nada e sem conta.")
ld = {"@context": "https://schema.org", "@type": "Course", "name": "Lynx.ai · Curso grátis de uso crítico de IA no trabalho",
      "description": "Uso crítico de inteligência artificial no trabalho, jogando: o que a IA é e onde erra, briefing, prompt, contexto, pesquisa com fontes, "
                     "documentos, dados e números, verificação de afirmações, privacidade, ferramentas, agentes e um fluxo de trabalho revisável. Gratuito, em português.",
      "inLanguage": "pt-BR", "isAccessibleForFree": True, "url": URL, "image": URL + "img/og.jpg",
      "provider": {"@type": "Organization", "name": "Code Fauna", "url": "https://yucavalcante.com/code-fauna/"},
      "hasCourseInstance": {"@type": "CourseInstance", "courseMode": "online", "courseWorkload": "PT12H"},
      "offers": {"@type": "Offer", "price": "0", "priceCurrency": "BRL", "category": "Free"},
      "syllabusSections": [{"@type": "Syllabus", "name": f"Mundo {m['numero']} · {m['nome']}", "description": m["tema"]} for m in C["mundos"]]}
def item(m):
    if m.get("emBreve") or not m["missoes"]:
        return f'      <li>Mundo {m["numero"]} · <span lang="en">{e(m["nome"])}</span> · {e(m["tema"])} (em breve)</li>'
    return (f'      <li><a href="aulas/{m["numero"]:02d}/">Mundo {m["numero"]} · <span lang="en">{e(m["nome"])}</span> · {e(m["tema"])}</a>: '
            + "; ".join(e(C["missoes"][i]["titulo"]) for i in m["missoes"]) + "</li>")
lista = "\n".join(item(m) for m in C["mundos"])
CSP = ("default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: https://*.goatcounter.com; font-src 'self'; "
       "connect-src 'self' https://mssudkzjvzbbdnlwnxso.supabase.co https://*.goatcounter.com; object-src 'none'; base-uri 'self'; form-action 'none'")
pagina = f'''<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="{CSP}">
<!-- Gerado por ferramentas/gerar_pagina.py a partir de conteudo/jogo.json. Não edite à mão. -->
<title>Curso grátis de uso crítico de IA no trabalho, jogando · Lynx.ai</title>
<meta name="description" content="{e(DESC)}">
<meta name="theme-color" content="#18204a">
<meta name="color-scheme" content="dark">
<link rel="canonical" href="{URL}">
<link rel="icon" href="img/favicon.svg" type="image/svg+xml">
<link rel="manifest" href="manifest.webmanifest">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Code Fauna">
<meta property="og:title" content="Lynx.ai · uso crítico de IA no trabalho, jogando">
<meta property="og:description" content="Pense com a IA. Decida por você. Na Redação Boreal, nada vai para a página sem passar pela prova: com a lince Lynx, aprenda a pedir, conferir e decidir.">
<meta property="og:url" content="{URL}">
<meta property="og:image" content="{URL}img/og.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:locale" content="pt_BR">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>
<link rel="preload" href="fontes/newsreader-latin-600-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="fontes/atkinson-hyperlegible-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="css/jogo.css?v=1">
<link rel="modulepreload" href="js/jogo/app.js">
<script src="/code-fauna/js/medicao.js" defer></script>
</head>
<body>
<a class="pular" href="#app">Pular para o conteúdo</a>
<header id="topo" class="topo"></header>
<main id="app" tabindex="-1">
  <div class="carregando">
    <h1>Lynx.ai: curso grátis de uso crítico de IA no trabalho, jogando</h1>
    <p>Na Redação Boreal, nada vai para a página sem passar pela prova. Com a lince Lynx, editora-chefe, o pica-pau Caio e a alce Dra. Marta, você aprende a pedir à IA com objetivo e critérios, dar o contexto certo, conferir números e fontes e decidir o que publicar. Doze mundos, {TOTAL} missões e laboratórios em que você monta pedidos, revisa respostas trecho por trecho e desenha regras contra incidentes. Prendendo as provas no espelho da edição…</p>
    <ol>
{lista}
    </ol>
    <noscript><p>O jogo precisa de JavaScript ligado. <a href="ementa/">Ver a ementa</a> · <a href="aulas/">Ler as aulas</a></p></noscript>
  </div>
</main>
<div id="anuncio" class="visualmente-oculto" aria-live="polite"></div>
<script type="module" src="js/jogo/app.js"></script>
</body>
</html>
'''
arq = RAIZ / "index.html"
if "--conferir" in sys.argv:
    if not arq.exists() or arq.read_text(encoding="utf-8") != pagina:
        sys.exit("index.html desatualizado: rode python3 ferramentas/gerar_pagina.py")
    print("index.html em dia.")
else:
    arq.write_text(pagina, encoding="utf-8")
    print("index.html gerado.")
