"""Crear y corregir ciudades desde un solo archivo JSON. Lo usan personas y agentes.
  python3 scripts/ciudad.py exportar madrid > propuesta.json   parte de una ciudad que ya existe
  python3 scripts/ciudad.py validar propuesta.json             comprueba sin escribir nada
  python3 scripts/ciudad.py integrar propuesta.json            la escribe en content/pilots y sube la revisión
Los avisos no bloquean. Los errores, sí. Integrar no publica: eso ocurre al aprobar el cambio en GitHub."""
import json, math, re, sys, uuid
from datetime import date
from pathlib import Path
from zoneinfo import ZoneInfo
from check import load, validate, ROOT
PILOTS=ROOT/"content/pilots"
BANNED=("—","sin embargo","no obstante","cabe destacar","es importante señalar","en definitiva","un mundo cada vez")

def review(d):
    """Devuelve errores y avisos."""
    bad,warn=[],[]
    try: validate("propuesta",d)
    except Exception as x: return [f"Formato: {'.'.join(map(str,getattr(x,'absolute_path',[])))} {getattr(x,'message',x)}"],warn
    ids=lambda k:[x["id"] for x in d[k]]
    for k in ("sources","places","stories","walks"):
        dup={i for i in ids(k) if ids(k).count(i)>1}
        if dup: bad.append(f"{k}: identificadores repetidos {sorted(dup)}")
    S,P,T=set(ids("sources")),{p["id"]:p for p in d["places"]},{x["id"]:x for x in d["stories"]}
    try: ZoneInfo(d["timeZone"])
    except Exception: bad.append("timeZone no existe")
    for p in P.values():
        n=[x for x in T.values() if p["id"] in x["placeIds"]]
        if p["mainStory"] not in T or p["id"] not in T[p["mainStory"]]["placeIds"]: bad.append(f"{p['id']}: mainStory no apunta a un relato suyo")
        if len(n)<2: bad.append(f"{p['id']}: necesita al menos dos relatos con miradas distintas")
        if p.get("access") and p["access"]["sourceId"] not in S: bad.append(f"{p['id']}: el aviso de acceso cita una fuente que no está")
        if "Posición propia" in p["position"]["license"]: warn.append(f"{p['id']}: posición sin cotejar con una fuente")
    c=[sum(p[k] for p in P.values())/len(P) for k in ("latitude","longitude")]
    for p in P.values():
        if math.hypot(p["latitude"]-c[0],(p["longitude"]-c[1])*math.cos(math.radians(c[0])))*111>25: bad.append(f"{p['id']}: está a más de 25 km del resto. ¿Latitud y longitud cambiadas?")
    for x in T.values():
        if set(x["sourceIds"])-S: bad.append(f"{x['id']}: cita fuentes que no están {sorted(set(x['sourceIds'])-S)}")
        if set(x["placeIds"])-P.keys(): bad.append(f"{x['id']}: menciona lugares que no están")
        if x["period"] not in d["periodOrder"]: bad.append(f"{x['id']}: el periodo «{x['period']}» falta en periodOrder")
        if (x["kind"]=="legend")!=(x["topic"]=="Leyendas"): bad.append(f"{x['id']}: una leyenda lleva kind legend y topic Leyendas, las dos cosas")
        if x["kind"]=="legend" and not re.search(r"leyenda|tradición|dice|cuenta",(x["short"]+x["long"]).lower()): bad.append(f"{x['id']}: el texto tiene que decir que es una leyenda, por ejemplo empezando por LEYENDA.")
        text=(x["title"]+" "+x["short"]+" "+x["long"]).lower()
        if "—" in text: bad.append(f"{x['id']}: lleva una raya. Usa coma, punto o dos puntos")
        warn+= [f"{x['id']}: evita «{b}»" for b in BANNED[1:] if b in text]
        if re.search(r"<[a-z/]|https?://",text): bad.append(f"{x['id']}: sin HTML ni enlaces en el texto. Las fuentes van en sources")
    if not any(not x["placeIds"] for x in T.values()): bad.append("Falta un relato general de la ciudad, con placeIds vacío")
    for w in d["walks"]:
        if set(w["stops"])-P.keys(): bad.append(f"{w['id']}: para en lugares que no están")
        if len(set(w["stops"]))!=len(w["stops"]): bad.append(f"{w['id']}: repite parada")
    unused=S-{s for x in T.values() for s in x["sourceIds"]}-{p["access"]["sourceId"] for p in P.values() if p.get("access")}
    if unused: warn.append(f"Fuentes sin usar: {sorted(unused)}")
    hosts={s["url"].split("/")[2] for s in d["sources"]}
    if len(hosts)==1: warn.append("Todas las fuentes son de la misma web. Contrasta los datos fuertes con otra")
    today=date.today().isoformat()
    if any(s["date"]>today for s in d["sources"]): bad.append("Hay fuentes con fecha futura")
    return bad,warn

