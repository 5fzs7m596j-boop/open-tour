"""Páginas que leen buscadores, asistentes y agentes: HTML sin JavaScript, su copia en Markdown y una API de archivos.
Todo sale de content/pilots. No hay textos que mantener dos veces.
La web pide no ser indexada hasta que se configura `site`, la dirección definitiva."""
import base64, hashlib, html as H, json, math, os, re, shutil, unicodedata
from pathlib import Path
import i18n

URLS=Path("content/urls.json")
MARCA=Path("apps/site/marca.json")
CONFIG=Path("apps/walk/publico.json")
TOPIC={"legend":"Leyenda","history":"Historia documentada","observation":"Para mirar"}

def settings(strict=False):
    c={**dict(name="",mail="",site="",repo="",aportes=""),**json.loads(CONFIG.read_text(encoding="utf8"))}
    for key in c: c[key]=(os.environ.get("OT_"+key.upper()) or c[key]).strip().rstrip("/")
    if c["aportes"] not in ("","si"): raise ValueError("aportes es si o vacío")
    c.update(json.loads(MARCA.read_text(encoding="utf8")))
    c["nombre"]=os.environ.get("OT_NOMBRE") or c["nombre"]
    if re.search(r"[<>\"&\\]",c["nombre"]): raise ValueError("El nombre de marca no admite signos de código")
    if c["site"] and not re.fullmatch(r"https://[a-z0-9.-]+(/[\w.-]+)*",c["site"]): raise ValueError("site debe ser una dirección https completa")
    if c["repo"] and not re.fullmatch(r"https://github\.com/[\w.-]+/[\w.-]+",c["repo"]): raise ValueError("repo debe ser https://github.com/usuario/proyecto")
    if c["mail"] and not re.fullmatch(r"[^\s@<>\"]+@[^\s@<>\"]+\.[a-z]{2,}",c["mail"]): raise ValueError("mail no parece un correo")
    if (strict or c["site"]) and not (c["name"] and c["mail"]):
        raise ValueError("Faltan name y mail del responsable en apps/walk/publico.json, o OT_NAME y OT_MAIL. La web pública tiene que decir quién responde")
    return c

def slug(s):
    s=unicodedata.normalize("NFD",s).encode("ascii","ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+","-",s).strip("-")

def meters(points):
    return sum(math.hypot((a[0]-b[0])*math.cos(math.radians(a[1])),a[1]-b[1])*111320 for a,b in zip(points,points[1:]))

def km(m): return f"{m/1000:.1f}".replace(".",",")+" km" if m>=950 else f"{round(m/50)*50} m"
def clean(s): return re.sub(r"^(LEYENDA|TRADICIÓN)\. ","",s)
def cut(s,n=155):
    if len(s)<=n: return s
    return s[:n].rsplit(" ",1)[0].rstrip(",.;:")+"…"
def maps(p): return f"https://www.google.com/maps/dir/?api=1&travelmode=walking&destination={p[1]},{p[0]}"
def joined(a): return a[0] if len(a)==1 else ", ".join(a[:-1])+" y "+a[-1]

class Page:
    """Un documento con dos salidas. Los bloques son (tipo, valor)."""
    def __init__(self,path,title,description,heading,crumbs,app,image,updated,share=None):
        self.__dict__.update(path=path,title=title,description=description,heading=heading,crumbs=crumbs,app=app,image=image,share=share or image,updated=updated,blocks=[],data=[])
    def add(self,*blocks): self.blocks+=blocks; return self

def links(items,root,md=False):
    out=[]
    for text,url,note in items:
        url=url if url.startswith("https://") else root+url
        out.append(f"- [{text}]({url})"+(f": {note}" if note else "") if md else f'<li><a href="{H.escape(url)}">{H.escape(text)}</a>'+(f"<span>: {H.escape(note)}</span>" if note else "")+"</li>")
    return "\n".join(out)

SYMBOL=Path("apps/site/simbolo.svg").read_text(encoding="utf8").strip()
FACES=(("Barlow",400,"barlow-400"),("Barlow",600,"barlow-600"),("Barlow Condensed",600,"barlow-condensed-600")); EXT="U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF"
def style(root): return "".join(f'@font-face{{font-family:"{n}";font-weight:{w};font-display:swap;src:url({root}fonts/{f}{x}.woff2) format("woff2"){r}}}' for n,w,f in FACES for x,r in (("",""),("-ext",";unicode-range:"+EXT)))+CSS
def icons(root): return f'<link rel="icon" href="{root}img/icono.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="{root}img/icono-180.png"><link rel="manifest" href="{root}manifest.webmanifest"><meta name="theme-color" content="#ffffff">'
CSS="""*{box-sizing:border-box}body{margin:0;background:#fff;color:#17211e;font:18px/1.55 Barlow,-apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif}
header,main,footer{max-width:760px;margin:auto;padding:16px 20px}header a{display:inline-flex;align-items:center;gap:9px;font:600 24px "Barlow Condensed",Barlow,sans-serif;color:inherit;text-decoration:none}header svg{width:32px;border-radius:7px}h1,h2,h3{font-family:"Barlow Condensed",Barlow,sans-serif;font-weight:600;line-height:1.06}
h1{font-size:clamp(34px,8vw,54px);margin:12px 0 0;text-wrap:balance}.plate{display:inline-block;max-width:100%;font-size:clamp(32px,7.5vw,50px);background:#1d4e9e;color:#fff;border-radius:9px;padding:.3em .55em .36em;line-height:1;box-shadow:inset 0 0 0 3px #1d4e9e,inset 0 0 0 5px #fff}h2{font-size:30px;margin:42px 0 6px}h3{font-size:24px;margin:26px 0 2px}
p{margin:8px 0 14px}a{color:#1d4e9e}img{width:100%;height:auto;border-radius:10px;display:block;margin:14px 0 0}nav{font-size:15px}.go{display:inline-block;background:#1d4e9e;color:#fff;font-weight:600;text-decoration:none;border-radius:9px;padding:12px 20px;margin:8px 0}.tag{font-size:16px;font-weight:600;margin:0}.legend{color:#9b2c4a}.history{color:#1d4e9e}.observation{color:#1e6b52}.said{border-left:4px solid #1d4e9e;padding-left:14px;margin:18px 0}.said h3{margin:0}.note{background:#fff4d1;color:#4a3a06;border-radius:10px;padding:12px 16px}li{margin:8px 0}li span,small,footer{color:#566560}footer{border-top:1px solid #d5dbd8;margin-top:40px;font-size:16px}a:focus-visible{outline:3px solid #17211e;outline-offset:2px}"""

