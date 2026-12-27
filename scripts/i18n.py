"""Idiomas. El español es la base y la clave. Un idioma son archivos de datos: content/i18n/xx.json para la interfaz
y content/pilots/CIUDAD/i18n/xx.json para cada ciudad. No hay que tocar código para añadir otro."""
import copy, hashlib, json, re
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]; UI=ROOT/"content/i18n"; READY=.9
RTL={"ar","he","fa","ur","ps","sd","ug","yi","dv","ckb"}
def mark(s): return hashlib.sha256(s.encode()).hexdigest()[:8]
def base(code): return code.split("-")[0]
TOPICS=["Historia","Arquitectura","Cultura","Curiosidades","Leyendas","Vida cotidiana"]

def interface(periods=()):
    """Todas las frases de la interfaz, en el orden en que aparecen."""
    out=[]
    for f in ("apps/walk/entry.mjs","apps/walk/people.mjs","apps/walk/app.mjs","apps/walk/nav.mjs","packages/maps/geo.mjs","packages/core/route.mjs","apps/site/traducir.js"):
        text=(ROOT/f).read_text(encoding="utf8")
        out+=re.findall(r"\b[tT]\('((?:[^'\\]|\\.)+)'",text)
        for one,many in re.findall(r"\btn\([^,]+,'([^']+)','([^']+)'\)",text): out+=[one,many]
        out+=re.findall(r"\bfail\('\w+','([^']+)'\)",text)
        for a,b in re.findall(r"\bpart\('([^']+)','([^']+)'\)",text): out+=[a,b]
    out+=re.findall(r":'([^']+)'",re.search(r"const TURN=\{(.*?)\}",(ROOT/"packages/core/route.mjs").read_text(encoding="utf8"))[1])
    out+=re.findall(r'\bt\("((?:[^"\\]|\\.)+)"',(ROOT/"scripts/pages.py").read_text(encoding="utf8"))
    out+=["Paseo","Explorar","Contexto","Opciones","Mostrar mi posición","Acercar","Alejar","Ver todo el mapa","Cerrar"]+TOPICS+sorted(periods)
    return list(dict.fromkeys(out))

class Lang:
    def __init__(self,code,name,offer="",strings=None,by=""):
        self.code,self.name,self.offer,self.strings,self.by=code,name,offer,strings or {},by
        self.path="" if code=="es" else code+"/"; self.dir="rtl" if base(code) in RTL else "ltr"
    def __call__(self,s,*a):
        s=self.strings.get(s,s)
        return re.sub(r"\{(\d)\}",lambda m:str(a[int(m[1])]),s) if a else s
    def number(self,x): s=f"{x:.1f}"; return s if base(self.code) in ("en","zh","ja","ko","he","th","hi") else s.replace(".",",")
    def date(self,d):
        if self.code!="es": return d
        y,m,dd=d.split("-"); return f"{int(dd)} de {'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split()[int(m)-1]} de {y}"

def slots(s): return sorted(re.findall(r"\{\d\}",s))
def load_all(periods=(),strict=True):
    """Idiomas listos para publicarse. Uno a medias se queda fuera y se avisa."""
    need=interface(periods); found=[Lang("es","Español","Ver en español")]; late=[]
    for f in sorted(UI.glob("*.json")):
        d=json.loads(f.read_text(encoding="utf8")); code=f.stem
        if not re.fullmatch(r"[a-z]{2,3}(-[A-Z][a-z]{3})?(-[A-Z]{2})?",code) or d["code"]!=code: raise ValueError(f"{f}: el nombre del archivo tiene que ser el código del idioma")
        for k,v in d["strings"].items():
            if re.search(r"[<>]",v): raise ValueError(f"{f}: sin HTML. {v[:60]}")
            if k in need and slots(k)!=slots(v): raise ValueError(f"{f}: faltan o sobran huecos en «{v[:60]}»")
        lang=Lang(code,d["name"],d["offer"],d["strings"],d.get("by","")); share=sum(k in lang.strings for k in need)/len(need)
        (found if share>=READY else late).append(lang); lang.share=share
    rank=lambda x:["es","en","fr","de","it","pt"].index(x.code) if x.code in ("es","en","fr","de","it","pt") else 99
    return sorted(found,key=lambda x:(rank(x),x.code)),late

# ---- ciudades
def texts(meta,c):
    """Lo que se traduce de una ciudad, con claves que no dependen del orden."""
    key=meta["key"]; out={"city.name":next(d["name"] for d in c["destinations"] if d["id"]==key),"city.description":meta["description"],"city.country":meta["countryName"]}
    for p in c["places"]:
        out[f"place.{p['id']}.name"]=p["name"]
        if p.get("access"): out[f"place.{p['id']}.access"]=p["access"]["note"]
    for r in c["collections"]:
        for k in ("title","focus","tip"): out[f"walk.{r['id']}.{k}"]=r[k]
    for x in c["contexts"]:
        for k in ("title","short","long"): out[f"story.{x['id']}.{k}"]=x[k]
    return out

def overlays(root,key): return {f.stem:json.loads(f.read_text(encoding="utf8")) for f in sorted((Path(root)/key/"i18n").glob("*.json"))}

def translated(meta,c,code,data):
    """La ciudad en otro idioma. Lo que falta o se quedó viejo sale en español y lleva su idioma marcado."""
    source=texts(meta,c); rows=data["strings"]; out=copy.deepcopy(c); out["locale"]=code; missing=[]
    for k,v in rows.items():
        if re.search(r"<[a-z/!]",v["t"],re.I): raise ValueError(f"{meta['key']} {code} {k}: sin HTML")
    def get(k):
        r=rows.get(k)
        if r and r["o"]==mark(source[k]) and r["t"].strip(): return r["t"]
        missing.append(k); return source[k]
    for d in out["destinations"]:
        if d["id"]==meta["key"]: d["name"]=get("city.name")
    for p in out["places"]:
        p["name"]=get(f"place.{p['id']}.name")
        if p.get("access"): p["access"]["note"]=get(f"place.{p['id']}.access")
    for r in out["collections"]:
        for k in ("title","focus","tip"): r[k]=get(f"walk.{r['id']}.{k}")
    for x in out["contexts"]:
        n=len(missing); new={k:get(f"story.{x['id']}.{k}") for k in ("title","short","long")}
        if len(missing)==n: x.update(new); x["locale"]=code   # una historia va entera en un idioma, nunca a trozos
    brief=dict(description=get("city.description"),country=get("city.country"))
    return out,brief,sorted(set(missing))
