"""End-to-end checks for the delivered entry points, with no third-party requests."""
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from pathlib import Path
import json, os, math
from playwright.sync_api import sync_playwright

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args):
        pass
root=Path('demo').resolve()
evidence=Path('evidence')
evidence.mkdir(exist_ok=True)
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root)))
Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}/'
file=(root/'index.html').as_uri()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('BROWSER_PATH') or None)
    print('Chromium',browser.version,flush=True)
    errors=[]
    outside=[]
    def new(w=400,h=844):
        page=browser.new_page(viewport={'width':w,'height':h},is_mobile=w<800,has_touch=w<800)
        page.set_default_timeout(3500)
        page.on('pageerror',lambda exc:errors.append(str(exc)))
        page.on('request',lambda r: outside.append(r.url) if r.url.startswith('http') and not r.url.startswith(base) else None)
        page.route('https://**/*',lambda route:route.abort())
        return page
    def launch_demo(p,key='bruma'):
        # Since 0.4 a reload keeps the walk open, so return home first.
        if not p.evaluate("document.body.classList.contains('landing')"):p.locator('#home').click()
        p.locator('#startPage summary').click()
        p.locator('[data-op=destination][data-id='+key+']').click()
        p.locator('[data-op=begin]').first.click()
    def restore_demo():
        launch_demo(p)
        p.locator('#menu').click();op('resume');op('login')
    for width,height in [(1440,920),(360,780),(400,844),(430,932)]:
        p=new(width,height)
        p.goto(file);launch_demo(p)
        p.wait_for_timeout(350)
        p.screenshot(path=evidence/f'bruma-{width}.png')
        assert not errors, errors
        assert p.locator('.mapbadge').count()==3
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert p.locator('[data-op=visit]').bounding_box()['height']>=44
        assert p.locator('.leaflet-image-layer').evaluate('e=>e.complete && e.naturalWidth>0')
        p.close()
    print("B04 file:// layouts and local artwork",flush=True)
    p=new()
    p.goto(file);launch_demo(p)
    def op(name,extra=''):
        p.locator('[data-op="'+name+'"]'+extra).first.click()
    def close():
        p.locator('#close').click()
    def tab(mode):
        p.locator('[data-tab="'+mode+'"]').click()
    def title():
        return p.locator('#walk h1').inner_text()
    p.locator('.mapbadge[title="Reloj de arena"]').click()
    assert title()=='Reloj de arena'
    op('detail')
    assert 'torre' in p.locator('dialog').inner_text()
    p.keyboard.press('Escape')
    op('visit')
    assert title()=='Jardín azul'
    op('undo')
    assert '0 de 3' in p.locator('#walk').inner_text()
    op('timeline')
    p.locator('dialog [data-op=select]').first.click()
    assert title()=='Arco de papel'
    print('B01 selection, story, timeline, undo',flush=True)
    op('visit');op('plan');op('login')
    op('down','[data-id="reloj"]')
    op('toggle','[data-id="arco"]')
    op('browse')
    p.locator('#query').fill('arco')
    op('toggle','[data-id="arco"]')
    tab('walk')
    assert '1 de 3' in p.locator('#walk').inner_text()
    op('skip');op('visit')
    assert 'Paseo terminado' in p.locator('#walk').inner_text()
    op('reset')
    op('presets');op('choose','[data-id="oficios"]')
    assert '0 de 4' in p.locator('#walk').inner_text()
    print('B02 edit, completion, preset switching',flush=True)
    p.close()
    p=new()
    p.goto(base);launch_demo(p)
    assert p.evaluate('localStorage.length')==0
    p.locator('#menu').click();op('save');op('login');close();op('visit');p.reload();restore_demo()
    assert '1 de 3' in p.locator('#walk').inner_text()
    p.evaluate("localStorage.setItem(localStorage.key(0),'{')")
    p.evaluate('sessionStorage.clear()');p.goto('about:blank');p.goto(base);restore_demo();assert 'memoria' in p.locator('#notice').inner_text()
    p.evaluate("()=>{ Storage.prototype.setItem=()=>{throw Error('quota')} }")
    p.locator('#menu').click();op('save')
    assert 'Sin acceso' in p.locator('dialog').inner_text()
    close();op('visit')
    assert title()=='Reloj de arena'
    print('B03 HTTP storage opt-in, corruption and quota',flush=True)
    p.close()
    p=new()
    p.add_init_script("Object.defineProperty(window,'L',{get:()=>undefined,set:()=>{}})")
    p.goto(file);launch_demo(p);p.locator('.fallback [data-id=reloj]').click()
    op('visit');assert title()=='Jardín azul'
    print('B05 library unavailable, no remote tiles',flush=True)
    p.close()
    p=new()
    p.add_init_script("""window.calls=0;Object.defineProperty(navigator,'geolocation',{value:{
      getCurrentPosition(ok,no){calls++;window.ok=ok;window.no=no}
    }})""")
    p.goto(base);launch_demo(p)
    assert p.evaluate('calls')==0
    assert not p.locator('#loc').is_visible(),'un plano ficticio no tiene posición real'
    assert p.evaluate('localStorage.length')==0
    print('B06 no location on a fictional plan',flush=True)
    p.evaluate("document.documentElement.dataset.offline='on'");p.locator('#menu').click();op('offline')
    p.locator('#offlineStatus',has_text='Disponible').wait_for(timeout=11000)
    p.wait_for_timeout(350);assert p.evaluate('!!navigator.serviceWorker.controller')
    p.context.set_offline(True);p.reload();launch_demo(p)
    assert title()=='Arco de papel'
    op('presets');op('choose','[data-id="oficios"]')
    assert title()=='Lonja de las telas'
    p.evaluate("document.documentElement.dataset.offline='on'");p.locator('#menu').click()
    assert 'Leaflet' in p.locator('dialog').inner_text()
    p.context.set_offline(False);op('uninstall')
    p.locator('#offlineStatus',has_text='retirada').wait_for()
    close()
    print('B07 service worker offline reload and removal',flush=True)
    p.close()
    p=new()
    p.goto(base);launch_demo(p)
    elapsed=p.evaluate("performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd")
    samples=p.evaluate("""async()=>{let a=[];for(let i=0;i<30;i++){
    let t=performance.now();document.querySelector('[data-op=select]').click()
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));a.push(performance.now()-t)}
    return a.sort((a,b)=>a-b)}""")
    print('B08 localhost DOMContentLoaded %.1f ms, selection double-rAF n=30 p95 %.1f ms'%(elapsed,samples[28]),flush=True)
    p.locator('#guide').click();op('join')
    assert p.locator('#guest svg').count()==0
    op('show');op('repeat')
    assert 'Pase 2' in p.locator('#guest').inner_text()
    p.screenshot(path=evidence/'guia.png')
    op('hide');assert not p.locator('#guest svg').count()
    op('show');op('advance');assert not p.locator('#guest svg').count()
    op('end');assert 'cerrada' in p.locator('dialog').inner_text()
    close()
    print('B09 simulated guide and guest',flush=True)
    tab('browse')
    assert p.locator('.mapbadge').count()==6
    p.wait_for_timeout(300);p.screenshot(path=evidence/'explorar.png')
    p.locator('#topic').select_option(label='Leyendas')
    assert p.locator('.mapbadge').count()==2
    p.locator('#query').fill('sin coincidencias')
    assert 'No hay' in p.locator('#results').inner_text()
    op('clear');op('toggle','[data-id=muelle]');op('login')
    tab('context');p.locator('#period').select_option(label='Siglo XVIII')
    p.screenshot(path=evidence/'contexto.png')
    op('piece','[data-id=papel]');op('poi','[data-id=lonja]');op('add')
    assert title()=='Lonja de las telas'
    assert '0 de 5' in p.locator('#walk').inner_text()
    p.evaluate("document.documentElement.dataset.offline='on'");p.locator('#menu').click()
    p.evaluate("()=>{navigator.serviceWorker.register=async()=>{throw Error('offline')}}")
    op('offline');assert 'No se pudo' in p.locator('#offlineStatus').inner_text()
    close()
    p.locator('#menu').click();op('save');close();p.reload();restore_demo()
    assert title()=='Lonja de las telas'
    p.locator('#menu').click();op('erase');op('confirm')
    assert title()=='Arco de papel' and p.evaluate('localStorage.length')==0
    print('B11 offline failure, saved custom plan and erasure',flush=True)
    print('B10 discovery filters, context, related POI, add to plan',flush=True)
    p.locator('#menu').click();op('logout');op('visit');p.locator('#city').click();launch_demo(p,'tinta')
    assert title()=='Arco dos ventos'
    assert '0 de 3' in p.locator('#walk').inner_text()
    p.locator('#city').click();launch_demo(p,'sora')
    assert title()=='紙の門'
    op('visit');assert title()=='星の時計'
    tab('context')
    assert '19世紀' in p.locator('#results').inner_text()
    p.locator('#city').click();launch_demo(p,'bruma')
    assert '1 de 3' in p.locator('#walk').inner_text()
    print('B12 three destination packages, unicode, different locales, isolated progress',flush=True)
    assert not errors, errors
    assert not outside,outside
    print('PASS no uncaught errors or external HTTP(S) requests observed')
    browser.close()
server.shutdown()
