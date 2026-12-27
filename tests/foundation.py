"""Technical foundations in a real browser: corrections reach installed copies, legs, script policy."""
import hashlib, os, shutil, tempfile
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from pathlib import Path
from playwright.sync_api import sync_playwright
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
tmp=tempfile.TemporaryDirectory();root=Path(tmp.name)/'demo';shutil.copytree('demo',root)
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root)));Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}/'
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('BROWSER_PATH') or None);errors=[]
    x=b.new_context(viewport={'width':400,'height':844});p=x.new_page();p.set_default_timeout(9000);p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(base+'#/segovia/agua/azoguejo');p.click('[data-op=visit]');p.evaluate("document.documentElement.dataset.offline='on'");p.click('#menu');p.click('[data-op=offline]')
    p.locator('#offlineStatus',has_text='Disponible').wait_for();[p.wait_for_timeout(50) for _ in range(100) if not p.evaluate('!!navigator.serviceWorker.controller')]
    p.reload();assert not p.locator('#update').is_visible()
    old=(root/'index.html').read_bytes();new=old.replace(b'<title>Open Tour',b'<title>Corregido Open Tour',1);assert old!=new
    (root/'index.html').write_bytes(new);sw=(root/'ot-sw.js').read_text();(root/'ot-sw.js').write_text(sw.replace(hashlib.sha256(old).hexdigest(),hashlib.sha256(new).hexdigest()))
    other=x.new_page();other.goto(base)
    p.reload();p.locator('#update').wait_for(state='visible');Path('evidence/v05').mkdir(parents=True,exist_ok=True);p.screenshot(path='evidence/v05/edicion-nueva-400.png')
    assert '<title>Corregido' not in p.evaluate("fetch('index.html').then(r=>r.text())")
    with p.expect_navigation(): p.click('#updateNow')
    p.locator('#walk h1').wait_for();assert '<title>Corregido' in p.evaluate("fetch('index.html').then(r=>r.text())")
    assert 'Postigo' in p.inner_text('#walk h1') and '1 de 3' in p.inner_text('#walk') and not p.locator('#update').is_visible()
    assert p.evaluate('caches.keys().then(k=>k.length)')==1
    x.set_offline(True);p.reload();assert '<title>Corregido' in p.evaluate("fetch('index.html').then(r=>r.text())");x.close()
    print('B28 an installed copy is told about a correction, switches when asked and keeps the walk',flush=True)
    p=b.new_page(viewport={'width':400,'height':844});p.on('pageerror',lambda e:errors.append(str(e)));p.goto(Path('demo/index.html').resolve().as_uri()+'#/bruma/puertas/arco')
    leg=p.locator('#walk .leg');assert '4 min a pie, 12 escalones' in leg.inner_text();leg.locator('summary').click();assert 'rampa del mercado' in leg.inner_text();p.screenshot(path='evidence/v05/tramo-400.png')
    p.locator('#walk .next').click();assert not p.locator('#walk .leg').count()
    p.goto(Path('demo/index.html').resolve().as_uri()+'#/segovia/agua/azoguejo');p.reload();assert not p.locator('#walk .leg').count();p.close()
    print('B29 walking notes show only for the checked direction',flush=True)
    p=b.new_page();blocked=[];p.on('console',lambda m:blocked.append(m.text) if 'Content Security Policy' in m.text else None)
    for f in ('demo/index.html','field/index.html'):
        p.goto(Path(f).resolve().as_uri())
        p.evaluate("()=>{const s=document.createElement('script');s.textContent='window.HACK=1';document.body.append(s);document.body.insertAdjacentHTML('beforeend','<img src=x onerror=\"window.HACK=1\">')}");p.wait_for_timeout(200)
        assert p.evaluate('window.HACK')is None
    assert len(blocked)>=2;print('B30 scripts that were not in the build are blocked',flush=True)
    assert not errors,errors
print('PASS')
