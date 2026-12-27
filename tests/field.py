"""Field sheet end to end: fill, reload, export, check. Fake GPS only."""
import json, os, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
sys.path.insert(0,'scripts')
from field import review, cities
points={s['id']:s['point'] for c in cities() if c['key']=='segovia' for s in c['stops']}
import functools, http.server, threading
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
Path('evidence/v04').mkdir(parents=True,exist_ok=True)
web=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory='field'));threading.Thread(target=web.serve_forever,daemon=True).start()
f=f'http://127.0.0.1:{web.server_port}/index.html'
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('BROWSER_PATH') or None);errors=[]
    x=b.new_context(viewport={'width':400,'height':844},geolocation={'latitude':40.9478,'longitude':-4.1181,'accuracy':9},permissions=['geolocation'],accept_downloads=True)
    p=x.new_page();p.set_default_timeout(3500);p.on('pageerror',lambda e:errors.append(str(e)));p.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') and not r.url.startswith(f) and 'favicon' not in r.url else None)
    p.goto(f);assert p.evaluate('document.documentElement.scrollWidth<=innerWidth');p.screenshot(path='evidence/v04/campo-400.png')
    p.locator('[data-value=yes]').first.click();p.fill('[data-path="stops.azoguejo.note"]','Obras <b>&');p.reload()
    assert p.locator('[data-value=yes]').first.get_attribute('aria-pressed')=='true' and p.input_value('[data-path="stops.azoguejo.note"]')=='Obras <b>&'
    p.fill('[data-path=reviewer]','Prueba')
    for q in p.locator('fieldset').all():
        y=q.locator('[data-value=yes],[data-value=ok]').first
        if y.get_attribute('aria-pressed')!='true':y.click()
    for g in p.locator('[data-gps]').all():
        lon,lat=points[g.get_attribute('data-gps')];x.set_geolocation({'longitude':lon,'latitude':lat,'accuracy':9})
        here=p.locator('#r-'+g.get_attribute('data-gps'),has_text=f'{lat:.5f}, {lon:.5f}')
        for _ in range(20): # la ubicación simulada llega con retraso a veces
            g.click();p.wait_for_timeout(100)
            if here.count(): break
        assert here.count(),p.inner_text('#say')+' | '+p.inner_text('#r-'+g.get_attribute('data-gps'))
    for n in p.locator('[data-number]').all():n.fill('5')
    for t in p.locator('.leg textarea').all():t.fill('Recto')
    assert all(a==c for a,c in (t.split('/') for t in p.locator('.count').all_inner_texts()))
    with p.expect_download() as d:p.click('#out')
    sheet=json.loads(Path(d.value.path()).read_text());assert review(sheet)==([],[]),review(sheet)
    p.locator('section.leg').first.scroll_into_view_if_needed();p.screenshot(path='evidence/v04/campo-tramo-400.png')
    p.locator('[data-city=salzburgo]').click();assert 'Mirabell' in p.inner_text('main');assert p.locator('[aria-pressed=true]').count()==1
    p.set_viewport_size({'width':320,'height':640});assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    assert not errors,errors
print('B26 field sheet: survives reload, exports, passes its checker, no network')
