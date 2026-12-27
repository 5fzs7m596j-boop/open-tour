"""Dibuja las imágenes de apps/site/img: ilustraciones, tarjetas para compartir e iconos.
Hace falta al añadir una ciudad, cambiar una ilustración o cambiar el nombre de la marca."""
import base64, html, json, os, subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright
from pages import settings
packs=json.loads(Path("content/pilots/index.json").read_text())["packages"]; arts=sorted({p["art"] for p in packs}|{"neutral"}); conf=settings()
svgs=json.loads(subprocess.run(["node","--input-type=module","-e","import {postcard} from './apps/walk/cover.mjs';console.log(JSON.stringify(Object.fromEntries("+json.dumps(arts)+".map(a=>[a,postcard(a)]))))"],check=True,capture_output=True,text=True).stdout)
symbol=Path("apps/site/simbolo.svg").read_text(); out=Path("apps/site/img"); out.mkdir(parents=True,exist_ok=True); e=html.escape
font="".join(f"@font-face{{font-family:{n};src:url(data:font/woff2;base64,{base64.b64encode(Path('vendor/fonts/'+f+'.woff2').read_bytes()).decode()})}}" for n,f in (("B","barlow-600"),("C","barlow-condensed-600")))
CSS=font+"""*{margin:0;box-sizing:border-box}body{width:1200px;height:630px;position:relative;overflow:hidden;background:#fff;color:#17211e}.art svg{position:absolute;inset:0 0 auto 0;width:1200px;height:500px}
.plate{position:absolute;left:56px;top:404px;max-width:1080px;background:#1d4e9e;color:#fff;font:120px/1 C;padding:26px 46px 34px;border-radius:20px;box-shadow:inset 0 0 0 7px #1d4e9e,inset 0 0 0 12px #fff}.by{position:absolute;right:56px;bottom:28px;display:flex;align-items:center;gap:16px;font:42px/1 C}.by svg{width:58px}"""
def name(p): return next(d["name"] for d in json.loads(Path(f"content/pilots/{p['key']}/{p['defaultLocale']}/places.json").read_text())["destinations"] if d["id"]==p["key"])
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv("BROWSER_PATH") or None); p=b.new_page(viewport=dict(width=1200,height=630))
    def shot(file,body,css=CSS,w=1200,h=630,**k):
        p.set_viewport_size(dict(width=w,height=h)); p.set_content(f"<style>{css}</style>{body}"); p.evaluate("document.fonts.ready"); p.wait_for_timeout(60); p.screenshot(path=out/file,**k); print(file,(out/file).stat().st_size)
    jpg=dict(type="jpeg",quality=84); by=f'<div class="by">{symbol}{e(conf["nombre"])}</div>'
    for art,svg in svgs.items(): shot(art+".jpg",svg,"*{margin:0}svg{width:1200px;height:630px;display:block}",**jpg)
    for c in packs: shot(f"og-{c['key']}.jpg",f'<div class="art">{svgs[c["art"]]}</div><div class="plate">{e(name(c))}</div>{by}',**jpg)
    shot("og.jpg",f'<div class="art">{svgs["arches"]}</div><div class="plate" style="font-size:84px;top:376px">{e(conf["lema"])}</div>{by}',CSS+".by{bottom:22px}",**jpg)
    for n in (180,192,512): shot(f"icono-{n}.png",symbol.replace(' rx="13"',''),"*{margin:0}svg{width:100vw;height:100vh;display:block}",n,n)
