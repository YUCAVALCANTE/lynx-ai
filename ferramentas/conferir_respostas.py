"""Confere se a resposta certa não denuncia a si mesma pela posição ou pelo tamanho.

Vale para as perguntas de escolha única (etapas, transferência e revisão), para as escolhas
dentro do laboratório (correções da prova de revisão, pergunta final da rubrica, decisão do contrafactual) e para
as decisões do projeto final, em português e em inglês. Roda no CI: se alguém escrever perguntas novas com a certa
sempre em A ou sempre a mais longa, o teste falha.
"""
import json, sys
from collections import Counter
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
MIN_POSICAO = 0.25   # cada posição recebe pelo menos 25% das certas
MAX_MAIS_LONGA = 0.40  # a certa é a opção mais longa em no máximo 40% das perguntas


def perguntas(c):
    for mid, m in c["missoes"].items():
        etapas = list(m.get("etapas", [])) + [m.get("transf")] + list(m.get("revisao", []))
        for e in etapas:
            if not e:
                continue
            if e.get("tipo") == "escolha":
                yield mid, [o["texto"] for o in e["opcoes"]], [o["certa"] for o in e["opcoes"]].index(True)
            for t in e.get("trechos", []):
                if t.get("correcoes"):
                    yield mid, [o["texto"] for o in t["correcoes"]], [o["certa"] for o in t["correcoes"]].index(True)
            for k in ("final", "decisao"):
                if e.get(k):
                    yield mid, [o["texto"] for o in e[k]["opcoes"]], [o["certa"] for o in e[k]["opcoes"]].index(True)
    for d in c.get("projeto", {}).get("decisoes", []):
        if "opcoes" not in d:  # decisão sem alternativas (laboratório no projeto final)
            continue
        pts = [o["pontos"] for o in d["opcoes"]]
        yield "projeto", [o["texto"] for o in d["opcoes"]], pts.index(max(pts))


def medir(c):
    lista = list(perguntas(c))
    pos = Counter(i for _, _, i in lista)
    longa = {}
    for lg in ("pt", "en"):
        tam = lambda o: len(o[lg] if isinstance(o, dict) else o)
        longa[lg] = sum(1 for _, ops, i in lista
                        if tam(ops[i]) == max(tam(o) for o in ops) and sum(tam(o) == tam(ops[i]) for o in ops) == 1)
    return len(lista), pos, longa


def main():
    c = json.loads((RAIZ / "conteudo" / "jogo.json").read_text(encoding="utf-8"))
    n, pos, longa = medir(c)
    falhas = []
    letras = "ABCD"
    print(f"{n} perguntas de escolha única")
    for k in range(3):
        parte = pos.get(k, 0) / n
        print(f"  certa em {letras[k]}: {pos.get(k, 0)} ({parte:.0%})")
        if parte < MIN_POSICAO:
            falhas.append(f"poucas certas em {letras[k]} ({parte:.0%} < {MIN_POSICAO:.0%})")
    for lg, q in longa.items():
        parte = q / n
        print(f"  certa é a mais longa ({lg}): {q} ({parte:.0%})")
        if parte > MAX_MAIS_LONGA:
            falhas.append(f"a certa é a mais longa em {parte:.0%} das perguntas ({lg}); limite {MAX_MAIS_LONGA:.0%}")
    if falhas:
        print("FALHOU:\n  " + "\n  ".join(falhas))
        sys.exit(1)
    print("ok: a posição e o tamanho não entregam a resposta")


if __name__ == "__main__":
    main()