def integrate(d,root=PILOTS):
    key=d["key"]; today=date.today().isoformat(); path=root/key/"es-ES"; index=json.loads((root/"index.json").read_text(encoding="utf8")); old=next((p for p in index["packages"] if p["key"]==key),None)
    was={n:load(path/(n+".json")) for n in ("places","editorial")} if old else None
    before={x["id"]:x for x in was["editorial"]["contexts"]} if was else {}; places={p["id"]:p for p in was["places"]["places"]} if was else {}
    P=[]
    for i,p in enumerate(d["places"]):
        row=dict(id=p["id"],name=p["name"],dwellMin=p["visitMinutes"],primaryContextId=p["mainStory"],diagram=places.get(p["id"],{}).get("diagram",[60+i%8*110,110+i%3*200]),point=[p["longitude"],p["latitude"]],geo=dict(**p["position"],raw=f"{p['latitude']} {p['longitude']}",checked=today),destinationIds=[key])
        if p.get("access"): row["access"]=dict(**p["access"],checked=today)
        prev=places.get(p["id"])
        if prev:
            if prev.get("geo") and {k:v for k,v in prev["geo"].items() if k not in("checked","raw")}==p["position"] and prev["point"]==row["point"]: row["geo"]=prev["geo"]; row.update({"field":prev["field"]} if prev.get("field") else {})
            if prev.get("access") and {k:v for k,v in prev["access"].items() if k!="checked"}==p.get("access"): row["access"]=prev["access"]
        P.append(row)
    C=[]
    for x in d["stories"]:
        row=dict(id=x["id"],title=x["title"],topic=x["topic"],period=x["period"],year=x["year"],kind=x["kind"],short=x["short"],long=x["long"],sourceIds=x["sourceIds"],placeIds=x["placeIds"],
          collectionIds=[w["id"] for w in d["walks"] if not x["placeIds"] or set(x["placeIds"])&set(w["stops"])],destinationIds=[key],locale="es-ES",status="draft",updatedOn=today,verifiedOn=today,license="Texto original privado · difusión pendiente")
        prev=before.get(x["id"])
        if prev and all(prev[k]==row[k] for k in ("title","topic","period","year","kind","short","long","sourceIds","placeIds")): row.update({k:prev[k] for k in ("status","updatedOn","verifiedOn","license","review") if k in prev})
        C.append(row)
    lat=[p["latitude"] for p in d["places"]]; lon=[p["longitude"] for p in d["places"]]
    meta=dict(key=key,namespace=old["namespace"] if old else str(uuid.uuid4()),country=d["countryCode"],countryName=d["country"],zone=d["timeZone"],bbox=[round(min(lon)-.06,3),round(min(lat)-.06,3),round(max(lon)+.06,3),round(max(lat)+.06,3)],art=d["art"],description=d["description"],defaultLocale="es-ES",locales=["es-ES"],labels=[key,d["country"],d["timeZone"],d["art"]],fictional=False,periodOrder=d["periodOrder"])
    legs=(load(path/"routes.json").get("legs") or []) if old else []; legs=[l for l in legs if {l["from"],l["to"]}<={p["id"] for p in P}]
    path.mkdir(parents=True,exist_ok=True); put=lambda f,v:f.write_text(json.dumps(v,ensure_ascii=False,indent=2)+"\n",encoding="utf8")
    revision=was["places"]["revision"]+1 if was else 1
    put(path/"places.json",dict(schemaVersion="2.0",locale="es-ES",revision=revision,destinations=[dict(id="country",name=d["country"],type="country",parentId=None),dict(id="region",name=d["region"],type="region",parentId="country"),dict(id=key,name=d["name"],type="city",parentId="region")],places=P))
    put(path/"editorial.json",dict(contexts=C,sources=d["sources"]))
    put(path/"routes.json",dict(collections=[dict(id=w["id"],title=w["title"],focus=w["focus"],tip=w["summary"],placeIds=w["stops"],destinationIds=[key]) for w in d["walks"]],**({"legs":legs} if legs else {})))
    index["packages"]=[meta if p["key"]==key else p for p in index["packages"]] if old else index["packages"]+[meta]
    put(root/"index.json",index); return revision

def export(key,root=PILOTS):
    m=next(p for p in load(root/"index.json")["packages"] if p["key"]==key); path=root/key/"es-ES"; a,b,r=(load(path/(n+".json")) for n in ("places","editorial","routes")); name={x["id"]:x["name"] for x in a["destinations"]}
    return dict(key=key,name=name[key],region=name["region"],country=m["countryName"],countryCode=m["country"],timeZone=m["zone"],description=m["description"],art=m["art"],author="Open Tour",periodOrder=m["periodOrder"],sources=b["sources"],
      places=[dict(id=p["id"],name=p["name"],latitude=p["point"][1],longitude=p["point"][0],visitMinutes=p["dwellMin"],mainStory=p["primaryContextId"],position={k:p["geo"][k] for k in ("link","credit","license","reference")},**({"access":{k:p["access"][k] for k in ("note","sourceId")}} if p.get("access") else {})) for p in a["places"]],
      stories=[{k:x.get(k) for k in ("id","title","topic","period","year","kind","short","long","sourceIds","placeIds")} for x in b["contexts"]],
      walks=[dict(id=c["id"],title=c["title"],focus=c["focus"],summary=c["tip"],stops=c["placeIds"]) for c in r["collections"]])

if __name__=="__main__":
    if len(sys.argv)!=3 or sys.argv[1] not in ("exportar","validar","integrar"): sys.exit(__doc__)
    order,arg=sys.argv[1:]
    if order=="exportar": print(json.dumps(export(arg),ensure_ascii=False,indent=1)); sys.exit()
    try: d=json.loads(sys.stdin.read()) if arg=="-" else load(arg)
    except ValueError as x: sys.exit(f"ERROR  El JSON no se puede leer: {x}")
    bad,warn=review(d)
    for x in bad: print("ERROR ",x)
    for x in warn: print("AVISO ",x)
    if bad: sys.exit(1)
    print("Propuesta válida." if order=="validar" else f"Integrada {d['key']}, revisión {integrate(d)}. Ejecuta scripts/build.py y scripts/verify.py")
