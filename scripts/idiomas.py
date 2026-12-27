"""Cómo va cada idioma: qué falta y qué se quedó viejo porque cambió el español."""
import sys, i18n
from atlas import assemble
P=assemble("content/pilots"); found,late=i18n.load_all({x["period"] for e in P for x in e["translations"][e["meta"]["defaultLocale"]]["contexts"]})
for x in found[1:]+late: print(f"{x.name}: interfaz {getattr(x,'share',1):.0%}"+("" if x in found else "  (no se publica todavía)"))
for e in P:
    total=len(i18n.texts(e["meta"],e["translations"][e["meta"]["defaultLocale"]]))
    for c,m in e["missing"].items():
        if c!=e["meta"]["defaultLocale"]: print(f"{e['meta']['key']} en {c}: {total-len(m)} de {total}"+("" if m else "  completa, con páginas propias")); [print("   -",k) for k in m if "-v" in sys.argv]