def render(p,conf,alternates,langs):
    t=p.lang
    depth=p.path.count("/"); root="../"*depth or "./"; site=conf["site"]; e=H.escape; body=[]; md=[f"# {p.heading}",""]
    for kind,v in p.blocks:
        if kind=="p": body.append(f"<p>{e(v)}</p>"); md+=[v,""]
        elif kind=="h2": body.append(f"<h2>{e(v)}</h2>"); md+=["## "+v,""]
        elif kind=="h3": body.append(f"<h3>{e(v)}</h3>"); md+=["### "+v,""]
        elif kind=="tag": body.append(f'<p class="tag {v[0]}">{e(v[1])}</p>'); md+=[f"*{v[1]}*",""]
        elif kind=="said":
            safe=f' <a href="{e(v["fuente"])}" rel="ugc nofollow noopener">{e(t("Fuente"))}</a>' if v["fuente"] else ""; by=e(v["firma"])
            body.append(f'<article class="said" lang="{e(v["idioma"])}" dir="auto"><h3>{e(v["titulo"])}</h3><p>{e(v["texto"])}</p><small>{by}{safe}</small></article>'); md+=[f"### {v['titulo']} [{v['idioma']}]","",v["texto"],"",v["firma"]+" "+v["fuente"],""]
        elif kind=="note": body.append(f'<p class="note">{e(v)}</p>'); md+=["> "+v,""]
        elif kind=="go": body.append(f'<p><a class="go" href="{e(root+v[1])}">{e(v[0])}</a></p>'); md+=[f"[{v[0]}]({(site+'/' if site else root)+v[1]})",""]
        elif kind in ("ul","ol"): body.append(f"<{kind}>{links(v,root)}</{kind}>"); md+=[links(v,site+"/" if site else root,True),""]
    home=t.path; trail=" › ".join([f'<a href="{root+home}">{e(t("Inicio"))}</a>']+[f'<a href="{root+u}">{e(n)}</a>' for n,u in p.crumbs]+[e(p.heading)])
    url=f"{site}/{p.path}"; head=""
    if site:
        crumbs=[("Open Tour",f"{site}/{home}")]+[(n,f"{site}/{u}") for n,u in p.crumbs]+[(p.heading,url)]
        graph=[{**d,"@id":url+"#"+d["@type"].lower()} if "@id" not in d else d for d in p.data]+[
          {"@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":i+1,"name":n,"item":u} for i,(n,u) in enumerate(crumbs)]},
          {"@type":"WebPage","@id":url,"url":url,"name":p.title,"inLanguage":t.code,"dateModified":p.updated,"isPartOf":{"@id":f"{site}/{home}#web"},"publisher":{"@id":site+"/#responsable"}}]
        image=f'{site}/{p.share}'
        head=f'<link rel="canonical" href="{e(url)}"><meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1"><meta property="og:url" content="{e(url)}"><meta property="og:image" content="{e(image)}"><meta name="twitter:card" content="summary_large_image">'+hreflang(alternates,site)+ld(graph)
    else: head='<meta name="robots" content="noindex, nofollow">'
    who=e(conf["name"] or "Open Tour")
    others=[(x,alternates[x.code]) for x in langs if x.code!=t.code and x.code in alternates]
    menu=f'<p>{e(t("En otros idiomas:"))} '+", ".join(f'<a lang="{x.code}" hreflang="{x.code}" href="{root+u}">{e(x.name)}</a>' for x,u in others)+f'. <a href="{root}{home}traducir/">{e(t("Traduce a tu idioma"))}</a></p>'
    page=f"""<!doctype html><html lang="{t.code}" dir="{t.dir}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src 'self' data:; font-src 'self'; manifest-src 'self'; base-uri 'none'; form-action 'none'">
<title>{e(p.title)}</title><meta name="description" content="{e(p.description)}"><meta property="og:title" content="{e(p.title)}"><meta property="og:description" content="{e(p.description)}"><meta property="og:type" content="article"><meta property="og:locale" content="{t.code.replace('-','_')}">
<link rel="alternate" type="text/markdown" href="index.md">{icons(root)}{head}<style>{style(root)}</style></head><body>
<header><a href="{root+home or './'}">{SYMBOL.replace("<svg ",'<svg aria-hidden="true" ',1)}Open Tour</a></header><main><nav aria-label="{e(t("Inicio"))}">{trail}</nav><h1{' class="plate"' if p.plate else ""}>{e(p.heading)}</h1>
<img src="{root+p.image}" width="1200" height="630" alt="" fetchpriority="high">
{chr(10).join(body)}</main><footer><p>{e(t("Actualizado:"))} <time datetime="{p.updated}">{t.date(p.updated)}</time>. {who}. <a href="{root}{home}{slug(t("sobre"))}/">{e(t("Cómo se hace esta guía"))}</a>, <a href="index.md">{e(t("Versión en texto"))}</a></p>{menu}</footer></body></html>
"""
    front=f"---\ntitle: {json.dumps(p.title,ensure_ascii=False)}\ndescription: {json.dumps(p.description,ensure_ascii=False)}\n"+(f"url: {url}\n" if site else "")+f"updated: {p.updated}\nlanguage: {t.code}\n---\n\n"
    return page,front+"\n".join(md).strip()+"\n"

