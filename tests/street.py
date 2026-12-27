"""0.4 regressions: what happens on a phone in the street. No third-party requests."""
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from pathlib import Path
import json, os, time
from playwright.sync_api import sync_playwright
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
root=Path('demo').resolve();shots=Path('evidence/v04');shots.mkdir(parents=True,exist_ok=True)
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root)))
Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}/';file=(root/'index.html').as_uri()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('BROWSER_PATH') or None)
    print('Chromium',browser.version,flush=True);errors=[];outside=[]
    def new(w=400,h=844):
        page=browser.new_page(viewport={'width':w,'height':h});page.set_default_timeout(3500)
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('request',lambda r:outside.append(r.url) if r.url.startswith('http') and not r.url.startswith(base) else None)
        page.route('https://**/*',lambda r:r.abort());return page
    def op(name,id=None):p.locator('[data-op='+name+']'+(f'[data-id={id}]' if id else '')).first.click()
    def h1():return p.locator('h1:visible').inner_text()
    def focus():return p.evaluate("(e=>e.tagName+':'+(e.dataset.op||e.id||'')+':'+(e.dataset.id||''))(document.activeElement)")
    for url in (file,base):
        p=new();p.goto(url);op('destination','segovia');op('begin','agua');op('visit')
        assert 'Postigo' in h1();p.reload();assert 'Postigo' in h1(),h1();assert '1 de 3' in p.locator('#walk').inner_text()
        q=p.evaluate('JSON.stringify(sessionStorage)');assert 'lat' not in q and 'demo-' not in q,q
        p.go_back();p.wait_for_selector('[data-op=begin]');assert h1()=='Segovia'
        p.go_forward();p.wait_for_selector('#walk h1');assert 'Postigo' in h1()
        p.locator('[data-tab=browse]').click();p.go_back();p.wait_for_selector('#walk h1:visible')
        p.go_back();p.wait_for_selector('[data-op=begin]');p.go_back();p.wait_for_selector('[data-op=destination]')
        for bad in ('#/nada','#/segovia/nada/x','#/segovia/agua/zzz','#/%00/<img>','#/salzburgo/miradas/_contexto'):
            p.goto(url+('index.html' if url==base else '')+bad);p.reload();assert p.locator('h1:visible').count()==1,bad
        assert p.evaluate('localStorage.length')==0;p.close()
    print('B20 reload and Back keep the stop on file and localhost, bad addresses are safe, visits last until the tab closes',flush=True)
    p=new();p.goto(base);op('destination','segovia');op('begin','agua')
    p.locator('[data-op=visit]').focus();p.keyboard.press('Enter');assert focus().startswith('H1'),focus()
    p.locator('[data-op=lens][data-id=placa]').focus();p.keyboard.press('Enter');assert 'lens:placa' in focus(),focus()
    op('plan');op('login','demo-a')
    p.locator('dialog [data-op=down][data-id=azoguejo]').focus();p.keyboard.press('Enter');assert 'down:azoguejo' in focus(),focus()
    p.keyboard.press('Enter');assert 'up:azoguejo' in focus(),focus()
    p.close();print('B21 keyboard focus survives visiting, changing lens and reordering',flush=True)
    p=new();p.goto(base);op('destination','segovia')
    assert 'escaleras del Postigo' in p.locator('.tour',has_text='El viaje del agua').inner_text()
    p.screenshot(path=shots/'tours-400.png');op('begin','agua');assert not p.locator('#walk .access').count()
    op('visit');assert 'escaleras' in p.locator('#walk .access').inner_text();p.screenshot(path=shots/'acceso-400.png')
    op('detail');assert p.locator('dialog .access a').get_attribute('href').startswith('https://www.turismodesegovia.com/');p.close()
    print('B22 stairs are announced before starting and at the stop, with source',flush=True)
    p=new();p.goto(base)
    pilot=json.loads(Path('content/pilots/index.json').read_text())['packages'][0]
    rev=json.loads(Path('content/pilots/segovia/es-ES/places.json').read_text())['revision']
    key=f"ot31:demo-a:ot2:{pilot['namespace']}:agua:es-ES:"
    row=dict(state=dict(order=['mayor','azoguejo'],selected='azoguejo',visited=['mayor'],skipped=[]),expires=int(time.time()*1000)+86400000)
    p.evaluate('([k,v])=>localStorage.setItem(k,v)',[key+str(rev-1),json.dumps(row)])
    op('destination','segovia');op('custom','agua');op('login','demo-a')
    p.locator('dialog',has_text='edición anterior').wait_for();p.screenshot(path=shots/'edicion-anterior-400.png')
    op('cancel');assert p.evaluate('localStorage.length')==1
    p.reload();p.locator('#menu').click();op('resume');op('login','demo-a');op('adopt')
    assert '1 de 2' in p.locator('#walk').inner_text()
    assert p.evaluate('Object.keys(localStorage)')==[key+str(rev)]
    p.close();print('B23 plan from an older edition is offered, kept if declined, recovered once',flush=True)
    for w,h in [(200,422),(320,640),(360,780)]:
        p=new(w,h);p.goto(file)
        for go in (lambda:op('destination','segovia'),lambda:op('begin','agua'),lambda:p.locator('[data-tab=browse]').click(),lambda:p.locator('[data-tab=context]').click()):
            go();assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),(w,p.evaluate('document.documentElement.scrollWidth'),p.url)
        p.close()
    p=new();p.goto(file);op('destination','segovia');op('begin','agua')
    assert p.evaluate("[...document.querySelectorAll('#credit a')].every(e=>e.getBoundingClientRect().height>=24)")
    p.close();print('B24 no sideways scroll at 200, 320 and 360 px, credit links at least 24 px high',flush=True)
    p=new();p.goto(base);op('destination','segovia');op('begin','agua');p.evaluate("document.documentElement.dataset.offline='on'");p.locator('#menu').click();op('offline')
    p.locator('#offlineStatus',has_text='Disponible').wait_for(timeout=11000);[p.wait_for_timeout(50) for _ in range(100) if not p.evaluate('!!navigator.serviceWorker.controller')]
    p.keyboard.press('Escape');op('visit');p.context.set_offline(True);p.reload();assert 'Postigo' in h1(),h1();p.close()
    x=browser.new_context(viewport={'width':400,'height':844});p=x.new_page();p.set_default_timeout(3500);p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(base);op('destination','segovia');op('begin','agua');op('visit')
    other=x.new_page();other.goto(p.url);assert '0 de 3' in other.locator('#walk').inner_text()
    p.evaluate("sessionStorage.setItem(sessionStorage.key(0),'{')");p.reload();assert '0 de 3' in p.locator('#walk').inner_text()
    op('visit');op('undo');p.reload();assert '0 de 3' in p.locator('#walk').inner_text();p.context.close()
    print('B27 a new tab starts clean, damaged data is ignored, undo is kept',flush=True)
    print('B25 offline reload keeps the stop',flush=True)
    assert not outside,outside;assert not errors,errors
    print('PASS no uncaught errors or external HTTP(S) requests observed')
