"""Doscientas ciudades: la portada sigue siendo ligera, cada texto se descarga aparte y el buscador encuentra."""
import json, os, shutil, subprocess, sys, tempfile, time
from pathlib import Path
from playwright.sync_api import sync_playwright
sys.path.insert(0,'scripts')
from ciudad import export, integrate
N=200
with tempfile.TemporaryDirectory() as t:
    root=Path(t)/'p';shutil.copytree('.',root,ignore=shutil.ignore_patterns('.git','publico','demo','evidence','__pycache__'));d=export('madrid')
    for i in range(N-4): integrate({**d,'key':f'ciudad-{i}','name':f'Ciudad {i}','art':'neutral','country':'Perú' if i%2 else 'España'},root/'content/pilots')
    start=time.time();r=subprocess.run([sys.executable,'-B','scripts/build.py','--public'],cwd=root,capture_output=True,text=True);assert not r.returncode,r.stderr
    out=root/'publico';size=(out/'index.html').stat().st_size;pages=len(list(out.rglob('index.html')));print(f'{N} ciudades, {pages} páginas, {time.time()-start:.0f} s, portada {size//1000} kB');assert size<700000
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=os.getenv('BROWSER_PATH') or None);p=b.new_page(viewport=dict(width=390,height=800));errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
        def serve(route):
            f=out/route.request.url.split('https://x.example/')[1].split('#')[0];f=f/'index.html' if f.is_dir() else f;route.fulfill(body=f.read_bytes(),content_type='text/html' if f.suffix=='.html' else 'application/json')
        p.route('**/*',serve);p.goto('https://x.example/');assert p.locator('.dest').count()==N
        p.fill('#findCity','peru');assert p.locator('.dest:visible').count()==(N-4)//2;p.fill('#findCity','ciudad 150');assert p.locator('.dest:visible').count()==1;p.fill('#findCity','zzz');assert 'no hay' in p.inner_text('#noCity')
        p.fill('#findCity','ciudad 150');p.locator('.dest:visible').click();p.locator('[data-op=begin]').first.wait_for();assert not errors,errors
print('PASS')