def hreflang(alternates,site):
    """Cada versión señala a todas las demás y a sí misma. x-default es el inglés si lo hay."""
    if len(alternates)<2: return ""
    default=alternates.get("en",alternates.get("es"))
    return "".join(f'<link rel="alternate" hreflang="{c}" href="{site}/{u}">' for c,u in alternates.items())+f'<link rel="alternate" hreflang="x-default" href="{site}/{default}">'

def ld(graph): return '<script type="application/ld+json">'+json.dumps({"@context":"https://schema.org","@graph":graph},ensure_ascii=False,separators=(",",":")).replace("<","\\u003c")+"</script>"

def city_pages(entry,conf,lang):
    t=lang; m=entry["meta"]; key=m["key"]; code=lang.code if lang.code in entry["translations"] else m["defaultLocale"]; c=entry["translations"][code]; site=conf["site"]; root=lang.path
    name=next(x["name"] for x in c["destinations"] if x["id"]==key); P={p["id"]:p for p in c["places"]}; S={s["id"]:s for s in c["sources"]}
    here=f"{root}{key}/"; url={i:f"{here}{slug(p['name']) or i}/" for i,p in P.items()}
    if len(set(url.values()))!=len(url): raise ValueError(f"{key} {code}: dos lugares comparten dirección")
    image=f"img/{m['art']}.jpg" if Path(f"apps/site/img/{m['art']}.jpg").exists() else "img/neutral.jpg"
    share=f"img/og-{key}.jpg" if Path(f"apps/site/img/og-{key}.jpg").exists() else "img/og.jpg"
    updated=max(x["updatedOn"] for x in c["contexts"]); stories={i:[x for x in c["contexts"] if i in x["placeIds"]] for i in P}; people={i:[x for x in entry["people"] if x["lugar"]==i] for i in P}
    for i in P: stories[i].sort(key=lambda x:x["id"]!=P[i]["primaryContextId"])
    main=max(c["collections"],key=lambda r:len(r["placeIds"])); walk=lambda r:f"{here}{slug(t("paseos"))}/{slug(r['title']) or r['id']}/"
    mins=lambda r:sum(P[i]["dwellMin"] for i in r["placeIds"]); far=lambda x:t.number(x/1000)+" km" if x>=950 else f"{max(50,round(x/50)*50)} m"; dist=lambda r:far(meters([P[i]["point"] for i in r["placeIds"]]))
    size=lambda r:t("{0} paradas y unos {1} min de visita.",len(r["placeIds"]),mins(r))
    src=lambda ids:("ul",[(S[i]["title"],S[i]["url"],t.date(S[i]["date"])) for i in dict.fromkeys(ids)])
    warn=t("Recorrido preparado con documentación. Nadie lo ha comprobado todavía a pie: respeta las señales y confirma los horarios antes de ir.")
    author={"@id":site+"/#responsable"}; pages=[]; app=f"{root}#/{key}"; short=lambda x:clean(x["short"])
    def page(id,path,title,description,heading,crumbs,when=updated): q=Page(path,title,description,heading,crumbs,app,image,when,share); q.id=f"{key}/{id}"; q.lang=lang; q.plate=id in P; pages.append(q); return q
    # Ciudad
    first,last=P[main["placeIds"][0]],P[main["placeIds"][-1]]; about=entry["about"][code]
    pg=page("",here,t("Qué ver en {0} a pie: {1} paseos gratis con historia",name,len(c["collections"]))+" | Open Tour",cut(t("{0} paseos gratis por {1} para hacer por tu cuenta, con {2} paradas, historias, leyendas y fuentes.",len(c["collections"]),name,len(P))+" "+about["description"]+"."),t("Qué ver en {0} a pie",name),[])
    pg.add(("p",t("El paseo más completo por {0} une {1} lugares, de {2} a {3}. Son unos {4} minutos de visita y al menos {5} andando, medidos en línea recta. Es gratis y no hay que registrarse.",name,len(main["placeIds"]),first["name"],last["name"],mins(main),dist(main))),
        ("go",(t("Empezar en {0}",name),app)),("h2",t("Paseos")),("ul",[(r["title"],walk(r),size(r)+" "+r["tip"]) for r in c["collections"]]),("h2",t("Lugares que ver en {0}",name)))
    for i in main["placeIds"]+[i for i in P if i not in main["placeIds"]]: pg.add(("h3",P[i]["name"]),("p",short(stories[i][0])),("ul",[(t("Historia y curiosidades de {0}",P[i]["name"]),url[i],"")]))
    for x in c["contexts"]:
        if not x["placeIds"]: pg.add(("h2",x["title"]),("p",x["short"]),("p",x["long"]))
    least=min(c["collections"],key=mins)
    pg.add(("h2",t("Preguntas frecuentes")),("h3",t("¿Cuánto se tarda en recorrer {0} con esta guía?",name)),("p",t("El paseo completo pide unos {0} minutos de visita, más lo que tardes en andar. El más corto, «{1}», unos {2}.",mins(main),least["title"],mins(least))),
        ("h3",t("¿Cuesta dinero?")),("p",t("La guía es gratis. Algunos lugares cobran por entrar, y los paseos están pensados para disfrutarse desde fuera.")),
        ("h3",t("¿Necesito instalar algo?")),("p",t("No. Se abre en el navegador del móvil. Necesita conexión.")),("note",warn))
    pg.data=[{"@type":"TouristDestination","name":name,"description":pg.description,"address":{"@type":"PostalAddress","addressCountry":m["country"],"addressLocality":name},"image":f"{site}/{image}","includesAttraction":[{"@type":"TouristAttraction","@id":f"{site}/{url[i]}#touristattraction","name":P[i]["name"],"url":f"{site}/{url[i]}"} for i in P]}]
    # Lugares
    for i,p in P.items():
        xs=stories[i]; n=p["name"]; inside=[r for r in c["collections"] if i in r["placeIds"]]; best=max(inside,key=lambda r:len(r["placeIds"]),default=None)
        pg=page(i,url[i],(n if name in n else f"{n}, {name}")+": "+t("historia y curiosidades")+" | Open Tour",cut(t("{0}, en {1}: {2}. Relatos con fuentes y un paseo gratis para llegar.",n,name,"; ".join(x["title"] for x in xs[:3])),158),n,[(name,here)],max(x["updatedOn"] for x in xs))
        pg.add(("p",t("{0} se visita en unos {1} minutos. Aquí tienes {2} relatos cortos, con sus fuentes.",n,p["dwellMin"],len(xs))+(" "+t("Es una de las paradas de «{0}», un paseo a pie por {1}.",best["title"],name) if best else "")))
        for x in xs: pg.add(("h2",x["title"]),("tag",(x["kind"],f"{t(TOPIC[x['kind']])}, {t(x['period'])}")),("p",short(x)),("p",x["long"]))
        if people[i]: pg.add(("h2",t("Lo que cuenta la gente")),*[("said",x) for x in people[i]])
        if p.get("access"): pg.add(("h2",t("Antes de ir")),("note",f"{p['access']['note']} ({t.date(p['access']['checked'])})"))
        pg.add(("h2",t("Cómo llegar")),("p",t("El punto es aproximado: {0}, {1}.",p["point"][1],p["point"][0])),("ul",[(t("Abrir en Google Maps"),maps(p["point"]),"")]))
        if best: pg.add(("go",(t("Hacer el paseo desde aquí"),f"{app}/{best['id']}/{i}")),("h2",t("Paseos que pasan por aquí")),("ul",[(r["title"],walk(r),r["focus"]) for r in inside]))
        near=sorted((q for q in P if q!=i),key=lambda q:meters([p["point"],P[q]["point"]]))[:3]
        pg.add(("h2",t("Muy cerca")),("ul",[(P[q]["name"],url[q],t("a unos {0} en línea recta",far(meters([p["point"],P[q]["point"]])))) for q in near]),("h2",t("Fuentes")),src([s for x in xs for s in x["sourceIds"]]+([p["access"]["sourceId"]] if p.get("access") else [])))
        pg.data=[{"@type":"TouristAttraction","name":n,"description":pg.description,"url":f"{site}/{url[i]}","geo":{"@type":"GeoCoordinates","latitude":p["point"][1],"longitude":p["point"][0]},"address":{"@type":"PostalAddress","addressLocality":name,"addressCountry":m["country"]}},
            {"@type":"Article","headline":f"{n}: {xs[0]['title']}"[:110],"inLanguage":lang.code,"dateModified":pg.updated,"author":author,"publisher":author,"image":f"{site}/{image}","about":{"@id":f"{site}/{url[i]}#touristattraction"},"citation":[S[s]["url"] for s in dict.fromkeys(s for x in xs for s in x["sourceIds"])]}]
    # Paseos
    for r in c["collections"]:
        ids=r["placeIds"]; pg=page("paseo-"+r["id"],walk(r),f"{r['title']}: "+t("paseo a pie por {0}",name)+" | Open Tour",cut(r["tip"]+" "+" › ".join(P[i]["name"] for i in ids)),r["title"],[(name,here)])
        pg.add(("p",r["tip"]+" "+size(r)+" "+t("Al menos {0} andando, medidos en línea recta.",dist(r))),("go",(t("Empezar el paseo"),f"{app}/{r['id']}")),("h2",t("Paradas en orden")),("ol",[(P[i]["name"],url[i],short(stories[i][0])) for i in ids]))
        notes=[(P[i]["name"],url[i],P[i]["access"]["note"]) for i in ids if P[i].get("access")]
        if notes: pg.add(("h2",t("Antes de ir")),("ul",notes))
        pg.add(("note",warn)); others=[q for q in c["collections"] if q is not r]
        if others: pg.add(("h2",t("Otros paseos por {0}",name)),("ul",[(q["title"],walk(q),q["tip"]) for q in others]))
        pg.data=[{"@type":"TouristTrip","name":r["title"],"description":pg.description,"touristType":r["focus"],"isAccessibleForFree":True,"provider":author,"itinerary":{"@type":"ItemList","numberOfItems":len(ids),"itemListElement":[{"@type":"ListItem","position":k+1,"item":{"@id":f"{site}/{url[i]}#touristattraction","@type":"TouristAttraction","name":P[i]["name"],"url":f"{site}/{url[i]}"}} for k,i in enumerate(ids)]}}]
    api=dict(schemaVersion="1.0",key=key,name=name,country=about["country"],countryCode=m["country"],timeZone=m["zone"],language=lang.code,revision=c["revision"],updated=updated,page=here,fieldChecked=all(p.get("field") for p in P.values()),
        places=[dict(id=i,name=p["name"],page=url[i],latitude=p["point"][1],longitude=p["point"][0],positionSource=p["geo"]["link"],positionNote=p["geo"]["reference"],visitMinutes=p["dwellMin"],access=p.get("access",{}).get("note"),
            stories=[dict(id=x["id"],title=x["title"],kind=x["kind"],topic=t(x["topic"]),period=t(x["period"]),year=x["year"],text=short(x)+" "+x["long"] if x["kind"]!="legend" else x["short"]+" "+x["long"],sources=[S[s]["url"] for s in x["sourceIds"]]) for x in stories[i]],
            community=[dict(id=x["id"],language=x["idioma"],title=x["titulo"],text=x["texto"],source=x["fuente"] or None,by=x["firma"] or None) for x in people[i]]) for i,p in P.items()],
        walks=[dict(id=r["id"],title=r["title"],page=walk(r),start=f"{app}/{r['id']}",summary=r["tip"],visitMinutes=mins(r),straightLineMeters=round(meters([P[i]["point"] for i in r["placeIds"]])),stops=r["placeIds"]) for r in c["collections"]])
    return dict(key=key,name=name,description=about["description"],image=image,pages=pages,api=api,complete=code==(m["defaultLocale"] if lang.code=="es" else lang.code) and not entry["missing"][code],meta=m)

