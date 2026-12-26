"""Lynx.ai: gera os carimbos (selos de conquista) em img/selos/<id>.svg, em folha estampada (lilás e prata) sobre o papel azul-noite.

Cada carimbo é de borracha: borda serrilhada, anel duplo, um desenho só dele no meio (da mesma família dos
ícones dos mundos), tinta falhada (ruído que abre falhas), leve tremor na borda, giro próprio e desregistro
(uma segunda passada em ocre, deslocada). Sem palavras: vale em PT e EN.
Uso: python3 ferramentas/gerar_selos.py [--conferir]"""
import math
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
DEST = RAIZ / "img" / "selos"
AZUL, TIJOLO, OCRE = "#b49cf0", "#d3d8e2", "#6f5bc0"  # lilás, prata e a sombra da folha (desregistro)

# desenho de cada selo, em traço, numa caixa de 64 x 64 centrada em (32, 32)
DESENHOS = {
    # primeira prova: a página com o carimbo
    "primeira": '<rect x="14" y="8" width="36" height="48" rx="2"/><path d="M21 17 H43 M21 24 H43 M21 31 H36"/><path d="M24 44 L30 49 L41 38"/>',
    # ato 1, descobrir: a lâmpada da redação
    "ato-1": '<path d="M24 40 Q14 30 20 18 Q32 4 44 18 Q50 30 40 40 Z"/><path d="M25 46 H39 M27 52 H37"/><path d="M32 24 V36 M27 29 L32 24 L37 29"/>',
    # ato 2, fundamentar: a prova de página com o trecho marcado
    "ato-2": '<rect x="14" y="8" width="36" height="48" rx="2"/><path d="M21 18 H43 M21 25 H43 M21 46 H35"/><ellipse cx="31" cy="35" rx="12" ry="5"/>',
    # ato 3, investigar: a lupa sobre o número
    "ato-3": '<circle cx="27" cy="27" r="15"/><path d="M38 38 L52 52"/><path d="M20 31 L25 21 L27 31 M31 22 H35 L31 31 H36"/>',
    # ato 4, entregar: o envelope fechado com o visto
    "ato-4": '<rect x="8" y="16" width="48" height="34" rx="2"/><path d="M8 18 L32 36 L56 18"/><path d="M24 44 L30 49 L41 38"/>',
    # caso novo sem ajuda: a ficha que vira outra (seta saindo)
    "transferir": '<rect x="9" y="14" width="24" height="30" rx="2"/><path d="M15 22 H27 M15 29 H27 M15 36 H23"/>'
                  '<path d="M34 40 Q46 40 48 26"/><path d="M42 30 L48 24 L54 31"/>',
    # certeza calibrada: o mostrador com o ponteiro no meio
    "calibrado": '<path d="M10 42 A22 22 0 0 1 54 42"/><path d="M32 42 L41 25"/><circle cx="32" cy="42" r="3.5" class="cheio"/>'
                 '<path d="M14 33 l4 2 M22 24 l3 4 M32 20 v5 M42 24 l-3 4 M50 33 l-4 2"/>',
    # regressão em dia: o relógio com a seta de volta
    "revisao": '<circle cx="32" cy="34" r="18"/><path d="M32 24 V34 L40 39"/><path d="M14 22 L14 12 M14 22 L24 22"/>',
    # três dias seguidos: o calendário com três marcas
    "sequencia": '<rect x="10" y="14" width="44" height="38" rx="3"/><path d="M10 24 H54 M20 9 V18 M44 9 V18"/>'
                 '<path d="M17 38 l4 5 l6 -9 M29 38 l4 5 l6 -9 M41 38 l4 5 l6 -9"/>',
    # fluxo aprovado: o fluxograma com o visto
    "projeto": '<rect x="8" y="10" width="16" height="12" rx="2"/><rect x="40" y="10" width="16" height="12" rx="2"/><path d="M24 16 H40 M48 22 V30"/><circle cx="48" cy="44" r="12"/><path d="M42 44 L47 49 L55 39"/>',
}
TINTA = {"primeira": AZUL, "ato-1": TIJOLO, "ato-2": AZUL, "ato-3": TIJOLO, "ato-4": AZUL,
         "transferir": TIJOLO, "calibrado": AZUL, "revisao": TIJOLO, "sequencia": AZUL, "projeto": TIJOLO}


def serrilha(cx, cy, r, dentes=36, prof=3.2):
    pts = []
    for i in range(dentes * 2):
        a = math.pi * 2 * i / (dentes * 2)
        rr = r if i % 2 == 0 else r - prof
        pts.append(f"{cx + rr * math.cos(a):.2f} {cy + rr * math.sin(a):.2f}")
    return "M" + " L".join(pts) + "Z"


def carimbo(sid, n):
    tinta = TINTA[sid]
    giro = [-9, 6, -4, 8, -7, 5, -10, 7, -5, 9][n % 10]
    semente = 11 + n * 7
    desenho = DESENHOS[sid]
    corpo = (f'<path d="{serrilha(60, 60, 54)}" fill="none" stroke-width="2.6"/>'
             f'<circle cx="60" cy="60" r="46" fill="none" stroke-width="3.6"/>'
             f'<circle cx="60" cy="60" r="41.5" fill="none" stroke-width="1.6"/>'
             f'<g transform="translate(23.2 23.2) scale(1.15)" fill="none" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">{desenho}</g>')
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120">
<defs>
  <filter id="t{n}" x="-5%" y="-5%" width="110%" height="110%">
    <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="1" seed="{semente}" result="grao"/>
    <feDisplacementMap in="SourceGraphic" in2="grao" scale="1.3" xChannelSelector="R" yChannelSelector="G" result="tremido"/>
    <feTurbulence type="fractalNoise" baseFrequency=".07" numOctaves="2" seed="{semente + 3}" result="manchas"/>
    <feColorMatrix in="manchas" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.2 2.05" result="falhas"/>
    <feComposite in="tremido" in2="falhas" operator="in" result="falhado"/>
    <feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="1" seed="{semente + 5}" result="fino"/>
    <feColorMatrix in="fino" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.4 1.75" result="poros"/>
    <feComposite in="falhado" in2="poros" operator="in"/>
  </filter>
</defs>
<style>.cheio{{fill:currentColor}}</style>
<g transform="rotate({giro} 60 60)">
  <g color="{OCRE}" stroke="{OCRE}" opacity=".55" transform="translate(2.4 1.8)" filter="url(#t{n})">{corpo}</g>
  <g color="{tinta}" stroke="{tinta}" filter="url(#t{n})">{corpo}</g>
</g>
</svg>
'''


def main():
    conferir = "--conferir" in sys.argv
    DEST.mkdir(parents=True, exist_ok=True)
    diferentes = []
    for n, sid in enumerate(DESENHOS):
        alvo = DEST / f"{sid}.svg"
        novo = carimbo(sid, n)
        if conferir:
            if not alvo.exists() or alvo.read_text() != novo:
                diferentes.append(alvo.name)
        else:
            alvo.write_text(novo)
    if conferir:
        if diferentes:
            sys.exit(f"img/selos desatualizado: {', '.join(diferentes)} (rode python3 ferramentas/gerar_selos.py)")
        print("img/selos em dia.")
    else:
        print(f"{len(DESENHOS)} carimbos em img/selos/.")


if __name__ == "__main__":
    main()
