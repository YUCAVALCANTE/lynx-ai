"""Gera conteudo/jogo.json a partir de ferramentas/ato1.py … ato4.py e projeto_final.py.
Os 12 mundos do GDD vão sempre para o mapa; um mundo sem missões escritas aparece como "em breve".
Uso: python3 ferramentas/gerar_conteudo.py [--conferir]"""
import json, sys
from pathlib import Path
AQUI = Path(__file__).resolve().parent
sys.path.insert(0, str(AQUI))
from conteudo import ATOS, MUNDOS, MISSOES_POR_MUNDO
RAIZ = AQUI.parent
SITE = json.loads((RAIZ / "conteudo" / "site.json").read_text(encoding="utf-8"))

missoes = []
for nome in ["ato1", "m02_03", "ato2", "ato3", "ato4"]:
    try:
        mod = __import__(nome)
    except ModuleNotFoundError:
        continue
    missoes += mod.M
try:
    from projeto_final import PROJETO
except ModuleNotFoundError:
    PROJETO = None

ids = [m["id"] for m in missoes]
assert len(ids) == len(set(ids)), "ids repetidos"
mundos = []
for n, nome, tema in MUNDOS:
    ms = [m["id"] for m in missoes if m["mundo"] == n]
    assert len(ms) in (0, MISSOES_POR_MUNDO), (n, ms)
    assert ms == sorted(ms) and all(x.startswith(f"m{n:02d}") for x in ms), (n, ms)
    s = SITE["mundos"][n - 1]
    assert s["nome"] == nome, (n, s["nome"], nome)
    d = {"numero": n, "nome": nome, "nomePt": s.get("nome_pt", nome), "tema": tema, "ato": int(s["ato"]),
         "missao": s["missao"]["pt"], "sabe": s["sabe"]["pt"], "missoes": ms}
    if not ms:
        d["emBreve"] = True
    mundos.append(d)
# as missões abrem em ordem: um mundo em breve no meio da sequência travaria os seguintes
escritos = [m["numero"] for m in mundos if not m.get("emBreve")]
assert escritos == list(range(1, len(escritos) + 1)), f"os mundos escritos precisam ser contíguos desde o 01: {escritos}"
dados = {"versao": 1, "atos": ATOS, "mundos": mundos, "ordem": [x for mu in mundos for x in mu["missoes"]],
         "missoes": {m["id"]: m for m in missoes}, "total_previsto": len(MUNDOS) * MISSOES_POR_MUNDO}
if PROJETO:
    dados["projeto"] = PROJETO
texto = json.dumps(dados, ensure_ascii=False, separators=(",", ":"))
arq = RAIZ / "conteudo" / "jogo.json"
if "--conferir" in sys.argv:
    if not arq.exists() or arq.read_text(encoding="utf-8") != texto:
        sys.exit("conteudo/jogo.json desatualizado: rode python3 ferramentas/gerar_conteudo.py")
    print(f"conteudo/jogo.json em dia: {len(escritos)} de {len(mundos)} mundos escritos, {len(missoes)} missões.")
else:
    arq.write_text(texto, encoding="utf-8")
    print(f"conteudo/jogo.json gerado: {len(escritos)} de {len(mundos)} mundos escritos, {len(missoes)} missões, {len(texto) // 1024} KB.")