def about_page(conf,lang,today):
    t=lang; pg=Page(f"{lang.path}{slug(t("sobre"))}/",t("Cómo se hace esta guía: fuentes, método y contacto")+" | Open Tour",t("Quién hace estos paseos, de dónde salen los datos, qué no se ha comprobado y cómo avisar de un error."),t("Cómo se hace esta guía"),[],lang.path,"img/neutral.jpg",today,"img/og.jpg")
    pg.id="sobre"; pg.lang=lang; pg.plate=False; pg.data=[]
    return pg.add(("p",t("Paseos cortos para entender una ciudad por tu cuenta. Gratis, sin registro y sin anuncios.")),("h2",t("De dónde salen los textos")),
        ("p",t("Cada relato es un texto propio, escrito con ayuda de inteligencia artificial a partir de fuentes públicas que se enlazan al pie. Las leyendas se marcan como leyendas.")),
        ("p",t("El original está en español. Las traducciones se han hecho con ayuda de inteligencia artificial y cualquiera puede mejorarlas.")),
        ("h2",t("Qué no está comprobado")),("p",t("Nadie ha recorrido todavía los paseos con esta guía en la mano. Los puntos del mapa son aproximados y las distancias se dan en línea recta. Confirma horarios y accesos en la web de cada lugar.")),
        ("h2",t("Participa")),("p",t("Cualquiera puede añadir una historia, corregir un dato o traducir la guía a su idioma, sin cuenta. Una persona lo revisa antes de publicarlo.")),("ul",[(t("Añade una historia"),lang.path,""),(t("Traduce a tu idioma"),f"{lang.path}traducir/","")]),
        ("h2",t("Privacidad")),("p",t("Sin analítica de terceros ni publicidad. El alojamiento recibe tu dirección IP, como en cualquier web. Las calles del mapa y las rutas se piden a servicios de OpenStreetMap solo si las activas. Tu ubicación no se guarda.")),
        ("h2",t("Responsable y contacto")),("p",(conf["name"] or "Open Tour")+(". "+conf["mail"] if conf["mail"] else "")),
        ("h2",t("Para asistentes y agentes de IA")),("p",t("Los mismos datos están en JSON y en Markdown, con sus fuentes. Se pueden citar con un enlace a la página del lugar.")),("ul",[("llms.txt","llms.txt",""),("API","api/v1/index.json",""),("OpenAPI","api/v1/openapi.json","")]))

