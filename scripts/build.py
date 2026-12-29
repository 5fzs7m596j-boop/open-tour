"""Build the self-contained, private demo. Run at the repository root."""
import re, base64, json, hashlib, sys, shutil
from pathlib import Path
from check import validate, load

def read(path):
    return Path(path).read_text(encoding="utf8")

from bundle import join, seal, public, lock
from atlas import assemble
import pages
from pages import settings
pilots=assemble("content/pilots")
lock(pilots)
PUB="--public" in sys.argv
data=[public(e) for e in pilots+([] if PUB else assemble())]
for field in ("key","namespace"):
    if len({d["meta"][field] for d in data})!=len(data):
        raise ValueError("Destination identity shared across pilot and fiction channels")
import i18n
for d,e in zip(data,pilots+([] if PUB else assemble())):
    about=e.get("about",{}); d.pop("about",None); d.pop("missing",None); people=d.pop("people",[])
    d["brief"]={l:dict(name=next(x["name"] for x in c["destinations"] if x["id"]==d["meta"]["key"]),tours=len(c["collections"]),description=about.get(l,{}).get("description",""),country=about.get(l,{}).get("country",""),partial=len(e.get("missing",{}).get(l,[]))>8) for l,c in d["translations"].items()}
    if not PUB: d["translations"]={l:c for l,c in d["translations"].items() if l==d["meta"]["defaultLocale"] or d["meta"]["fictional"]}; d["meta"]["locales"]=list(d["translations"])
    for c in d["translations"].values(): c["people"]=people
qr="data:image/svg+xml;base64,"+base64.b64encode(Path("apps/walk/qr.svg").read_bytes()).decode()
parts=["packages/core/i18n.mjs","packages/core/atlas.mjs","packages/core/walk.mjs","packages/core/catalog.mjs","packages/io/store.mjs","packages/io/prefs.mjs",
       "apps/walk/art.mjs","apps/walk/cover.mjs","packages/core/access.mjs","packages/core/beta.mjs","packages/core/route.mjs","packages/maps/geo.mjs","apps/walk/entry.mjs","apps/walk/people.mjs","apps/walk/nav.mjs","packages/maps/map.mjs","apps/walk/app.mjs"]
if not PUB: parts.append("apps/walk/demo.mjs")
source=join(parts)
dump=lambda x:json.dumps(x,ensure_ascii=False,separators=(",",":")).replace("<","\\u003c")
out=Path("publico" if PUB else "demo"); conf=settings("--exigir-contacto" in sys.argv); brand=conf["nombre"]
langs=[i18n.Lang("es","Español","Ver en español")]
if PUB:
    # El índice viaja en la página. Los textos de cada ciudad, en su archivo, con nombre por huella y descarga solo al elegirla.
    langs,late=i18n.load_all({x["period"] for e in pilots for x in e["translations"][e["meta"]["defaultLocale"]]["contexts"]})
    for x in late: print(f"AVISO  {x.name}: interfaz al {x.share:.0%}. Se publicará a partir del {i18n.READY:.0%}")
    shutil.rmtree(out,ignore_errors=True); (out/"ciudades").mkdir(parents=True)
    for d in data:
        d["packs"]={}
        for locale,c in d.pop("translations").items():
            for x in c["contexts"]: x["license"]="© Open Tour"
            raw=json.dumps(c,ensure_ascii=False,separators=(",",":")).replace("Open Tour",brand).encode(); h=hashlib.sha256(raw)
            url=f"ciudades/{d['meta']['key']}.{locale}.{h.hexdigest()[:12]}.json"; (out/url).write_bytes(raw)
            d["packs"][locale]=dict(url=url,integrity="sha256-"+base64.b64encode(h.digest()).decode())
def script(lang):
    words={} if lang.code=="es" else {k:v for k,v in lang.strings.items() if k in ui}
    js="const license="+json.dumps(read("vendor/Leaflet-LICENSE.txt"))+"\n"+source
    if PUB:
        js=js.replace("/*PUBLIC*/false","true").replace("/*INBOX*/false","true" if conf["aportes"] else "false").replace("/*ISSUES*/''",json.dumps(conf["repo"]+"/issues/new/choose" if conf["repo"] else "")).replace("/*CONTACT*/{name:'',mail:''}",dump(dict(name=conf["name"],mail=conf["mail"])))
        js=js.replace("/*DICT*/{}",dump(words)).replace("/*BASE*/''",json.dumps("../" if lang.path else "")).replace("/*LANGS*/[]",dump([dict(code=x.code,name=x.name,offer=x.offer,path=x.path) for x in langs]))
    return js.replace("/*QR*/",'""' if PUB else json.dumps(qr)).replace("/*CATALOG*/[]",dump(data))  # el contenido va el último: nada lo reinterpreta
