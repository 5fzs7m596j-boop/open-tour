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
evidence=Path('evidence/v03')
evidence.mkdir(parents=True,exist_ok=True)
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

    def op(name,id=None):
        p.locator('[data-op='+name+']'+('[data-id='+id+']' if id else '')).first.click()
    def click(key):p.locator('#'+key).click()
    def contains(key,s):assert s.casefold() in p.locator(key).inner_text().casefold(), (s,p.locator(key).inner_text())
    def tab(t):p.locator('[data-tab='+t+']').click()
    def shot(stem):
        p.wait_for_timeout(160)
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        p.screenshot(path=evidence/(stem+'.png'))
    for width,height in [(360,780),(400,844),(430,932),(1440,920)]:
        p=new(width,height)
        p.goto(file)
        shot('inicio-'+str(width))
        for city,route in [('segovia','agua'),('salzburgo','miradas')]:
            op('destination',city)
            contains('#startPage','Sin comprobar en la calle')
            assert p.locator('[data-op=begin]').count()==(3 if city=='segovia' else 4)
            if width==400:shot('tours-'+city)
            op('begin',route)
            shot(city+'-'+str(width))
            assert not p.locator('dialog').is_visible()
            assert p.locator('.mapbadge').count()==3
            assert p.locator('.leaflet-tile').count()==0 and p.locator('#credit a').first.is_visible()
            assert p.locator('[data-op=visit]').bounding_box()['height']>=44
            assert p.evaluate("""Array.from(document.querySelectorAll('.mapbadge')).every(e=>{
              const r=e.getBoundingClientRect()
              return e.contains(document.elementFromPoint(r.x+22,r.y+22))
            })"""), (city,width)
            click('home')
        p.close()
    print('B13 two-step start, responsive layout, 24 tappable pins and attribution',flush=True)
    p=new();p.goto(file);op('destination','segovia');op('overview')
    contains('#results','Panorama')
    p.select_option('#topic',label='Leyendas')
    contains('#results','2 piezas')
    op('piece','aguadora');contains('dialog','Tradición oral');click('close')
    tab('walk');op('lens','aguadora');contains('#walk','Leyenda')
    shot('leyenda');op('detail');contains('dialog','Tradición oral')
    assert p.locator('dialog .source a').count()>=2
    p.locator('dialog [data-id=arcos]').click()
    contains('dialog','Historia documentada');click('close')
    op('timeline');contains('dialog','Época romana');click('close')
    contains('#walk','0 de 3');op('visit');contains('#walk','1 de 3')
    op('plan');shot('cuenta')
    contains('dialog','Simulación privada')
    assert not p.locator('dialog input,dialog [data-op=down]').count()
    op('cancel');contains('#walk','1 de 3')
    click('menu');op('save');contains('dialog','Continuar como')
    assert p.evaluate('localStorage.length')==0
    op('cancel');p.locator('dialog[open] #modalTitle',has_text='Opciones').wait_for();click('close');click('guide');op('join');op('show');contains('#guest','Pase');click('close')
    print('B14 free context, history, legend, visits, blocked plan/save and anonymous QR',flush=True)
    op('plan');op('login','demo-a');contains('dialog','Mi plan')
    op('down','azoguejo');op('toggle','azoguejo');click('close')
    contains('#walk','0 de 2');click('menu');op('save');click('close')
    assert p.evaluate('localStorage.length')==1
    click('menu');op('logout');contains('#walk','1 de 3')
    op('plan');op('login','demo-b');contains('dialog','3 paradas')
    click('close');click('menu');op('save');click('close')
    assert p.evaluate('localStorage.length')==2
    click('menu');op('logout');click('menu');op('resume');op('login','demo-a')
    contains('#walk','0 de 2')
    tab('browse');p.fill('#query','Azoguejo');op('toggle','azoguejo')
    tab('walk');contains('#walk','1 de 3')
    click('menu')
    with p.expect_download() as handle:op('download')
    data=json.loads(handle.value.path().read_text())
    assert data['state']['order']==['postigo','mayor','azoguejo'] and 'geo' not in data
    op('erase');op('confirm')
    assert p.evaluate('localStorage.length')==1 and 'demo-b' in p.evaluate('localStorage.key(0)')
    click('menu');op('logout');click('home')
    op('destination','salzburgo');op('custom','plazas')
    op('cancel');p.locator('[data-op=custom][data-id=plazas]').wait_for();op('custom','plazas')
    op('login','demo-a');contains('dialog','2 paradas')
    shot('personalizar');click('close');click('home');click('profileExit')
    print('B15 personal copies, reordering, restored visits, export, erasure and profile isolation',flush=True)
    op('destination','salzburgo');op('begin','plazas');tab('browse')
    p.fill('#query','Mirabell');op('poi','mirabell');op('add')
    contains('dialog','Simulación privada');op('login','demo-b')
    contains('#walk h1','Mirabell');contains('#walk','0 de 3')
    click('base');contains('dialog','dirección web segura');click('close')
    p.close()
    print('B16 return to selected place after account gate and file restriction',flush=True)
    p=new();p.goto(base);op('destination','segovia');op('begin','huellas')
    p.evaluate("""()=>{window.tileCalls=0;L.TileLayer.prototype.createTile=function(coords,done){
      const x=document.createElement('img');window.tileCalls++;setTimeout(()=>done(Error('simulated'),x),1);return x}}""")
    click('base');assert p.evaluate('window.tileCalls')==0
    op('tiles')
    p.locator('#notice',has_text='Sin fondo').wait_for()
    assert p.evaluate('window.tileCalls')>0
    assert p.locator('.mapbadge').count()==2
    shot('sin-calles')
    p.locator('.mapbadge').nth(1).press('Enter')
    contains('#walk h1','Postigo')
    click('listMap');p.locator('dialog [data-id=postigo]').click()
    contains('#walk h1','Postigo')
    p.evaluate("()=>{Object.defineProperty(navigator,'geolocation',{value:null})}");click('loc');contains('#notice','no disponible')
    p.evaluate("document.documentElement.dataset.offline='on'");click('menu');op('offline')
    p.locator('#offlineStatus',has_text='Disponible').wait_for(timeout=11000)
    [p.wait_for_timeout(50) for _ in range(100) if not p.evaluate('!!navigator.serviceWorker.controller')]
    p.context.set_offline(True);p.reload();click('home')
    op('destination','salzburgo');op('begin','miradas')
    contains('#walk','Mirabell');op('visit');contains('#walk','1 de 3')
    assert p.evaluate('localStorage.length')==0
    assert p.evaluate("caches.keys().then(async keys=>(await Promise.all(keys.map(k=>caches.open(k).then(c=>c.keys())))).flat().map(r=>r.url))")==[base+'index.html']
    assert not outside,outside
    assert not errors,errors
    print('B17 simulated tile failure and unavailable GPS, offline city switch, only index.html cached',flush=True)
    print('PASS no uncaught errors or external HTTP(S) requests observed')
    browser.close()
server.shutdown()