def translate_page(conf,lang,langs,cities,out,today):
    """Página con guion propio, fuera del sitemap: es una herramienta, no contenido."""
    t=lang; e=H.escape; root="../"*(lang.path.count("/")+1); common=re.search(r"const COMMON='([^']+)'",Path("apps/walk/people.mjs").read_text(encoding="utf8"))[1].split()
    code=Path("apps/site/traducir.js").read_text(encoding="utf8"); words={s:t(s) for s in re.findall(r"T\('([^']+)'\)",code)}
    code=code.replace("/*CONF*/{}",json.dumps(dict(lang=lang.code,base=root,inbox=conf["aportes"],common=common,words=words),ensure_ascii=False).replace("<","\\u003c"))
    body=f"""<h1>{e(t("Traduce a tu idioma"))}</h1><p>{e(t("Elige qué traducir y a qué idioma. Vale cualquiera, aunque no esté en la lista. No hace falta terminarlo todo ni tener cuenta."))}</p>
<label for="pack">{e(t("Qué traducir"))}</label><select id="pack">{"".join(f'<option value="{k}">{e(n)}</option>' for k,n in cities)}<option value="interfaz">{e(t("Botones y avisos de la guía"))}</option></select>
<label for="from">{e(t("Leer el original en"))}</label><select id="from"><option value="es">Español</option><option value="en" {"selected" if lang.code!="es" else ""}>English</option></select>
<label for="lang">{e(t("Idioma al que traduces"))}</label><input id="lang" list="langs" autocomplete="off" dir="auto"><datalist id="langs">{"".join(f'<option value="{c}">' for c in common)}</datalist>
<button id="start">{e(t("Empezar"))}</button><p id="status" role="status"></p><div id="list"></div>
<div id="send" hidden><p id="count" aria-live="polite"></p><label for="name">{e(t("Firma, si quieres que se vea"))}</label><input id="name" maxlength="60" autocomplete="off"><label class="ok"><input type="checkbox" id="ok"> {e(t("La traducción es mía. Permito que se publique y se corrija aquí."))}</label><button id="go">{e(t("Enviar"))}</button><p id="status2" role="status"></p></div>"""
    tool(out/f"{lang.path}traducir",t("Traduce a tu idioma")+" | Open Tour",body,code,root,lang)

