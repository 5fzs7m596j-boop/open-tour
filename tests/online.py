"""0.6: hosted over HTTPS with a connection. The host and the tile service are simulated."""
import base64, os
from pathlib import Path
from playwright.sync_api import sync_playwright
PNG=base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==')
page_html=Path('demo/index.html').read_bytes();HOST='https://paseo.example/'
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('BROWSER_PATH') or None);x=b.new_context(viewport={'width':400,'height':844});errors=[];tiles=[];other=[];mode={'n':0,'fail':lambda n:False}
    def serve(route):
        u=route.request.url
        if u.startswith(HOST): return route.fulfill(body=page_html,content_type='text/html') if u.split('#')[0]==HOST else route.fulfill(status=404)
        if u.startswith('https://tile.openstreetmap.org/'):
            mode['n']+=1;tiles.append((u,route.request.headers.get('referer')))
            return route.abort() if mode['fail'](mode['n']) else route.fulfill(body=PNG,content_type='image/png')
        other.append(u);route.abort()
    x.route('**/*',serve);p=x.new_page();p.set_default_timeout(4000);p.on('pageerror',lambda e:errors.append(str(e)))
    op=lambda n,i=None:p.locator(f'[data-op={n}]'+(f'[data-id={i}]' if i else '')).first.click()
    p.goto(HOST);op('destination','segovia');op('begin','agua');p.wait_for_timeout(200);assert not tiles
    p.click('#base');assert not tiles and 'recibe tu IP' in p.inner_text('dialog');p.keyboard.press('Escape');assert not tiles
    mode['fail']=lambda n:n%3==0;p.click('#base');op('tiles');p.wait_for_timeout(700)
    assert tiles and p.locator('.leaflet-tile-loaded').count() and p.inner_text('#base')=='Quitar calles'
    assert all(r==HOST for _,r in tiles),tiles[0];assert p.locator('#credit a').first.is_visible()
    print('B31 streets load over HTTPS only after consent, survive lost tiles, show credit and send only the site as referrer',flush=True)
    mode['fail']=lambda n:False;p.click('#home');n=len(tiles);op('destination','salzburgo');op('begin','miradas');p.wait_for_timeout(500);assert len(tiles)>n and p.inner_text('#base')=='Quitar calles'
    x.set_offline(True);p.locator('#notice',has_text='Sin fondo de calles').wait_for();op('visit');assert '1 de 3' in p.inner_text('#walk') and p.locator('.mapbadge').count()==3
    x.set_offline(False);p.locator('#base',has_text='Quitar calles').wait_for()
    p.click('#base');n=len(tiles);p.click('#home');op('destination','segovia');op('begin','agua');p.wait_for_timeout(300);assert len(tiles)==n
    print('B32 the choice follows the reader between cities, losing coverage keeps the walk and streets come back',flush=True)
    p.click('#menu');assert 'Sin conexión' not in p.inner_text('dialog') and not p.locator('[data-op=offline]').count() and 'necesitan conexión' in p.inner_text('dialog');p.keyboard.press('Escape')
    y=b.new_context(viewport={'width':400,'height':844});y.route('**/*',serve);p=y.new_page();p.set_default_timeout(4000);p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(HOST+'#/segovia/agua/azoguejo')
    mode['fail']=lambda n:True;p.click('#base');op('tiles');p.locator('#notice',has_text='Sin fondo').wait_for();assert p.inner_text('#base')=='Ver calles'
    assert not other,other;assert not errors,errors
    print('B33 no offline option is offered, and a dead tile service falls back to points',flush=True)
print('PASS')
