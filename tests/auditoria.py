"""Regresiones de la auditoría independiente de 0.6. Cada caso fallaba antes de su corrección. Sin red externa."""
import json, os, tempfile, time, traceback
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys; sys.path.insert(0,'scripts')
from check import validate
html=Path('demo/index.html').read_bytes();worker=Path('demo/ot-sw.js').read_text();HOST='https://paseo.example/'
pilots=json.loads(Path('content/pilots/index.json').read_text())['packages']
def revision(city):return json.loads(Path(f'content/pilots/{city}/es-ES/places.json').read_text())['revision']
def key(city,route,back=0,who='demo-a'):
    return f"ot31:{who}:ot2:{next(m['namespace'] for m in pilots if m['key']==city)}:{route}:es-ES:{revision(city)-back}"
def row(order,days,visited=()):
    return json.dumps(dict(state=dict(order=order,selected=order[0],visited=list(visited),skipped=[]),expires=int((time.time()+days*86400)*1000)))
Path('evidence/auditoria').mkdir(parents=True,exist_ok=True)
failed=[];errors=[];outside=[]
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('BROWSER_PATH') or None)
    def new():
        x=b.new_context(viewport={'width':360,'height':740},locale='es-ES')
        def serve(r):
            u=r.request.url
            if u.startswith(HOST):return r.fulfill(body=html,content_type='text/html') if u.split('#')[0]==HOST else r.fulfill(status=404)
            if not u.startswith('https://tile.openstreetmap.org/'):outside.append(u)
            r.abort()
        x.route('**/*',serve);p=x.new_page();p.set_default_timeout(3000);p.on('pageerror',lambda e:errors.append(str(e)));return p
    def op(p,name,id=None):p.locator(f'[data-op={name}]'+(f'[data-id={id}]' if id else '')).locator('visible=true').first.click()
    focus=lambda p:p.evaluate("(e=>e.tagName+' '+(e.title||e.innerText).slice(0,40))(document.activeElement)")

    def older_copy():
        "B34 con el perfil ya abierto, la copia anterior de otra ciudad también se ofrece"
        p=new();p.goto(HOST);p.evaluate('([k,v])=>localStorage.setItem(k,v)',[key('salzburgo','plazas',1),OLD])
        op(p,'destination','segovia');op(p,'custom','agua');op(p,'login','demo-a');p.click('#close');p.click('#home')
        op(p,'destination','salzburgo');op(p,'custom','plazas')
        assert 'edición anterior' in p.inner_text('dialog'),p.inner_text('dialog')[:80]
        op(p,'adopt');assert '1 de 1' in p.inner_text('#walk')
    def erased():
        "B35 borrar el plan borra también sus ediciones anteriores, y lo caducado desaparece al abrir"
        p=new();p.goto(HOST);p.evaluate('rows=>rows.forEach(([k,v])=>localStorage.setItem(k,v))',
          [[key('segovia','agua',1),row(['mayor'],1)],[key('segovia','huellas'),row(['postigo'],-1)],[key('segovia','agua',0,'demo-b'),row(['mayor'],1)]])
        p.reload();assert not p.evaluate('k=>localStorage.getItem(k)',key('segovia','huellas')),'caducado'
        op(p,'destination','segovia');op(p,'custom','huellas');op(p,'login','demo-a');assert 'caducó' in p.inner_text('#notice');p.click('#close')
        p.click('#home');op(p,'destination','segovia');op(p,'begin','agua');p.click('#menu');op(p,'save');op(p,'cancel')
        p.click('#menu');op(p,'erase');op(p,'confirm')
        assert p.evaluate('Object.keys(localStorage)')==[key('segovia','agua',0,'demo-b')],p.evaluate('Object.keys(localStorage)')
    def keyboard():
        "B36 al cambiar de pantalla o pulsar un punto del mapa, el foco no se pierde"
        p=new();p.goto(HOST);assert focus(p).startswith('BODY')
        def enter(sel):p.locator(sel).first.focus();p.keyboard.press('Enter')
        enter('[data-op=destination][data-id=segovia]');assert focus(p)=='H1 Segovia',focus(p)
        enter('[data-op=begin][data-id=agua]');assert focus(p)=='H1 Plaza del Azoguejo',focus(p)
        enter('.mapbadge[title="Plaza Mayor"]');assert 'Plaza Mayor' in p.inner_text('#walk h1') and focus(p)=='DIV Plaza Mayor',focus(p)
        p.click('[data-tab=browse]');enter('.mapbadge[title="Plaza Mayor"]');p.keyboard.press('Escape');p.locator('dialog[open]').wait_for(state='detached')
        p.wait_for_timeout(50);assert focus(p)=='DIV Plaza Mayor',focus(p)
        p.click('#home');assert focus(p).startswith('H1 ¿Dónde'),focus(p)
    def names():
        "B37 el mapa dice su nombre y el estado de cada punto, los resultados se anuncian y los campos se distinguen"
        p=new();p.goto(HOST+'#/segovia/agua/azoguejo');op(p,'visit');op(p,'skip')
        assert p.locator('.mapbadge').evaluate_all("a=>a.map(e=>e.getAttribute('aria-label'))")==['Plaza del Azoguejo, parada 1, visitada','Postigo del Consuelo, parada 2, omitida','Plaza Mayor, parada 3']
        assert p.get_attribute('#map','role') and p.get_attribute('#map','aria-label')
        p.click('[data-tab=browse]');p.fill('#query','mayor');assert __import__('re').match('[1-9] lugar',p.inner_text('#live'))
        ratio=p.evaluate("""()=>{const l=c=>{const f=c.match(/\\d+/g).slice(0,3).map(v=>(v/=255)<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*f[0]+.7152*f[1]+.0722*f[2]}
          return Math.min(...['query','topic'].map(k=>(l('250,249,244')+.05)/(l(getComputedStyle(document.getElementById(k)).borderTopColor)+.05)))}""");assert ratio>=3,ratio
        p.goto(HOST+'#/sora');p.reload();op(p,'begin');assert p.locator('#walk p[lang^=ja]').count()==1
    def streets():
        "B38 cambiar de ciudad sin cobertura no hace olvidar que las calles estaban activas"
        p=new();p.context.route('https://tile.openstreetmap.org/**',lambda r:r.fulfill(body=PNG,content_type='image/png'))
        p.goto(HOST+'#/segovia/agua/azoguejo');p.click('#base');op(p,'tiles');p.locator('#base',has_text='Quitar calles').wait_for()
        p.context.set_offline(True);p.click('#home');op(p,'destination','salzburgo');op(p,'begin','miradas');assert p.inner_text('#base')=='Ver calles'
        p.context.set_offline(False);p.locator('#base',has_text='Quitar calles').wait_for()
    def redirect():
        "B39 la copia instalada abre aunque el alojamiento redirija index.html a la raíz"
        from http.server import ThreadingHTTPServer,BaseHTTPRequestHandler
        from threading import Thread
        class Host(BaseHTTPRequestHandler):
            def log_message(self,*a):pass
            def do_GET(self):
                if self.path=='/index.html':self.send_response(308);self.send_header('Location','/');self.end_headers();return
                body,kind={'/':(html,'text/html'),'/ot-sw.js':(worker.encode(),'text/javascript')}.get(self.path,(b'','text/plain'))
                self.send_response(200 if body else 404);self.send_header('Content-Type',kind);self.send_header('Content-Length',str(len(body)));self.send_header('X-Prueba','si');self.end_headers();self.wfile.write(body)
        server=ThreadingHTTPServer(('127.0.0.1',0),Host);Thread(target=server.serve_forever,daemon=True).start()
        x=b.new_context();p=x.new_page();p.set_default_timeout(9000);p.goto(f'http://127.0.0.1:{server.server_port}/#/segovia/agua/azoguejo')
        p.evaluate("document.documentElement.dataset.offline='on'");p.click('#menu');op(p,'offline');p.locator('#offlineStatus',has_text='Disponible').wait_for();[p.wait_for_timeout(50) for _ in range(100) if not p.evaluate('!!navigator.serviceWorker.controller')]
        x.set_offline(True);p.reload();assert 'Azoguejo' in p.inner_text('#walk h1')
        assert p.evaluate("fetch('./').then(r=>r.headers.get('X-Prueba'))")=='si';server.shutdown()
    def bring():
        "B40 un plan exportado vuelve a entrar en otro navegador, con vista previa, y un archivo ajeno no cambia nada"
        p=new();p.goto(HOST);op(p,'destination','segovia');op(p,'custom','agua');op(p,'login','demo-a')
        op(p,'down','azoguejo');op(p,'toggle','mayor');p.click('#close');op(p,'visit');p.click('#menu')
        with p.expect_download() as d:op(p,'download')
        text=d.value.path().read_text();plan=json.loads(text);validate('export',plan)
        q=new();q.goto(HOST);op(q,'destination','salzburgo');op(q,'begin','miradas');q.click('#menu');op(q,'import');assert not q.locator('#planFile').count()
        op(q,'login','demo-b');give=lambda body:q.set_input_files('#planFile',dict(name='p.json',mimeType='application/json',buffer=body.encode()))
        for body,why in (('no es json','dañado'),(json.dumps({**plan,'extra':'<img src=x onerror=window.HACK=1>'}),'dañado'),(' '*70000,'grande'),(json.dumps({**plan,'preset':'zzz'}),'no está en esta guía')):
            give(body);q.locator('#planStatus',has_text=why).wait_for();assert not q.locator('#planUse').is_visible()
        assert q.evaluate('localStorage.length')==0 and 'Salzburgo' in q.title()
        give(text);q.locator('#planStatus',has_text='Segovia · El viaje del agua. 2 paradas, 1 visita.').wait_for();q.screenshot(path='evidence/auditoria/importar-360.png')
        op(q,'bring');assert '1 de 2' in q.inner_text('#walk') and 'Leo' in q.inner_text('#walk') and 'Segovia' in q.title() and 'importado' in q.inner_text('#notice')
        q.click('#menu')
        with q.expect_download() as d:op(q,'download')
        assert json.loads(d.value.path().read_text())==plan
        op(q,'save');q.click('#close');op(q,'plan');op(q,'reset');q.click('#menu');op(q,'import');give(text);op(q,'bring');assert '1 de 2' in q.inner_text('#walk')
        q.reload();q.click('#menu');op(q,'resume');op(q,'login','demo-b');assert '1 de 2' in q.inner_text('#walk')
        q.click('#menu');op(q,'import');give(json.dumps({**plan,'state':{**plan['state'],'visited':[]}}));op(q,'bring');assert '0 de 2' in q.inner_text('#walk');op(q,'undo');assert '1 de 2' in q.inner_text('#walk')
    def back():
        "B41 Atrás con una ventana abierta cierra la ventana y no saca del paseo"
        p=new();p.goto(HOST);op(p,'destination','segovia');op(p,'begin','agua');op(p,'visit');op(p,'detail')
        p.go_back();p.wait_for_timeout(150);assert not p.locator('dialog').is_visible() and 'Postigo' in p.locator('h1:visible').inner_text() and p.url.endswith('/agua/postigo'),p.url
        p.go_back();p.wait_for_timeout(150);assert p.locator('h1:visible').inner_text()=='Segovia'
    def phone():
        "B42 móvil apaisado sin mapa que atrape el dedo, cabecera al 200 % sin recortes y filtros que no disparan el zoom de iOS"
        p=new();p.goto(HOST+'#/segovia/agua/postigo')
        for w,h in ((740,360),(667,375),(568,320)):
            p.set_viewport_size({'width':w,'height':h});assert p.locator('#board').bounding_box()['height']<=h*.65,(w,h)
        p.set_viewport_size({'width':360,'height':740})
        p.evaluate("()=>{const s=[...document.querySelectorAll('header *')].map(e=>[e,parseFloat(getComputedStyle(e).fontSize)]);s.forEach(([e,f])=>e.style.fontSize=f*2+'px')}")
        assert p.evaluate("[...document.querySelectorAll('header button')].filter(e=>e.offsetParent).every(e=>{const r=e.getBoundingClientRect(),h=document.querySelector('header').getBoundingClientRect();return r.top>=h.top&&r.bottom<=h.bottom&&r.right<=innerWidth})"),'cabecera'
        p.click('[data-tab=browse]');assert p.evaluate("[...document.querySelectorAll('.filters>*')].every(e=>parseFloat(getComputedStyle(e).fontSize)>=16)")
        q=new();q.goto(HOST+'#/segovia/agua/mayor?fbclid=1');assert 'Plaza Mayor' in q.inner_text('#walk h1')
    import base64
    PNG=base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==')
    first=json.loads(Path('content/pilots/salzburgo/es-ES/routes.json').read_text());first=next(r for r in first['collections'] if r['id']=='plazas')['placeIds'][0];OLD=row([first],1,[first])
    for case in (older_copy,erased,keyboard,names,streets,redirect,bring,back,phone):
        try:case();print(case.__doc__,flush=True)
        except Exception as e:failed.append(case.__name__);print('FALLO',case.__doc__,'·',(str(e) or traceback.format_exc())[:300].replace('\n',' '),flush=True)
    assert not errors,errors;assert not outside,outside
print('PASS' if not failed else 'FALLA '+', '.join(failed));sys.exit(bool(failed))