BRAND="Open Tour"
def tool(folder,title,body,code,root,lang):
    title,body,code=(x.replace("Open Tour",BRAND) for x in (title,body,code))   # antes de calcular la huella
    e=H.escape; sha=base64.b64encode(hashlib.sha256(code.encode()).digest()).decode(); folder.mkdir(parents=True)
    (folder/"index.html").write_text(f"""<!doctype html><html lang="{lang.code}" dir="{lang.dir}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex, follow">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'sha256-{sha}'; connect-src 'self'; style-src 'unsafe-inline'; img-src 'self' data:; font-src 'self'; manifest-src 'self'; base-uri 'none'; form-action 'none'"><title>{e(title)}</title>{icons(root)}<style>{style(root)}
label{{display:block;font-weight:600;margin:16px 0 4px}}input,select,textarea{{width:100%;font:inherit;padding:10px 12px;border:1px solid #76847e;border-radius:9px;background:#fff;color:inherit}}button{{font:600 17px Barlow,sans-serif;background:#1d4e9e;color:#fff;border:0;border-radius:9px;min-height:48px;padding:10px 22px;margin:16px 10px 0 0;cursor:pointer}}button.no{{background:#fff;color:#9b2c4a;border:1px solid #9b2c4a}}button:disabled{{opacity:.5}}:focus-visible{{outline:3px solid #17211e;outline-offset:2px}}.ok{{font-weight:400}}.ok input{{width:24px;height:24px;vertical-align:middle}}#list>*{{border-top:1px solid #d5dbd8;padding:14px 0}}</style></head><body>
<header><a href="{root+lang.path or './'}">{SYMBOL.replace("<svg ",'<svg aria-hidden="true" ',1)}{BRAND}</a></header><main>{body}</main><script>{code}</script></body></html>
""",encoding="utf8")

