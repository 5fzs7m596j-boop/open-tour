"""Trae al repositorio lo que ha enviado la gente y ya está aceptado. Así entra en las páginas que leen los buscadores.
  OT_MODERAR=clave python3 scripts/aportaciones.py traer https://tu-dominio
  python3 scripts/aportaciones.py integrar traduccion-segovia-pl.json      un archivo descargado desde «Traduce a tu idioma»
Las historias van a gente.json, en su idioma. Las traducciones, al archivo de su idioma. Después: build, verify y commit."""
import json, os, re, sys, urllib.request
from pathlib import Path
import i18n
from check import load, validate, ROOT
PILOTS=ROOT/"content/pilots"
def save(f,d): f.parent.mkdir(exist_ok=True); f.write_text(json.dumps(d,ensure_ascii=False,indent=1)+"\n",encoding="utf8")
def source(key,root=PILOTS):
    meta=next((p for p in load(root/"index.json")["packages"] if p["key"]==key),None)
    if not meta: raise ValueError(f"No existe la ciudad {key}")
    c={}
    for n in ("places","editorial","routes"): c.update(load(root/key/meta["defaultLocale"]/(n+".json")))
    return i18n.texts(meta,c)
def translation(d,root=PILOTS,ui=None):
    ui=ui or i18n.UI; code=d["idioma"]; code=i18n.base(code) if (ui/f"{i18n.base(code)}.json").exists() else code
    if not re.fullmatch(r"[a-z]{2,3}(-[A-Z][a-z]{3})?(-[A-Z]{2})?",code): raise ValueError("Idioma no válido")
    if i18n.base(code)=="es": raise ValueError("El español es la base. Corrígelo con scripts/ciudad.py")
    if any(re.search(r"[<>]",v) for v in d["textos"].values()): raise ValueError("Sin HTML en los textos")
    if d["ciudad"]=="interfaz":
        f=ui/f"{code}.json"; old=load(f) if f.exists() else dict(code=code,name=d.get("idiomaEscrito") or code,offer=d.get("idiomaEscrito") or code,by="",strings={}); need=set(i18n.interface())|set(d["textos"])
        good={k:v for k,v in d["textos"].items() if k in need and i18n.slots(k)==i18n.slots(v)}; old["strings"].update(good)
    else:
        s=source(d["ciudad"],root); f=root/d["ciudad"]/"i18n"/f"{code}.json"; old=load(f) if f.exists() else dict(locale=code,by="",strings={})
        good={k:v for k,v in d["textos"].items() if k in s and len(v)<=(200 if k.endswith("access") else 2500)}; old["strings"].update({k:dict(t=v,o=i18n.mark(s[k])) for k,v in good.items()})
    names=[x for x in old.get("by","").split(", ") if x]
    if d.get("firma") and d["firma"] not in names: old["by"]=", ".join(names+[d["firma"]])
    save(f,old); return len(good),len(d["textos"])-len(good),f
def stories(key,rows,root=PILOTS):
    f=root/key/"gente.json"; old=load(f) if f.exists() else []; ids={x["id"] for x in rows}; new=[{k:x[k] for k in ("id","fecha","lugar","idioma","titulo","texto","fuente","firma")} for x in rows]+[x for x in old if x["id"] not in ids]
    validate("gente",new); save(f,new); return len(new)-len(old)
def call(site,secret,path="",data=None):
    r=urllib.request.Request(site.rstrip("/")+"/api/moderar"+path,data=json.dumps(data).encode() if data else None,headers={"Authorization":"Bearer "+secret,"Content-Type":"application/json","User-Agent":"open-tour"})
    with urllib.request.urlopen(r,timeout=30) as f: return json.load(f)
if __name__=="__main__":
    if len(sys.argv)!=3 or sys.argv[1] not in ("traer","integrar"): sys.exit(__doc__)
    if sys.argv[1]=="integrar": n,bad,f=translation(load(sys.argv[2])); print(f"{n} textos en {f.relative_to(ROOT)}. Descartados: {bad}"); sys.exit()
    site,secret=sys.argv[2],os.environ.get("OT_MODERAR","")
    if not site.startswith("https://") or len(secret)<16: sys.exit("Hace falta una dirección https y OT_MODERAR")
    for d in call(site,secret)["traducciones"]:
        try: n,bad,f=translation(d); print(f"{d['id']}: {n} textos en {f.relative_to(ROOT)}. Descartados: {bad}"); call(site,secret,data=dict(id=d["id"],accion="traida"))
        except ValueError as x: print("SALTADA",d["id"],x)
    for p in load(PILOTS/"index.json")["packages"]:
        rows=call(site,secret,"?ciudad="+p["key"])["publicadas"]
        if rows: print(p["key"],stories(p["key"],rows),"historias nuevas")