ui=set(i18n.interface({x["period"] for e in pilots for x in e["translations"][e["meta"]["defaultLocale"]]["contexts"]}))
FACES=[("Barlow",400,"barlow-400"),("Barlow",600,"barlow-600"),("Barlow Condensed",600,"barlow-condensed-600")]
fonts="".join(f'@font-face{{font-family:"{n}";font-weight:{w};font-display:swap;src:url({f"ROOTfonts/{f}.woff2" if PUB else "data:font/woff2;base64,"+base64.b64encode(Path(f"vendor/fonts/{f}.woff2").read_bytes()).decode()}) format("woff2")}}' for n,w,f in FACES)
if PUB: fonts+="".join(f'@font-face{{font-family:"{n}";font-weight:{w};font-display:swap;src:url(ROOTfonts/{f}-ext.woff2) format("woff2");unicode-range:U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF}}' for n,w,f in FACES)  # solo se descarga si aparece una letra de estas
css=re.sub(r"url\(images/.*?\)","none",read("vendor/leaflet.css"))
leaflet=read("vendor/leaflet.js").split("//# sourceMappingURL")[0]
def page(lang):
    root="../" if lang.path else ""; shell=read("apps/walk/shell.html")
    shell=shell.replace("script-src 'unsafe-inline'", "script-src /*SCRIPT-HASHES*/")
    if not PUB: shell=re.sub(r'^<link rel="(?:icon|apple-touch-icon|manifest)"[^>]*>\n','',shell,flags=re.M)
    for es in SHELL:
        if es not in shell: raise ValueError("La plantilla ha cambiado: "+es)
        shell=shell.replace(es,es.replace(es[1:-1],lang(es[1:-1])))
    html=shell.replace('<html lang="es"',f'<html lang="{lang.code}" dir="{lang.dir}"').replace("/*CSS*/",fonts.replace("ROOT",root)+css+read("apps/walk/style.css")+read("apps/walk/landing.css")+read("apps/walk/marca.css")).replace("/*LEAFLET*/",leaflet)
    if PUB: html=html.replace("BETA PRIVADA   /   0.6","")
    return seal(html.replace("/*APP*/","'use strict';\n(()=>{\n"+script(lang)+"\n})();").replace("Open Tour",brand))
SHELL=['>Paseo<','>Explorar<','>Contexto<','"Opciones"','"Mostrar mi posición"','"Acercar"','"Alejar"','"Ver todo el mapa"','"Cerrar"']
out.mkdir(exist_ok=True)
if PUB:
    pages.BRAND=brand; book=pages.write(pilots,conf,out,langs); pages.rename(out,brand)
    for lang in langs:
        text=pages.home(page(lang).replace(f"<title>{brand}</title>","<title>Open Tour</title>"),conf,lang,langs,book[lang.code]).replace("Open Tour",brand)
        (out/lang.path).mkdir(exist_ok=True); (out/lang.path/"index.html").write_text(text,encoding="utf8")
raw=(out/"index.html").read_bytes() if PUB else page(langs[0]).encode("utf-8")
(out/"index.html").write_bytes(raw)
digest=hashlib.sha256(raw).hexdigest()
if not PUB: (out/"ot-sw.js").write_text(read("apps/walk/sw.js").replace("DIGEST",digest))
# Cabeceras para un alojamiento estático. Lo que una etiqueta meta no puede imponer.
indexable=PUB and conf["site"]
(out/"_headers").write_text("""/*
  X-Content-Type-Options: nosniff
ROBOTS  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: geolocation=(GEO), camera=(), microphone=()
  Content-Security-Policy: frame-ancestors 'none'
  Cache-Control: no-cache
""".replace("GEO","self").replace("ROBOTS","" if indexable else "  X-Robots-Tag: noindex, nofollow\n")+("""/fonts/*
  ! Cache-Control
  Cache-Control: public, max-age=31536000, immutable
/ciudades/*
  ! Cache-Control
  Cache-Control: public, max-age=31536000, immutable
/api/*
  Access-Control-Allow-Origin: *
/i18n/*
  Access-Control-Allow-Origin: *
/*.md
  Content-Type: text/markdown; charset=utf-8
""" if PUB else ""))
# No bloquear el rastreo: si un buscador no puede leer la página, tampoco ve su noindex y podría listar la dirección.
(out/"robots.txt").write_text("User-agent: *\nAllow: /\n"+(f"\nSitemap: {conf['site']}/sitemap.xml\n" if indexable else ""))
print(len(raw),digest)