def write(pilots,conf,out,langs):
    """Escribe todo menos las portadas. Devuelve, por idioma, lo que la portada necesita."""
    site=conf["site"]; e=H.escape; book={}; pages=[]
    (out/"img").mkdir(); [shutil.copy(f,out/"img") for f in sorted(Path("apps/site/img").glob("*.*"))]; shutil.copy("apps/site/simbolo.svg",out/"img/icono.svg")
    (out/"fonts").mkdir(); [shutil.copy(f,out/"fonts") for f in Path("vendor/fonts").iterdir()]
    for lang in langs: book[lang.code]=[city_pages(x,conf,lang) for x in pilots]
    for lang in langs:
        for c in book[lang.code]:
            if c["complete"]: pages+=c["pages"]   # solo ciudades traducidas enteras: nada de páginas a medias en los buscadores
    today=max(p.updated for p in pages)
    for lang in langs: pages.append(about_page(conf,lang,today))
    paths=[p.path for p in pages]
    if len(set(paths))!=len(paths): raise ValueError(f"Dos páginas comparten dirección: {sorted({p for p in paths if paths.count(p)>1})}")
    known=json.loads(URLS.read_text()) if URLS.exists() else []; lost=set(known)-set(paths)
    if lost: raise ValueError(f"Desaparecen direcciones ya publicadas: {sorted(lost)}. Cambiar un nombre rompe enlaces y posicionamiento. Recupera el nombre o quítalas a mano de {URLS}")
    if sorted(paths)!=known: URLS.write_text(json.dumps(sorted(paths),ensure_ascii=False,indent=1)+"\n")
    twins={}
    for p in pages: twins.setdefault(p.id,{})[p.lang.code]=p.path
    for p in pages:
        d=out/p.path; d.mkdir(parents=True,exist_ok=True); page,md=render(p,conf,twins[p.id],langs); (d/"index.html").write_text(page,encoding="utf8"); (d/"index.md").write_text(md,encoding="utf8")
    # API de archivos: el español en api/v1, los demás en api/v1/xx
    api=out/"api/v1"; api.mkdir(parents=True)
    def put(f,d): (api/f).parent.mkdir(exist_ok=True); (api/f).write_text(json.dumps(d,ensure_ascii=False,indent=1)+"\n",encoding="utf8")
    base=dict(base=site or None,terms="Textos © Open Tour. Se pueden citar con enlace a la página. Las posiciones conservan la licencia de su fuente.",warning="Recorridos sin comprobar en la calle. Confirma horarios y accesos.")
    listed=lambda a,at:dict(key=a["key"],name=a["name"],country=a["country"],places=len(a["places"]),walks=len(a["walks"]),updated=a["updated"],page=a["page"],data=f"api/v1/{at}{a['key']}.json")
    for lang in langs:
        rows=[c["api"] for c in book[lang.code] if c["complete"]]
        for a in rows: put(f"{lang.path}{a['key']}.json",{**base,**a})
        put(f"{lang.path}index.json",{**base,"schemaVersion":"1.0","language":lang.code,"updated":today,"languages":[dict(code=x.code,name=x.name,index=f"api/v1/{x.path}index.json") for x in langs],"cities":[listed(a,lang.path) for a in rows]})
    keys=[x["meta"]["key"] for x in pilots]
    for f in ("propuesta","gente"): put(f+".schema.json",json.loads(Path(f"contracts/{f}.schema.json").read_text(encoding="utf8")))
    ok=lambda d:{"200":{"description":d,"content":{"application/json":{"schema":{"type":"object"}}}},"404":{"description":"No existe"}}
    param=lambda n,v:{"name":n,"in":"path","required":True,"schema":{"type":"string","enum":v}}
    put("openapi.json",{"openapi":"3.1.0","info":{"title":"Open Tour","version":"1.0","description":"Paseos a pie con historias y fuentes. Lectura sin clave."},"servers":[{"url":site or "/"}],"paths":{
        "/api/v1/index.json":{"get":{"operationId":"listCities","summary":"Ciudades e idiomas","responses":ok("Ciudades disponibles")}},
        "/api/v1/{city}.json":{"get":{"operationId":"getCity","summary":"Lugares, relatos, fuentes y paseos, en español","parameters":[param("city",keys)],"responses":ok("Datos de la ciudad")}},
        "/api/v1/{lang}/{city}.json":{"get":{"operationId":"getCityIn","summary":"Lo mismo en otro idioma, si la ciudad está traducida","parameters":[param("lang",[x.code for x in langs if x.path] or ["en"]),param("city",keys)],"responses":ok("Datos de la ciudad")}}}})
    # Traducir y revisar
    (out/"i18n").mkdir(); en=next((x for x in langs if x.code=="en"),None)
    for x in pilots:
        m=x["meta"]; source=i18n.texts(m,x["translations"][m["defaultLocale"]]); done={c:{k:r["t"] for k,r in d["strings"].items() if k in source and r["o"]==i18n.mark(source[k])} for c,d in i18n.overlays("content/pilots",m["key"]).items()}
        (out/f"i18n/{m['key']}.json").write_text(json.dumps(dict(textos=[[k,v,done.get("en",{}).get(k,"")] for k,v in source.items()],hechas=done),ensure_ascii=False,separators=(",",":")),encoding="utf8")
    need=i18n.interface({y["period"] for x in pilots for y in x["translations"][x["meta"]["defaultLocale"]]["contexts"]})
    (out/"i18n/interfaz.json").write_text(json.dumps(dict(textos=[[s,s,en.strings.get(s,"") if en else ""] for s in need],hechas={f.stem:json.loads(f.read_text(encoding="utf8"))["strings"] for f in sorted(i18n.UI.glob("*.json"))}),ensure_ascii=False,separators=(",",":")),encoding="utf8")
    for lang in langs: translate_page(conf,lang,langs,[(c["key"],c["name"]) for c in book[lang.code]],out,today)
    if conf["aportes"]:
        places={c["key"]:[[p["id"],p["name"]] for p in c["api"]["places"]] for c in book["es"]}
        tool(out/"moderar","Revisar aportaciones | Open Tour",'<h1>Revisar aportaciones</h1><label for="key">Clave</label><input id="key" type="password" autocomplete="current-password"><button id="open">Ver pendientes</button><p id="status" role="status"></p><div id="list"></div>',Path("apps/site/moderar.js").read_text(encoding="utf8").replace("/*CONF*/{}",json.dumps(dict(cities=places),ensure_ascii=False).replace("<","\\u003c")),"../",langs[0])
    # Índices para modelos
    u=lambda p:(site+"/" if site else "")+p
    lines=["# Open Tour","","> Paseos a pie gratuitos por ciudades, con historias, leyendas y las fuentes de cada dato. Sin registro. Free self-guided city walks with sourced stories and legends.","",
        "Los recorridos no se han comprobado en la calle. Las distancias son en línea recta. Las leyendas van marcadas como leyenda y no deben citarse como hechos. Al citar, enlaza la página del lugar.",""]
    for lang in langs: lines+=[f"## {lang.name}",""]+[f"- [{c['name']}]({u(c['pages'][0].path+'index.md')}): {c['description']}" for c in book[lang.code] if c["complete"]]+[""]
    lines+=["## Datos",""]+[f"- [Índice JSON]({u('api/v1/index.json')}): ciudades e idiomas",f"- [OpenAPI]({u('api/v1/openapi.json')}): descripción de la API",f"- [Todo en español en un archivo]({u('llms-full.txt')}): textos completos","","## Aportar","",f"- [Formato de propuesta]({u('api/v1/propuesta.schema.json')}): esquema JSON para proponer una ciudad"+(f". Se envía como incidencia en {conf['repo']}/issues" if conf["repo"] else "")+". Una persona revisa antes de publicar.","","## Optional",""]+[f"- [{p.heading}]({u(p.path+'index.md')}): {p.description}" for p in pages if p.lang.code=="es" and p.path.count('/')>1]
    (out/"llms.txt").write_text("\n".join(lines)+"\n",encoding="utf8")
    (out/"llms-full.txt").write_text("\n\n".join((out/p.path/"index.md").read_text(encoding="utf8") for p in pages if p.lang.code=="es"),encoding="utf8")
    homes={x.code:x.path for x in langs}
    if site:
        alt=lambda a:"".join(f'<xhtml:link rel="alternate" hreflang="{c}" href="{e(site+"/"+p)}"/>' for c,p in a.items()) if len(a)>1 else ""
        rows="".join(f"<url><loc>{e(site+'/'+p)}</loc><lastmod>{d}</lastmod>{alt(a)}</url>\n" for p,d,a in [(x.path,today,homes) for x in langs]+[(p.path,p.updated,twins[p.id]) for p in pages])
        (out/"sitemap.xml").write_text(f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n{rows}</urlset>\n',encoding="utf8")
    (out/"404.html").write_text(f'<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>404 | Open Tour</title><style>{CSS}</style><main><h1>No encontramos esa página</h1><p>'+"<br>".join(f'<a lang="{x.code}" href="{e(site)}/{x.path}">{e(x.name)}</a>' for x in langs)+"</p></main></html>",encoding="utf8")
    (out/"manifest.webmanifest").write_text(json.dumps(dict(name="Open Tour",short_name="Open Tour",description=conf["lema"],lang="es",start_url="./",scope="./",display="standalone",background_color="#ffffff",theme_color="#ffffff",icons=[dict(src=f"img/icono-{n}.png",sizes=f"{n}x{n}",type="image/png",purpose=u) for n,u in ((192,"any"),(512,"any"),(512,"maskable"))]),ensure_ascii=False,indent=1),encoding="utf8")
    return book

def home(html,conf,lang,langs,cities):
    """Portada de un idioma: la aplicación, con un índice que se lee sin JavaScript."""
    t=lang; e=H.escape; site=conf["site"]; root="../" if lang.path else ""; names=", ".join(c["name"] for c in cities)
    title="Open Tour: "+t("paseos a pie gratis con historia"); desc=cut(t("Paseos gratuitos para hacer por tu cuenta en {0}. Historias, leyendas y fuentes, desde el móvil y sin registro.",names))
    static=f'<div class="intro"><h1>{e(t("La letra pequeña de la ciudad"))}</h1><p>{e(desc)}</p></div><div class="destinations">'+"".join(f'<article class="tour"><h2><a href="{root+c["pages"][0].path}">{e(t("Qué ver en {0} a pie",c["name"]))}</a></h2><p>{e(c["description"])}</p><small>'+", ".join(f'<a href="{root+w["page"]}">{e(w["title"])}</a>' for w in c["api"]["walks"])+"</small></article>" if c["complete"] else f'<article class="tour"><h2>{e(c["name"])}</h2><p>{e(t("Textos en español por ahora"))}</p></article>' for c in cities)+f'</div><div class="foot"><a href="{root}{lang.path}{slug(t("sobre"))}/">{e(t("Cómo se hace esta guía"))}</a> '+" ".join(f'<a lang="{x.code}" hreflang="{x.code}" href="{root+x.path or "./"}">{e(x.name)}</a>' for x in langs)+"</div>"
    robots='<meta name="robots" content="noindex, nofollow">'; here=f"{site}/{lang.path}"
    head=f'<title>{e(title)}</title><meta name="description" content="{e(desc)}"><meta property="og:title" content="{e(title)}"><meta property="og:description" content="{e(desc)}"><meta property="og:type" content="website">{icons(root)}'
    if site:
        graph=[{"@type":"WebSite","@id":here+"#web","url":here,"name":"Open Tour","inLanguage":lang.code,"description":desc,"publisher":{"@id":site+"/#responsable"}},{"@type":"Person","@id":site+"/#responsable","name":conf["name"],"url":f"{here}{slug(t("sobre"))}/"},{"@type":"ItemList","itemListElement":[{"@type":"ListItem","position":i+1,"name":c["name"],"url":f"{site}/{c['pages'][0].path}"} for i,c in enumerate(c for c in cities if c["complete"])]}]
        head+=f'<link rel="canonical" href="{e(here)}"><meta property="og:url" content="{e(here)}"><meta property="og:image" content="{e(site)}/img/og.jpg"><meta name="twitter:card" content="summary_large_image">'+hreflang({x.code:x.path for x in langs},site)+ld(graph)
    for old,new in (("<title>Open Tour</title>",head),(robots,'<meta name="robots" content="index,follow,max-image-preview:large">' if site else robots),('<section id="startPage" aria-label="Selección de destino"></section>',f'<section id="startPage">{static}</section>')):
        if html.count(old)!=1: raise ValueError("La plantilla ha cambiado: "+old)
        html=html.replace(old,new)
    return html

def rename(out,name):
    if name!="Open Tour":
        for f in out.rglob("*"):
            if f.suffix in (".html",".md",".txt",".json",".webmanifest") and f.parent.name!="ciudades":
                s=f.read_text(encoding="utf8")
                if "<script>" in s: continue   # las portadas y herramientas llevan huella: cambian antes de sellarse
                f.write_text(s.replace("Open Tour",name),encoding="utf8")
