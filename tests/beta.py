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
evidence=Path('evidence/beta')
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

    p=new(360,780);p.goto(file)
    op('destination','segovia');op('custom','huellas');contains('dialog','Beta por invitación')
    assert not p.locator('[data-id=demo-c]').count()
    assert not p.locator('dialog [data-op=up]').count()
    op('invitation')
    assert not p.locator('dialog input').count()
    for code,msg in [('OT-X','no válido'),('OT-FIN','agotada'),('OT-BAJA','revocada'),('OT-AYER','caducada')]:
        p.select_option('#inviteCode',value=code);op('redeem');contains('#inviteStatus',msg)
        assert p.evaluate('localStorage.length')==0
        assert not p.locator('dialog [data-op=down]').count()
    shot('error')
    op('waitlist');op('queue');contains('#waitStatus','Confirma')
    p.check('#consent');op('queue');contains('dialog','Solicitud simulada en espera')
    shot('espera');op('withdraw');assert not p.is_checked('#consent')
    p.check('#consent');op('queue');op('free');contains('#walk','0 de 2')
    op('visit');contains('#walk','1 de 2')
    assert not p.evaluate('localStorage.length')
    print('B18 invalid, exhausted, revoked, expired, consent, withdrawal, free tour',flush=True)
    op('plan');contains('dialog','Ver mi espera')
    op('invitation');shot('invitacion');op('redeem')
    contains('dialog','Mi plan');contains('dialog','2 paradas');op('down','azoguejo')
    click('close');contains('#walk','Nora');contains('#walk','1 de 2')
    click('menu');op('logout');contains('#walk','1 de 2')
    op('plan');contains('dialog','Continuar como Nora');op('invitation');op('redeem')
    contains('#inviteStatus','agotada')
    op('access');op('login','demo-c');contains('dialog','1. Postigo')
    click('close');click('home');click('profileExit')
    p.reload();p.locator('#home').click();op('destination','salzburgo');op('begin','plazas');tab('browse')
    p.fill('#query','Mirabell');op('poi','mirabell');op('add')
    op('invitation');op('redeem');contains('#walk h1','Mirabell');contains('#walk','Nora')
    assert not p.evaluate('localStorage.length')
    assert not errors and not outside,(errors,outside)
    print('B19 synthetic activation, editor and POI return, replay denied, no external requests',flush=True)
    browser.close()
server.shutdown()
